/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Mail,
  Send,
  X,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  Shield,
  BookOpen,
  RotateCcw
} from 'lucide-react';
import { externalInviteApi, taskApi } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_RECIPIENTS = 20;
const MAX_EXCERPT_CHARS = 700;

interface GroupOption {
  grpId: string;
  grpName: string;
  isCustom?: boolean;
}

interface ShareStoryEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSandbox?: boolean;
  mbrId?: string;
  senderName?: string;
  storyId?: string | null;
  storyTitle: string;
  storyTopic?: string;
  storyContent: string;
}

/**
 * Extracts a clean, enticing opening paragraph (~1 paragraph / up to ~420 chars)
 * from the story body, stripping layout comments and HTML tags.
 */
function buildDefaultStoryExcerpt(rawContent: string): string {
  const cleaned = (rawContent || '')
    .replace(/^<!--story-layout:[\s\S]*?-->\s*/i, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\r\n/g, '\n')
    .trim();

  if (!cleaned) return '';

  const paragraphs = cleaned
    .split(/\n\s*\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  let teaser = paragraphs[0] || cleaned.replace(/\s+/g, ' ').trim();
  const hasMoreParagraphs = paragraphs.length > 1;

  // If the first paragraph is very short (< 140 chars) and there's a second paragraph, pull in part of the second
  if (teaser.length < 140 && paragraphs.length > 1) {
    teaser = `${teaser}\n\n${paragraphs[1]}`;
  }

  const targetMax = 420;
  let wasTruncated = hasMoreParagraphs;

  if (teaser.length > targetMax) {
    const slice = teaser.slice(0, targetMax);
    // Prefer ending cleanly at a sentence boundary if reasonably long
    const lastSentenceEnd = Math.max(
      slice.lastIndexOf('. '),
      slice.lastIndexOf('! '),
      slice.lastIndexOf('? ')
    );
    if (lastSentenceEnd >= 180) {
      teaser = slice.slice(0, lastSentenceEnd + 1).trim();
    } else {
      const lastSpace = slice.lastIndexOf(' ');
      teaser = (lastSpace > 120 ? slice.slice(0, lastSpace) : slice).trim();
    }
    wasTruncated = true;
  }

  if (wasTruncated && !teaser.endsWith('...') && !teaser.endsWith('…')) {
    teaser = teaser.replace(/[,;:\s]+$/, '') + '…';
  }

  return teaser;
}

const SANDBOX_GROUPS: GroupOption[] = [
  { grpId: 'grp-family', grpName: 'Family', isCustom: false },
  { grpId: 'grp-friends', grpName: 'Friends', isCustom: false },
  { grpId: 'grp-close-circle', grpName: 'Close Circle', isCustom: true },
];

export default function ShareStoryEmailModal({
  isOpen,
  onClose,
  isSandbox = false,
  mbrId,
  senderName = 'A BackStory Member',
  storyId,
  storyTitle,
  storyTopic,
  storyContent,
}: ShareStoryEmailModalProps) {
  const defaultExcerpt = useMemo(() => buildDefaultStoryExcerpt(storyContent), [storyContent]);

  const [groups, setGroups] = useState<GroupOption[]>([]);
  const [selectedGrpId, setSelectedGrpId] = useState<string>('');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [storyExcerpt, setStoryExcerpt] = useState(defaultExcerpt);
  const [personalMessage, setPersonalMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<{
    sentCount: number;
    existingMemberCount?: number;
    existingMemberEmails?: string[];
    failedEmails: { email: string; reason: string }[];
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setResultMsg(null);
    setStoryExcerpt(defaultExcerpt);

    let cancelled = false;
    const loadGroups = async () => {
      if (isSandbox) {
        if (!cancelled) {
          setGroups(SANDBOX_GROUPS);
          setSelectedGrpId((prev) => prev || SANDBOX_GROUPS[0].grpId);
        }
        return;
      }

      try {
        const [globalRes, customRes] = await Promise.all([
          taskApi.getGroupsGlobal().catch(() => []),
          mbrId ? taskApi.getGroupsCustom(mbrId).catch(() => []) : Promise.resolve([]),
        ]);
        if (cancelled) return;
        const combined: GroupOption[] = [
          ...(Array.isArray(globalRes) ? globalRes : [])
            .filter((g: any) => (g.grpName || '').trim().toLowerCase() !== 'public')
            .map((g: any) => ({ grpId: g.grpId, grpName: g.grpName, isCustom: false })),
          ...(Array.isArray(customRes) ? customRes : []).map((g: any) => ({
            grpId: g.grpId,
            grpName: g.grpName,
            isCustom: true,
          })),
        ];
        setGroups(combined);
        if (combined.length > 0) {
          setSelectedGrpId((prev) =>
            combined.some((g) => g.grpId === prev) ? prev : combined[0].grpId
          );
        }
      } catch {
        // Non-blocking — group assignment is optional
      }
    };

    void loadGroups();
    return () => {
      cancelled = true;
    };
  }, [isOpen, isSandbox, mbrId, defaultExcerpt]);

  if (!isOpen) return null;

  const displaySender = senderName.trim() || 'A BackStory Member';
  const displayTitle = storyTitle.trim() || 'My BackStory';
  const displayTopic = (storyTopic || '').trim();

  const addEmailsFromString = (raw: string): string[] => {
    const tokens = raw
      .split(/[\s,;]+/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    if (!tokens.length) return recipients;

    const next = [...recipients];
    const invalid: string[] = [];

    for (const token of tokens) {
      if (next.length >= MAX_RECIPIENTS) {
        setErrorMsg(`You can invite up to ${MAX_RECIPIENTS} recipients at a time.`);
        break;
      }
      if (!EMAIL_RE.test(token)) {
        invalid.push(token);
        continue;
      }
      if (!next.includes(token)) {
        next.push(token);
      }
    }

    if (invalid.length > 0) {
      setErrorMsg(`Invalid email address: ${invalid.join(', ')}`);
    } else {
      setErrorMsg(null);
    }

    setRecipients(next);
    return next;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === ';' || e.key === 'Tab') {
      if (emailInput.trim()) {
        e.preventDefault();
        addEmailsFromString(emailInput);
        setEmailInput('');
      }
    } else if (e.key === 'Backspace' && !emailInput && recipients.length > 0) {
      setRecipients((prev) => prev.slice(0, -1));
    }
  };

  const handleRemoveRecipient = (email: string) => {
    setRecipients((prev) => prev.filter((r) => r !== email));
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResultMsg(null);

    let finalRecipients = recipients;
    if (emailInput.trim()) {
      finalRecipients = addEmailsFromString(emailInput);
      setEmailInput('');
    }

    if (finalRecipients.length === 0) {
      setErrorMsg('Please add at least one valid recipient email address.');
      return;
    }

    setSending(true);
    try {
      if (isSandbox) {
        await new Promise((r) => setTimeout(r, 500));
        try {
          const rawMbr = sessionStorage.getItem('sb_current_mbr');
          const resolvedMbrId = mbrId || (rawMbr ? JSON.parse(rawMbr)?.mbrId : 'sandbox') || 'sandbox';
          const storageKey = `sb_sandbox_contact_via_email_${resolvedMbrId}`;
          const existing = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
          const nowIso = new Date().toISOString();
          finalRecipients.forEach((email) => {
            existing.push({
              mbrContactViaEmailId: `sb-story-share-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              mbrId: resolvedMbrId,
              inviteeEmail: email,
              grpId: selectedGrpId || null,
              templateId: 'STORY_TEASER',
              storyId: storyId || null,
              storyTitle: displayTitle,
              personalMessage: personalMessage.trim() || null,
              inviteStatusCd: 'PENDING',
              sentCount: 1,
              lastSentAt: nowIso,
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          });
          sessionStorage.setItem(storageKey, JSON.stringify(existing));
        } catch {}
        setResultMsg({
          sentCount: finalRecipients.length,
          existingMemberCount: 0,
          existingMemberEmails: [],
          failedEmails: [],
          text: `Sent story sneak peek to ${finalRecipients.length} recipient${finalRecipients.length === 1 ? '' : 's'} (Sandbox mode)!`,
        });
        setRecipients([]);
        setPersonalMessage('');
        return;
      }

      const res = await externalInviteApi.sendInvites({
        recipients: finalRecipients,
        templateId: 'STORY_TEASER',
        personalMessage: personalMessage.trim() || undefined,
        grpId: selectedGrpId || undefined,
        storyId: storyId || undefined,
        storyTitle: displayTitle,
        storyTopic: displayTopic || undefined,
        storyExcerpt: storyExcerpt.trim() || undefined,
      });

      setResultMsg({
        sentCount: res.sentCount,
        existingMemberCount: res.existingMemberCount || 0,
        existingMemberEmails: res.existingMemberEmails || [],
        failedEmails: res.failedEmails || [],
        text: res.message,
      });
      if (res.sentCount > 0 || (res.existingMemberCount || 0) > 0) {
        setRecipients([]);
        setPersonalMessage('');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to send story invitations. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4">
      <div className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-700/40 flex items-center justify-between bg-gradient-to-r from-[#0F1B35] via-[#133B5C] to-[#13547A] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 text-amber-200 flex items-center justify-center shadow-xs shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-serif font-bold text-white truncate">
                Invite &amp; Share Story via Email
              </h2>
              <p className="text-xs text-sky-100/85 truncate">
                Send an enticing sneak peek of &ldquo;{displayTitle}&rdquo; to invite friends or family to BackStory.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-xl text-sky-100/80 hover:text-white hover:bg-white/15 cursor-pointer transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSend} className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* 1. Recipients Multi-Email Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-serif font-bold text-slate-800 dark:text-slate-100">
                1. Recipient Email Addresses *
              </label>
              <span className="text-[10px] font-mono text-slate-400">
                {recipients.length} / {MAX_RECIPIENTS}
              </span>
            </div>
            <div className="p-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-500 space-y-2">
              {recipients.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {recipients.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200 text-[11px] font-mono font-medium"
                    >
                      <span>{email}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveRecipient(email)}
                        className="hover:text-rose-600 cursor-pointer"
                        aria-label={`Remove ${email}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onBlur={() => {
                    if (emailInput.trim()) {
                      addEmailsFromString(emailInput);
                      setEmailInput('');
                    }
                  }}
                  placeholder="name@example.com (press Enter or comma to add multiple)"
                  className="flex-1 bg-transparent text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none py-1 px-1"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (emailInput.trim()) {
                      addEmailsFromString(emailInput);
                      setEmailInput('');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add</span>
                </button>
              </div>
            </div>
            <p className="text-[10px] text-slate-400">
              Tip: Paste multiple email addresses separated by commas, spaces, or line breaks.
            </p>
          </div>

          {/* 2. Connection Group Selection */}
          {groups.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="share-story-group-select"
                  className="text-xs font-serif font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
                >
                  <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>2. Assign to a Connection Group</span>
                </label>
                <span className="text-[10px] text-slate-400">
                  Applied when they join &amp; connect
                </span>
              </div>
              <select
                id="share-story-group-select"
                value={selectedGrpId}
                onChange={(e) => setSelectedGrpId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-serif text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
              >
                {groups.map((grp) => (
                  <option key={grp.grpId} value={grp.grpId}>
                    {grp.grpName}
                    {grp.isCustom ? ' (Custom)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 3. Story Sneak Peek Excerpt (Editable) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-serif font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                <span>{groups.length > 0 ? '3.' : '2.'} Story Sneak Peek Excerpt</span>
              </label>
              <div className="flex items-center gap-2">
                {storyExcerpt !== defaultExcerpt && (
                  <button
                    type="button"
                    onClick={() => setStoryExcerpt(defaultExcerpt)}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
                <span className="text-[10px] font-mono text-slate-400">
                  {storyExcerpt.length} / {MAX_EXCERPT_CHARS}
                </span>
              </div>
            </div>
            <textarea
              rows={3}
              maxLength={MAX_EXCERPT_CHARS}
              value={storyExcerpt}
              onChange={(e) => setStoryExcerpt(e.target.value)}
              placeholder="A paragraph from your story to entice the reader to join BackStory and read the rest..."
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-serif leading-relaxed text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 resize-none"
            />
          </div>

          {/* 4. Optional Personal Note */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-serif font-bold text-slate-800 dark:text-slate-100">
                {groups.length > 0 ? '4.' : '3.'} Add a Personal Note{' '}
                <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <span className="text-[10px] font-mono text-slate-400">
                {personalMessage.length} / 500
              </span>
            </div>
            <textarea
              rows={2}
              maxLength={500}
              value={personalMessage}
              onChange={(e) => setPersonalMessage(e.target.value)}
              placeholder="e.g. I just wrote this memory and thought of you immediately! Would love for you to read the full story."
              className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 resize-none"
            />
          </div>

          {/* Live Email Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-slate-700 dark:text-slate-200">
              <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Live Email Preview</span>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 overflow-hidden shadow-xs">
              <div className="px-4 py-3 bg-[#0F1B35] text-white">
                <div className="font-serif font-bold text-sm tracking-tight">
                  back<span className="text-blue-400 font-sans font-normal">story</span>
                </div>
                <div className="text-[10px] text-amber-400 font-semibold">
                  Live It. Write It. Share It.
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="text-[10px] font-mono text-slate-400 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="font-bold text-slate-500">Subject:</span>{' '}
                  {displaySender} shared a sneak peek of &ldquo;{displayTitle}&rdquo; on BackStory
                </div>
                <h3 className="text-sm font-serif font-bold text-slate-900 dark:text-white">
                  {displaySender} Shared a Story With You
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>{displaySender}</strong> just shared a sneak peek of a personal story with you on{' '}
                  <strong>BackStory</strong> — a private, welcoming home for life stories, family memories, and moments worth preserving.
                </p>

                {/* Story Teaser Card */}
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 border-l-4 border-l-amber-600 space-y-1.5">
                  {displayTopic && (
                    <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 text-[9px] font-bold uppercase tracking-wider">
                      {displayTopic}
                    </span>
                  )}
                  <div className="font-serif font-bold text-sm text-[#0F1B35] dark:text-white leading-snug">
                    {displayTitle}
                  </div>
                  {storyExcerpt.trim() && (
                    <p className="font-serif text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      &ldquo;{storyExcerpt.trim()}&rdquo;
                    </p>
                  )}
                  <div className="pt-1 text-[11px] font-semibold italic text-amber-700 dark:text-amber-400">
                    There&rsquo;s more to this story — join BackStory for free to read the rest!
                  </div>
                </div>

                {personalMessage.trim() && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border-l-3 border-blue-600 text-xs text-slate-700 dark:text-slate-200 italic">
                    <div className="not-italic text-[9px] uppercase tracking-wider font-bold text-slate-400 mb-1">
                      Personal note from {displaySender}
                    </div>
                    &ldquo;{personalMessage.trim()}&rdquo;
                  </div>
                )}

                <div className="pt-1 text-center">
                  <span className="inline-block px-4 py-2 rounded-xl bg-[#13547A] text-white text-xs font-bold shadow-xs">
                    Join BackStory to Read the Full Story
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Feedback Banners */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resultMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs space-y-1.5">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{resultMsg.text}</span>
              </div>
              {resultMsg.existingMemberEmails && resultMsg.existingMemberEmails.length > 0 && (
                <div className="text-[11px] text-blue-700 dark:text-blue-300 pl-6">
                  Already on BackStory (sent direct connection invitation):{' '}
                  <span className="font-mono">{resultMsg.existingMemberEmails.join(', ')}</span>
                </div>
              )}
              {resultMsg.failedEmails.length > 0 && (
                <div className="text-[11px] text-amber-700 dark:text-amber-300 pl-6">
                  Could not send to:{' '}
                  {resultMsg.failedEmails.map((f) => `${f.email} (${f.reason})`).join(', ')}
                </div>
              )}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer transition-colors"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-serif font-bold bg-gradient-to-r from-[#13547A] to-blue-600 hover:from-[#0E4362] hover:to-blue-700 text-white shadow-sm cursor-pointer disabled:opacity-60 transition-all"
            >
              {sending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Story Invite{recipients.length > 1 ? `s (${recipients.length})` : ''}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex justify-center pt-1">
            <AdminComponentTag name="ShareStoryEmailModal" />
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
