/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageCircle,
  Sparkles,
  X,
  Send,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Mail,
  ShieldCheck
} from 'lucide-react';
import { helpChatApi, helpChatFeedbackApi, eventApi } from '@/src/services/api';
import { userManager } from '@/src/services/userManager';
import { playUiSound } from '@/src/services/soundService';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import CdSelect from '@/src/components/CdSelect';
import { HELP_FAQ_ITEMS } from '../constants/helpContent';

export interface HelpChatbotDrawerProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  isSandbox?: boolean;
  onOpenSupportTicket?: () => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  userQuestion?: string;
  matchedFaqIds?: string[];
  isWelcome?: boolean;
  feedbackStatus?: 'idle' | 'up' | 'down-form' | 'down-submitted';
  feedbackReason?: string;
  feedbackComment?: string;
  submittingFeedback?: boolean;
  feedbackError?: string | null;
}

const STARTER_QUESTIONS = [
  'How do I write and publish my first story?',
  'How does AI Voice Narration work?',
  'How do connection groups and privacy work?',
  'How do I order a printed Story Book?'
];

const MAX_MESSAGE_LENGTH = 500;

/**
 * Safely renders chatbot text into clean paragraphs, bullet lists, and numbered lists
 * without using dangerouslySetInnerHTML and without showing raw markdown asterisks.
 */
function renderInlineBold(text: string): React.ReactNode {
  const cleaned = text.replace(/(?<!\*)\*(?!\*)([^*\n]+?)(?<!\*)\*(?!\*)/g, '$1');
  const parts = cleaned.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part.replace(/\*/g, '')}</React.Fragment>;
  });
}

function renderSafeMessageContent(text: string): React.ReactNode {
  const lines = (text || '').split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    // Bullet list block (- , * , • )
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul_${blocks.length}`} className="list-disc pl-4 space-y-1 my-1">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineBold(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list block (1. , 2. )
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol_${blocks.length}`} className="list-decimal pl-4 space-y-1 my-1">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineBold(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph line
    blocks.push(
      <p key={`p_${blocks.length}`} className={blocks.length > 0 ? 'mt-1.5' : ''}>
        {renderInlineBold(line)}
      </p>
    );
    i++;
  }

  return blocks.length > 0 ? blocks : text;
}

