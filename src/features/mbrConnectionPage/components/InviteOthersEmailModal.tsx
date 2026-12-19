/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  X,
  Heart,
  Users,
  ShieldCheck,
  Sparkles,
  Plus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  Shield
} from 'lucide-react';
import { externalInviteApi } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import type { UnifiedGroupOption } from '../types';

export type InviteTemplateId = 'FAMILY_LEGACY' | 'OLD_FRIENDS' | 'STORY_CIRCLE' | 'QUICK_HELLO';

interface InviteTemplateOption {
  id: InviteTemplateId;
  label: string;
  tagline: string;
  subject: (sender: string) => string;
  headline: string;
  body: (sender: string) => string;
  accent: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const INVITE_TEMPLATES: InviteTemplateOption[] = [
  {
    id: 'FAMILY_LEGACY',
    label: 'Family Stories & Legacy',
    tagline: 'Preserve family memories, photos & voices across generations',
    subject: (s) => `${s} invited you to preserve family memories on BackStory`,
    headline: 'Preserve Our Family Stories Together',
    body: (s) =>
      `${s} is using BackStory to capture and preserve life stories, family memories, photos, and voices for future generations — and would love for you to join in.`,
    accent: 'from-amber-500 to-orange-500',
    Icon: Heart,
  },
  {
    id: 'OLD_FRIENDS',
    label: 'Catch Up & Share Memories',
    tagline: 'Warm, nostalgic invite to reconnect with friends',
    subject: (s) => `${s} wants to share life stories with you on BackStory`,
    headline: "Let's Catch Up & Share Our Stories",
    body: (s) =>
      `${s} invited you to connect on BackStory — a quiet, welcoming place to share real life moments, favorite adventures, and stories worth remembering.`,
    accent: 'from-blue-600 to-indigo-600',
    Icon: Users,
  },
  {
    id: 'STORY_CIRCLE',
    label: 'Join My Story Circle',
    tagline: 'Private, trusted circle with full privacy control',
    subject: (s) => `You're invited to join ${s}'s private circle on BackStory`,
    headline: "You're Invited to a Private Story Circle",
    body: (s) =>
      `${s} has invited you to join their private circle on BackStory, where you have full control over who sees every story, photo album, and memory.`,
    accent: 'from-teal-600 to-emerald-600',
    Icon: ShieldCheck,
  },
  {
    id: 'QUICK_HELLO',
    label: 'Short & Sweet Invitation',
    tagline: 'Crisp, modern note for colleagues or anyone on the go',
    subject: (s) => `Come check out BackStory — invited by ${s}`,
    headline: "You're Invited to BackStory",
    body: (s) =>
      `${s} thought you'd enjoy BackStory — Live It. Write It. Share It. Create your free account in minutes to explore stories and connect with ${s}.`,
    accent: 'from-purple-600 to-pink-600',
    Icon: Sparkles,
  },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_RECIPIENTS = 20;

interface InviteOthersEmailModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSandbox?: boolean;
  senderName?: string;
  groups?: UnifiedGroupOption[];
}

export default function InviteOthersEmailModal({
  isOpen,
  onClose,
  isSandbox = false,
  senderName = 'A BackStory Member',
  groups = [],
}: InviteOthersEmailModalProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<InviteTemplateId>('FAMILY_LEGACY');
  const [selectedGrpId, setSelectedGrpId] = useState<string>('');
  const [recipients, setRecipients] = useState<string[]>([]);
  const [emailInput, setEmailInput] = useState('');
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

  const assignableGroups = groups.filter(
    (g) => (g.grpName || '').trim().toLowerCase() !== 'public'
  );

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setResultMsg(null);
      if (assignableGroups.length > 0 && !assignableGroups.some((g) => g.grpId === selectedGrpId)) {
        setSelectedGrpId(assignableGroups[0].grpId);
      }
    }
  }, [isOpen, groups]);

  if (!isOpen) return null;

  const activeTpl = INVITE_TEMPLATES.find((t) => t.id === selectedTemplate) || INVITE_TEMPLATES[0];
  const displaySender = senderName.trim() || 'A BackStory Member';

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
          const mbrId = rawMbr ? JSON.parse(rawMbr)?.mbrId || 'sandbox' : 'sandbox';
          const storageKey = `sb_sandbox_contact_via_email_${mbrId}`;
          const existing = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
          const nowIso = new Date().toISOString();
          finalRecipients.forEach((email) => {
            existing.push({
              mbrContactViaEmailId: `sb-email-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              mbrId,
              inviteeEmail: email,
              grpId: selectedGrpId || null,
              templateId: selectedTemplate,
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
          text: `Sent ${finalRecipients.length} invitation${finalRecipients.length === 1 ? '' : 's'} (Sandbox mode)!`,
        });
        setRecipients([]);
        setPersonalMessage('');
        return;
      }

      const res = await externalInviteApi.sendInvites({
        recipients: finalRecipients,
        templateId: selectedTemplate,
        personalMessage: personalMessage.trim() || undefined,
        grpId: selectedGrpId || undefined,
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
      setErrorMsg(err?.message || 'Failed to send invitations. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-700/40 flex items-center justify-between bg-gradient-to-r from-[#0F1B35] via-[#133B5C] to-[#13547A] text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 text-amber-200 flex items-center justify-center shadow-xs shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-serif font-bold text-white">
                Invite Others via Email
              </h2>
              <p className="text-xs text-sky-100/85">
                Choose a BackStory invitation template, add your personal note, and invite friends or family.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-sky-100/80 hover:text-white hover:bg-white/15 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSend} className="p-6 overflow-y-auto space-y-6">
          {/* 1. Template Selector (4 BackStory Templates) */}
          <div className="space-y-2.5">
            <label className="block text-xs font-serif font-bold text-slate-800 dark:text-slate-100">
              1. Choose an Invitation Template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {INVITE_TEMPLATES.map((tpl) => {
                const isSelected = tpl.id === selectedTemplate;
                const TplIcon = tpl.Icon;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplate(tpl.id)}
                    className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 ring-2 ring-blue-500/20 shadow-xs'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className={`w-8 h-8 rounded-xl bg-gradient-to-br ${tpl.accent} text-white flex items-center justify-center shadow-xs`}
                      >
                        <TplIcon className="w-4 h-4" />
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-serif font-bold text-slate-900 dark:text-white leading-snug">
                        {tpl.label}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                        {tpl.tagline}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Recipients + Message, followed by Live Email Preview below */}
          <div className="space-y-5">
            {/* Inputs */}
            <div className="space-y-4">
              {/* Recipients Multi-Email Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-serif font-bold text-slate-800 dark:text-slate-100">
                    2. Recipient Email Addresses *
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
                  Tip: You can paste multiple email addresses separated by commas, spaces, or line breaks.
                </p>
              </div>

              {/* Connection Group Selection */}
              {assignableGroups.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="invite-email-group-select"
                      className="text-xs font-serif font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
                    >
                      <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>3. Assign to a Connection Group</span>
                    </label>
                    <span className="text-[10px] text-slate-400">
                      Applied when they join &amp; accept your invite
                    </span>
                  </div>
                  <select
                    id="invite-email-group-select"
                    value={selectedGrpId}
                    onChange={(e) => setSelectedGrpId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-serif text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
                  >
                    {assignableGroups.map((grp) => (
                      <option key={grp.grpId} value={grp.grpId}>
                        {grp.grpName}
                        {grp.isCustom ? ' (Custom)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Personalized Message */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-serif font-bold text-slate-800 dark:text-slate-100">
                    {assignableGroups.length > 0 ? '4.' : '3.'} Add a Personalized Message{' '}
                    <span className="font-normal text-slate-400">(Optional)</span>
                  </label>
                  <span className="text-[10px] font-mono text-slate-400">
                    {personalMessage.length} / 1000
                  </span>
                </div>
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={personalMessage}
                  onChange={(e) => setPersonalMessage(e.target.value)}
                  placeholder="Write a warm personal note to include inside the invitation email..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Live Email Preview (Below Personalized Message) */}
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 flex items-center gap-1.5 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wider">
                <Eye className="w-3.5 h-3.5 text-blue-600" />
                <span>Live Email Preview</span>
              </div>
              <div className="p-4 space-y-3 text-xs">
                <div className="text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Subject:</span>{' '}
                  {activeTpl.subject(displaySender)}
                </div>
                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xs">
                  <div className="bg-[#0F1B35] px-4 py-3 text-white">
                    <div className="font-serif font-bold text-sm">BackStory</div>
                    <div className="text-[10px] text-slate-300">Live It. Write It. Share It.</div>
                  </div>
                  <div className="p-4 space-y-2.5">
                    <div className="font-serif font-bold text-sm text-slate-900 dark:text-white">
                      {activeTpl.headline}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      {activeTpl.body(displaySender)}
                    </p>
                    {personalMessage.trim() && (
                      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border-l-2 border-[#13547A] text-[11px] text-slate-700 dark:text-slate-200 italic">
                        <div className="not-italic text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                          Personal note from {displaySender}
                        </div>
                        &ldquo;{personalMessage.trim()}&rdquo;
                      </div>
                    )}
                    <div className="pt-1 text-center space-y-1">
                      <span className="inline-block px-4 py-1.5 rounded-lg bg-[#13547A] text-white text-[11px] font-bold">
                        Join {displaySender} on BackStory
                      </span>
                      <div className="text-[10px] font-semibold text-[#13547A] dark:text-sky-400">
                        www.realbackstory.com
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Alerts */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resultMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{resultMsg.text}</span>
              </div>
              {resultMsg.existingMemberEmails && resultMsg.existingMemberEmails.length > 0 && (
                <div className="text-[11px] text-blue-700 dark:text-blue-300 pl-6">
                  Already on BackStory (sent direct connection request): {resultMsg.existingMemberEmails.join(', ')}
                </div>
              )}
              {resultMsg.failedEmails.length > 0 && (
                <div className="text-[11px] text-amber-700 dark:text-amber-300 pl-6">
                  Could not deliver to: {resultMsg.failedEmails.map((f) => `${f.email} (${f.reason})`).join(', ')}
                </div>
              )}
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <AdminComponentTag name="InviteOthersEmailModal" />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={sending || (recipients.length === 0 && !emailInput.trim())}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-serif font-bold bg-[#13547A] hover:bg-[#0e405e] disabled:opacity-50 text-white shadow-xs cursor-pointer"
              >
                {sending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
