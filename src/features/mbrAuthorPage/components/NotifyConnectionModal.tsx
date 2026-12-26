/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  Mail,
  Send,
  X,
  Search,
  Users,
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BookOpen,
  RotateCcw,
  Inbox,
} from 'lucide-react';
import { taskApi, resolveMediaUrl } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

const MAX_EXCERPT_CHARS = 700;

interface ConnectionOption {
  mbrId: string;
  name: string;
  location: string;
  mbrProfilePic?: string | null;
  relationship: string;
}

interface NotifyConnectionModalProps {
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

  if (teaser.length < 140 && paragraphs.length > 1) {
    teaser = `${teaser}\n\n${paragraphs[1]}`;
  }

  const targetMax = 420;
  let wasTruncated = hasMoreParagraphs;

  if (teaser.length > targetMax) {
    const slice = teaser.slice(0, targetMax);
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

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SANDBOX_CONNECTIONS: ConnectionOption[] = [
  {
    mbrId: 'sandbox-conn-1',
    name: 'Sarah Johnson',
    location: 'Madison, WI',
    relationship: 'Family',
  },
  {
    mbrId: 'sandbox-conn-2',
    name: 'David Miller',
    location: 'Chicago, IL',
    relationship: 'Friends-Close',
  },
  {
    mbrId: 'sandbox-conn-3',
    name: 'Emily Chen',
    location: 'Minneapolis, MN',
    relationship: 'Friends',
  },
];

export default function NotifyConnectionModal({
  isOpen,
  onClose,
  isSandbox = false,
  mbrId,
  senderName = 'A BackStory Member',
  storyId,
  storyTitle,
  storyTopic,
  storyContent,
}: NotifyConnectionModalProps) {
  const defaultExcerpt = useMemo(() => buildDefaultStoryExcerpt(storyContent), [storyContent]);

  const [connections, setConnections] = useState<ConnectionOption[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sendEmail, setSendEmail] = useState(false);
  const [storyExcerpt, setStoryExcerpt] = useState(defaultExcerpt);
  const [personalMessage, setPersonalMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [showSentPopup, setShowSentPopup] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<{
    notifiedCount: number;
    emailedCount: number;
    recipientNames: string[];
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setResultMsg(null);
    setShowSentPopup(false);
    setStoryExcerpt(defaultExcerpt);
    setSendEmail(false);
    setSearchQuery('');
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    let cancelled = false;
    const loadConnections = async () => {
      setLoadingConnections(true);
      try {
        if (isSandbox) {
          let sandboxList = SANDBOX_CONNECTIONS;
          try {
            const stored = sessionStorage.getItem('sb_sandbox_connections');
            if (stored) {
              const parsed = JSON.parse(stored);
              if (Array.isArray(parsed) && parsed.length > 0) {
                sandboxList = parsed.map((c: any, idx: number) => ({
                  mbrId: c.mbrId || c.connMbrId || `sandbox-conn-${idx + 1}`,
                  name: c.name || c.fullName || 'Connected Member',
                  location: c.location || '',
                  mbrProfilePic: c.mbrProfilePic || null,
                  relationship: c.relationship || 'Connected',
                }));
              }
            }
          } catch {}
          if (!cancelled) {
            setConnections(sandboxList);
          }
          return;
        }

        if (!mbrId) {
          if (!cancelled) setConnections([]);
          return;
        }

        const summary = await taskApi.getMemberConnectionsSummary(mbrId);
        if (cancelled) return;
        const list: ConnectionOption[] = (Array.isArray(summary) ? summary : [])
          .filter((c) => c && c.mbrId && c.mbrId !== mbrId)
          .map((c) => ({
            mbrId: c.mbrId,
            name: c.name || 'BackStory Member',
            location: c.location || '',
            mbrProfilePic: c.mbrProfilePic || null,
            relationship: c.relationship || 'Connected',
          }))
          .sort((a, b) => a.name.localeCompare(b.name));
        setConnections(list);
      } catch (err: any) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Unable to load your connections. Please try again.');
        }
      } finally {
        if (!cancelled) setLoadingConnections(false);
      }
    };

    void loadConnections();
    return () => {
      cancelled = true;
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, [isOpen, isSandbox, mbrId, defaultExcerpt]);

  const filteredConnections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return connections;
    return connections.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.relationship || '').toLowerCase().includes(q) ||
        (c.location || '').toLowerCase().includes(q)
    );
  }, [connections, searchQuery]);

  const selectedConnections = useMemo(
    () => connections.filter((c) => selectedIds.includes(c.mbrId)),
    [connections, selectedIds]
  );

  if (!isOpen) return null;

  const displayTitle = storyTitle.trim() || 'Untitled Story';
  const displayTopic = (storyTopic || '').trim();
  const displaySender = senderName.trim() || 'A BackStory Member';

  const toggleConnection = (id: string) => {
    setErrorMsg(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    setErrorMsg(null);
    const filteredIds = filteredConnections.map((c) => c.mbrId);
    setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const flashSentAndClose = () => {
    setShowSentPopup(true);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setShowSentPopup(false);
      onClose();
    }, 1400);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResultMsg(null);

    if (selectedIds.length === 0) {
      setErrorMsg('Please select at least one connected member to notify.');
      return;
    }

    setSending(true);
    try {
      if (isSandbox) {
        await new Promise((r) => setTimeout(r, 450));
        const names = selectedConnections.map((c) => c.name);
        try {
          const storageKey = `sb_sandbox_story_notifications_${mbrId || 'sandbox'}`;
          const existing = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
          existing.push({
            id: `sb-notify-${Date.now()}`,
            storyId: storyId || null,
            storyTitle: displayTitle,
            recipientMbrIds: selectedIds,
            recipientNames: names,
            sendEmail,
            personalMessage: personalMessage.trim() || null,
            storyExcerpt: storyExcerpt.trim() || defaultExcerpt,
            sentAt: new Date().toISOString(),
          });
          sessionStorage.setItem(storageKey, JSON.stringify(existing));
        } catch {}

        const count = selectedIds.length;
        const emailNote = sendEmail
          ? ` and sent ${count} email alert${count === 1 ? '' : 's'}`
          : '';
        setResultMsg({
          notifiedCount: count,
          emailedCount: sendEmail ? count : 0,
          recipientNames: names,
          text: `Sent a BackStory inbox message to ${count} connection${count === 1 ? '' : 's'}${emailNote} (Sandbox mode)!`,
        });
        setSelectedIds([]);
        setPersonalMessage('');
        flashSentAndClose();
        return;
      }

      if (!storyId) {
        setErrorMsg('Story ID is missing. Please save and publish your story first.');
        return;
      }

      const res = await taskApi.notifyStoryConnections(storyId, {
        recipientMbrIds: selectedIds,
        sendEmail,
        personalMessage: personalMessage.trim() || undefined,
        storyExcerpt: storyExcerpt.trim() || undefined,
      });

      setResultMsg({
        notifiedCount: res.notifiedCount,
        emailedCount: res.emailedCount,
        recipientNames: res.recipientNames || [],
        text: res.message,
      });
      setSelectedIds([]);
      setPersonalMessage('');
      flashSentAndClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to notify connections. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !sending) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Flash "Message sent!" Pop-up Overlay */}
        {showSentPopup && (
          <div className="absolute inset-0 z-[110] flex items-center justify-center bg-slate-900/45 backdrop-blur-[2px] p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-emerald-200 px-7 py-6 flex flex-col items-center text-center max-w-xs w-full animate-in fade-in zoom-in-95 duration-200">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-3 shadow-inner">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Message sent!</h3>
              {resultMsg?.text && (
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {resultMsg.text}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0 border border-white/20">
              <Bell className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold leading-tight truncate">
                Notify a Connection
              </h2>
              <p className="text-xs text-sky-100 mt-0.5 truncate">
                Share a sneak peek of <span className="font-semibold text-white">“{displayTitle}”</span>
                {displayTopic ? ` • ${displayTopic}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSend} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Status Alerts */}
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {resultMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">{resultMsg.text}</p>
                {resultMsg.recipientNames.length > 0 && (
                  <p className="text-xs text-emerald-700">
                    Notified: {resultMsg.recipientNames.join(', ')}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Connection Picker */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Select Connected Members</span>
                {selectedIds.length > 0 && (
                  <span className="ml-1 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700">
                    {selectedIds.length} selected
                  </span>
                )}
              </label>
              {connections.length > 0 && (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleSelectAllFiltered}
                    className="font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    Select All
                  </button>
                  {selectedIds.length > 0 && (
                    <>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={handleClearSelection}
                        className="font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                      >
                        Clear
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Selected Chips */}
            {selectedConnections.length > 0 && (
              <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-indigo-50/60 border border-indigo-100">
                {selectedConnections.map((conn) => (
                  <span
                    key={conn.mbrId}
                    className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-xs font-semibold bg-white text-indigo-800 border border-indigo-200 shadow-xs"
                  >
                    <span>{conn.name}</span>
                    <button
                      type="button"
                      onClick={() => toggleConnection(conn.mbrId)}
                      aria-label={`Remove ${conn.name}`}
                      className="p-0.5 rounded-full hover:bg-indigo-100 text-indigo-500 hover:text-indigo-800 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search your connections by name or relationship..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
            </div>

            {/* Connections List */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 max-h-48 overflow-y-auto divide-y divide-slate-100">
              {loadingConnections ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                  <span>Loading your connections...</span>
                </div>
              ) : filteredConnections.length === 0 ? (
                <div className="py-7 px-4 text-center text-xs text-slate-500">
                  {connections.length === 0
                    ? 'You do not have any connected members yet. Connect with family and friends on the Connections page first.'
                    : 'No connected members match your search.'}
                </div>
              ) : (
                filteredConnections.map((conn) => {
                  const isSelected = selectedIds.includes(conn.mbrId);
                  const avatarUrl = conn.mbrProfilePic ? resolveMediaUrl(conn.mbrProfilePic) : null;
                  return (
                    <button
                      key={conn.mbrId}
                      type="button"
                      onClick={() => toggleConnection(conn.mbrId)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-indigo-50/90' : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={conn.name}
                            className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(conn.name)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-800 truncate">
                            {conn.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {conn.relationship}
                            {conn.location ? ` • ${conn.location}` : ''}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Story Sneak Peek / Partial Read */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="notify-conn-excerpt"
                className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5"
              >
                <BookOpen className="w-4 h-4 text-amber-600" />
                <span>Story Sneak Peek (Partial Read)</span>
              </label>
              <div className="flex items-center gap-2">
                {storyExcerpt !== defaultExcerpt && (
                  <button
                    type="button"
                    onClick={() => setStoryExcerpt(defaultExcerpt)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                )}
                <span className="text-[11px] text-slate-400">
                  {storyExcerpt.length}/{MAX_EXCERPT_CHARS}
                </span>
              </div>
            </div>
            <textarea
              id="notify-conn-excerpt"
              rows={4}
              maxLength={MAX_EXCERPT_CHARS}
              value={storyExcerpt}
              onChange={(e) => setStoryExcerpt(e.target.value)}
              placeholder="A brief excerpt from your story to entice your connections to read the rest on BackStory..."
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-amber-50/30 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 resize-y leading-relaxed"
            />
            <p className="text-[11px] text-slate-500">
              Recipients will see this opening preview along with an invitation to open BackStory and read the full story.
            </p>
          </div>

          {/* Optional Personal Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="notify-conn-note"
              className="text-xs sm:text-sm font-bold text-slate-800"
            >
              Personal Note <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              id="notify-conn-note"
              rows={2}
              maxLength={500}
              value={personalMessage}
              onChange={(e) => setPersonalMessage(e.target.value)}
              placeholder={`e.g., "Thought you'd enjoy this memory — let me know what you think!"`}
              className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 resize-none"
            />
          </div>

          {/* Delivery Channel Options */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                <Inbox className="w-4 h-4" />
              </div>
              <div className="text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-slate-900">BackStory Inbox Message (Default):</span>{' '}
                Selected connections will receive a message from <span className="font-semibold">{displaySender}</span> in their BackStory Messaging Inbox with the sneak peek above.
              </div>
            </div>

            <label className="flex items-start gap-2.5 pt-2 border-t border-slate-200/80 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sendEmail}
                onChange={(e) => setSendEmail(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <div className="text-xs text-slate-700 leading-relaxed">
                <span className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-sky-600" />
                  Also alert selected connections via email
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Send an enticing email preview with a direct link to BackStory so they can come read the rest of your story.
                </p>
              </div>
            </label>
          </div>
        </form>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-slate-500 hidden sm:block">
            {selectedIds.length === 0
              ? 'Choose one or more connections above'
              : `Sending to ${selectedIds.length} connection${selectedIds.length === 1 ? '' : 's'}${sendEmail ? ' (Inbox + Email)' : ' (Inbox only)'}`}
          </div>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={sending}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSend}
              disabled={sending || selectedIds.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm transition-colors cursor-pointer"
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>
                    Notify {selectedIds.length > 0 ? `${selectedIds.length} ` : ''}
                    {selectedIds.length === 1 ? 'Connection' : 'Connections'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        <AdminComponentTag name="NotifyConnectionModal" />
      </div>
    </div>,
    document.body
  );
}