function createSessionId(): string {
  return `help_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    isWelcome: true,
    content:
      "Hi! I'm the BackStory Help Assistant. Ask me anything about writing stories, StoryMate AI, photos, printed books, privacy, or your account."
  };
}

function buildSandboxReply(question: string): { answer: string; matchedFaqIds: string[] } {
  const tokens = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['how', 'what', 'does', 'can', 'the', 'for', 'with', 'about', 'backstory'].includes(w));

  let bestItem = null;
  let bestScore = 0;
  for (const item of HELP_FAQ_ITEMS) {
    const haystack = [item.question, item.summary, item.answer, ...(item.steps || []), ...item.tags]
      .join(' ')
      .toLowerCase();
    const score = tokens.reduce((acc, t) => acc + (haystack.includes(t) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  if (bestItem && bestScore > 0) {
    const stepsText = bestItem.steps?.length
      ? '\n\nSteps:\n' + bestItem.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')
      : '';
    const tipText = bestItem.tip ? `\n\nTip: ${bestItem.tip}` : '';
    return {
      answer: `${bestItem.answer}${stepsText}${tipText}`,
      matchedFaqIds: [bestItem.id]
    };
  }

  return {
    answer:
      "I'm running in Sandbox preview mode and didn't find an exact FAQ match for that question. Try asking about stories, StoryMate, AI Voice Narration, printed books, connections, privacy, or credits — or click Email Support for personal assistance.",
    matchedFaqIds: []
  };
}

export default function HelpChatbotDrawer({
  isOpen,
  onOpenChange,
  isSandbox = false,
  onOpenSupportTicket
}: HelpChatbotDrawerProps) {
  const [sessionId, setSessionId] = useState<string>(() => createSessionId());
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const prevOpenRef = useRef<boolean>(false);

  const logChatbotEvent = (
    eventCd: string,
    eventDetail: string,
    eventTagValue?: Record<string, any>
  ) => {
    if (isSandbox) return;
    try {
      const actorId = userManager.getStoredMember()?.mbrId || undefined;
      eventApi
        .logEvent({
          eventSiteCd: 'SB',
          eventActorId: actorId,
          eventActorTypeCd: 'MBR',
          eventCd,
          eventDetail: eventDetail.slice(0, 500),
          eventTagValue: {
            sessionId,
            source: 'HelpChatbotDrawer',
            ...(eventTagValue || {})
          }
        })
        .catch(() => {});
    } catch {}
  };

  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      logChatbotEvent('HELP_CHAT_OPEN', 'Member opened the Help Assistant chatbot drawer');
    }
    prevOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 120);
    }
  }, [isOpen, messages.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onOpenChange]);

  const handleClearChat = () => {
    setSessionId(createSessionId());
    setMessages([createWelcomeMessage()]);
    setInput('');
    setChatError(null);
  };

  const handleSend = async (rawText?: string) => {
    const trimmed = (rawText !== undefined ? rawText : input).trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!trimmed || sending) return;

    setChatError(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed
    };

    const historyPayload = messages
      .filter((m) => !m.isWelcome)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    if (rawText === undefined) setInput('');
    setSending(true);
    playUiSound('HELP_CHAT_SEND');
    logChatbotEvent('HELP_CHAT_QUESTION', `Member asked Help Chatbot: "${trimmed}"`, {
      question: trimmed,
      historyTurns: historyPayload.length
    });

    try {
      let replyText = '';
      let matchedFaqIds: string[] = [];
      let blocked = false;
      let latencyMs = 0;

      if (isSandbox) {
        await new Promise((r) => setTimeout(r, 350));
        const res = buildSandboxReply(trimmed);
        replyText = res.answer;
        matchedFaqIds = res.matchedFaqIds;
      } else {
        const res = await helpChatApi.sendMessage({
          message: trimmed,
          history: historyPayload,
          sessionId
        });
        replyText = res.answer;
        matchedFaqIds = res.matchedFaqIds || [];
        blocked = Boolean(res.blocked);
        latencyMs = Number(res.latencyMs || 0);
      }

      const botMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: replyText,
        userQuestion: trimmed,
        matchedFaqIds,
        feedbackStatus: 'idle',
        feedbackReason: 'INCOMPLETE',
        feedbackComment: ''
      };
      setMessages((prev) => [...prev, botMsg]);
      playUiSound(blocked ? 'WARNING_ALERT' : 'HELP_CHAT_REPLY');
      logChatbotEvent(
        blocked ? 'HELP_CHAT_BLOCKED' : 'HELP_CHAT_REPLY',
        blocked
          ? `Help Chatbot blocked disallowed input: "${trimmed}"`
          : `Help Chatbot answered question: "${trimmed}"`,
        {
          question: trimmed,
          blocked,
          matchedFaqCount: matchedFaqIds.length,
          latencyMs
        }
      );
    } catch (err: any) {
      const msg =
        err?.status === 429
          ? err.message
          : err?.message || 'Unable to reach the Help Assistant right now. Please try again shortly.';
      setChatError(msg);
      playUiSound('WARNING_ALERT');
      logChatbotEvent('HELP_CHAT_ERROR', `Help Chatbot error for question: "${trimmed}"`, {
        question: trimmed,
        status: err?.status || null,
        error: msg
      });
    } finally {
      setSending(false);
    }
  };

  const updateMessage = (msgId: string, patch: Partial<ChatMessage>) => {
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, ...patch } : m)));
  };

  const persistFeedback = async (
    msg: ChatMessage,
    ratingCd: 'UP' | 'DOWN',
    reasonCd?: string | null,
    feedbackComment?: string | null
  ) => {
    if (isSandbox) {
      try {
        const key = 'sandbox_help_chat_feedback';
        const existing = JSON.parse(sessionStorage.getItem(key) || '[]');
        existing.unshift({
          feedbackId: `sb_fb_${Date.now()}`,
          sessionId,
          userQuestion: msg.userQuestion || '',
          botAnswer: msg.content,
          matchedFaqIdsJson: JSON.stringify(msg.matchedFaqIds || []),
          ratingCd,
          reasonCd: reasonCd || null,
          feedbackComment: feedbackComment || null,
          resolvedInd: false,
          createdAt: new Date().toISOString()
        });
        sessionStorage.setItem(key, JSON.stringify(existing));
      } catch {}
      playUiSound('HELP_CHAT_FEEDBACK');
      return;
    }

    await helpChatFeedbackApi.submit({
      sessionId,
      userQuestion: msg.userQuestion || 'Help question',
      botAnswer: msg.content,
      matchedFaqIdsJson: msg.matchedFaqIds?.length ? JSON.stringify(msg.matchedFaqIds) : null,
      ratingCd,
      reasonCd: reasonCd || null,
      feedbackComment: feedbackComment?.trim() || null
    });
    playUiSound('HELP_CHAT_FEEDBACK');
    logChatbotEvent(
      'HELP_CHAT_FEEDBACK',
      `Member rated Help Chatbot answer (${ratingCd}) for: "${msg.userQuestion || ''}"`,
      {
        question: msg.userQuestion || '',
        ratingCd,
        reasonCd: reasonCd || null,
        hasComment: Boolean(feedbackComment?.trim())
      }
    );
  };

  const handleThumbsUp = async (msg: ChatMessage) => {
    if (msg.submittingFeedback || msg.feedbackStatus === 'up' || msg.feedbackStatus === 'down-submitted') return;
    updateMessage(msg.id, { submittingFeedback: true, feedbackError: null });
    try {
      await persistFeedback(msg, 'UP');
      updateMessage(msg.id, { submittingFeedback: false, feedbackStatus: 'up' });
    } catch (err: any) {
      updateMessage(msg.id, {
        submittingFeedback: false,
        feedbackError: err?.message || 'Could not save feedback.'
      });
    }
  };

  const handleThumbsDownOpen = (msg: ChatMessage) => {
    if (msg.feedbackStatus === 'down-submitted' || msg.feedbackStatus === 'up') return;
    const opening = msg.feedbackStatus !== 'down-form';
    updateMessage(msg.id, {
      feedbackStatus: opening ? 'down-form' : 'idle',
      feedbackError: null
    });
    if (opening) {
      setTimeout(() => {
        const formEl = document.getElementById(`help-feedback-form-${msg.id}`);
        if (formEl) {
          formEl.scrollIntoView({ behavior: 'smooth', block: 'end' });
        } else {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 60);
    }
  };

  const handleSubmitThumbsDown = async (msg: ChatMessage) => {
    if (msg.submittingFeedback) return;
    updateMessage(msg.id, { submittingFeedback: true, feedbackError: null });
    try {
      await persistFeedback(msg, 'DOWN', msg.feedbackReason || 'OTHER', msg.feedbackComment || '');
      updateMessage(msg.id, { submittingFeedback: false, feedbackStatus: 'down-submitted' });
    } catch (err: any) {
      updateMessage(msg.id, {
        submittingFeedback: false,
        feedbackError: err?.message || 'Could not save feedback. Please try again.'
      });
    }
  };

  return (
    <>
      {/* --- FLOATING LAUNCH BUTTON (FAB) --- */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            type="button"
            id="btn-open-help-chatbot"
            initial={{ scale: 0.85, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.85, opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={() => onOpenChange(true)}
            aria-label="Open BackStory Help Assistant"
            className="fixed bottom-20 right-4 sm:right-6 lg:bottom-6 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-[#13547A] to-blue-600 hover:from-[#0E4362] hover:to-blue-700 text-white shadow-xl hover:shadow-2xl border border-white/20 cursor-pointer transition-all active:scale-95 group"
          >
            <span className="relative flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
              <Sparkles className="w-3 h-3 text-amber-300 absolute -top-1 -right-1.5" />
            </span>
            <span className="text-xs sm:text-sm font-bold tracking-tight">Ask Help Bot</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* --- FLOATING CHAT DRAWER --- */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="help-chatbot-drawer"
            role="dialog"
            aria-label="BackStory Help Assistant"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="fixed bottom-20 right-3 sm:right-6 lg:bottom-6 z-[45] w-[calc(100vw-1.5rem)] sm:w-[420px] h-[min(620px,calc(100dvh-10rem))] lg:h-[min(620px,calc(100dvh-5rem))] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0F1B35] via-[#13547A] to-blue-700 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4.5 h-4.5 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-sm font-bold text-white leading-tight truncate">
                    BackStory Help Assistant
                  </h3>
                  <p className="text-[10px] text-blue-100 font-medium flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3 text-emerald-300 shrink-0" />
                    <span>Free Member Help • 0 Credits</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Clear conversation"
                  aria-label="Clear conversation"
                  className="p-2 rounded-xl text-blue-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  title="Close Help Assistant"
                  aria-label="Close Help Assistant"
                  className="p-2 rounded-xl text-blue-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>

            {/* Scrollable Messages Area */}
            <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5 bg-[#FAF8F5]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed break-words shadow-2xs ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white rounded-br-md font-medium whitespace-pre-wrap'
                        : 'bg-white border border-slate-200 text-slate-700 rounded-bl-md'
                    }`}
                  >
                    {msg.role === 'assistant' ? renderSafeMessageContent(msg.content) : msg.content}
                  </div>

                  {/* Feedback Controls on Assistant Replies */}
                  {msg.role === 'assistant' && !msg.isWelcome && (
                    <div className="mt-1.5 w-full max-w-[92%] space-y-2">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        {msg.feedbackStatus === 'up' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Thanks for your feedback!</span>
                          </span>
                        ) : msg.feedbackStatus === 'down-submitted' ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Feedback saved — thank you for helping us improve!</span>
                          </span>
                        ) : (
                          <>
                            <span className="text-[10px] text-slate-400">Was this helpful?</span>
                            <button
                              type="button"
                              onClick={() => handleThumbsUp(msg)}
                              disabled={msg.submittingFeedback}
                              title="Helpful (Thumbs Up)"
                              aria-label="Thumbs up"
                              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:text-emerald-600 text-slate-500 transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleThumbsDownOpen(msg)}
                              disabled={msg.submittingFeedback}
                              title="Not helpful (Thumbs Down)"
                              aria-label="Thumbs down"
                              className={`p-1 rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                                msg.feedbackStatus === 'down-form'
                                  ? 'border-rose-300 bg-rose-50 text-rose-600'
                                  : 'border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 text-slate-500'
                              }`}
                            >
                              <ThumbsDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>

                      {msg.feedbackError && (
                        <div className="flex items-center gap-1.5 text-[11px] text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-2.5 py-1.5">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{msg.feedbackError}</span>
                        </div>
                      )}

                      {/* Inline Thumbs-Down Follow-up Form */}
                      {msg.feedbackStatus === 'down-form' && (
                        <div
                          id={`help-feedback-form-${msg.id}`}
                          className="p-3 rounded-2xl bg-white border border-rose-200 shadow-xs space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-800">
                              Help us improve this answer
                            </span>
                            <button
                              type="button"
                              onClick={() => updateMessage(msg.id, { feedbackStatus: 'idle' })}
                              className="text-[10px] text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                              What went wrong?
                            </label>
                            <CdSelect
                              tag="helpChatFeedbackReasonCd"
                              value={msg.feedbackReason || 'INCOMPLETE'}
                              onChange={(val) => updateMessage(msg.id, { feedbackReason: val })}
                              includeEmptyOption={false}
                              className="w-full text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                              More details (optional)
                            </label>
                            <textarea
                              rows={2}
                              maxLength={1500}
                              value={msg.feedbackComment || ''}
                              onChange={(e) => updateMessage(msg.id, { feedbackComment: e.target.value })}
                              placeholder="Tell us what you were looking for or what was missing..."
                              className="w-full text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 outline-none focus:border-blue-500 resize-none"
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            {onOpenSupportTicket ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenChange(false);
                                  onOpenSupportTicket();
                                }}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                              >
                                <Mail className="w-3 h-3" />
                                <span>Email Support</span>
                              </button>
                            ) : (
                              <span />
                            )}

                            <button
                              type="button"
                              onClick={() => handleSubmitThumbsDown(msg)}
                              disabled={msg.submittingFeedback}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {msg.submittingFeedback && <Loader2 className="w-3 h-3 animate-spin" />}
                              <span>Submit Feedback</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {/* Starter Question Chips (shown on fresh chat) */}
              {messages.length === 1 && !sending && (
                <div className="pt-1 space-y-1.5">
                  <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                    Popular questions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_QUESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => handleSend(q)}
                        className="text-left text-[11px] px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50 text-slate-700 font-medium transition-colors cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Typing Indicator */}
              {sending && (
                <div className="flex items-start">
                  <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-white border border-slate-200 text-slate-500 text-xs inline-flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    <span>Thinking...</span>
                  </div>
                </div>
              )}

              {/* Error / Rate Limit Banner */}
              {chatError && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="flex-1">{chatError}</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <div className="p-3 bg-white border-t border-slate-200 shrink-0 space-y-1.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSend();
                }}
                className="flex items-end gap-2"
              >
                <textarea
                  ref={inputRef}
                  rows={2}
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder="Ask a question about BackStory..."
                  className="compact-chat-input flex-1 text-xs leading-snug px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 outline-none focus:border-blue-500 focus:bg-white resize-none min-h-[44px] max-h-28"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  aria-label="Send message"
                  className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
              <div className="flex items-center justify-between text-[10px] text-slate-400 px-0.5">
                <span>Press Enter to send</span>
                <span>{input.length}/{MAX_MESSAGE_LENGTH}</span>
              </div>
              <AdminComponentTag name="HelpChatbotDrawer" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
