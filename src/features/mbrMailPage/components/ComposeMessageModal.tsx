import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Send, Users } from 'lucide-react';
import { MbrMessageCreate, resolveMediaUrl } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { useModalA11y } from '@/src/hooks/useModalA11y';
import type { ConnectableMember } from '../utils/sandboxMail';

interface ComposeMessageModalProps {
  isOpen: boolean;
  connections: ConnectableMember[];
  initialRecipients?: ConnectableMember[];
  initialSubject?: string;
  sending: boolean;
  onClose: () => void;
  onSend: (payload: MbrMessageCreate) => Promise<void>;
}

const getInitials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'BM';

export const ComposeMessageModal: React.FC<ComposeMessageModalProps> = ({
  isOpen,
  connections,
  initialRecipients = [],
  initialSubject = '',
  sending,
  onClose,
  onSend,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [recipientQuery, setRecipientQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const toContainerRef = useRef<HTMLDivElement>(null);
  const toInputRef = useRef<HTMLInputElement>(null);

  useModalA11y({ isOpen, onClose });

  useEffect(() => {
    if (!isOpen) return;
    setSelectedIds(initialRecipients.map((r) => r.mbrId));
    setSubject(initialSubject || '');
    setBody('');
    setRecipientQuery('');
    setError(null);
    setIsDropdownOpen(false);
    setHighlightedIndex(0);
  }, [isOpen, initialRecipients, initialSubject]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (toContainerRef.current && !toContainerRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDropdownOpen]);

  const connectionMap = useMemo(() => {
    const m = new Map<string, ConnectableMember>();
    for (const c of connections) m.set(c.mbrId, c);
    for (const r of initialRecipients) {
      if (!m.has(r.mbrId)) m.set(r.mbrId, r);
    }
    return m;
  }, [connections, initialRecipients]);

  const suggestedConnections = useMemo(() => {
    const q = recipientQuery.toLowerCase().trim();
    const selectedSet = new Set(selectedIds);
    return connections.filter(
      (c) => !selectedSet.has(c.mbrId) && (!q || c.displayName.toLowerCase().includes(q))
    );
  }, [connections, recipientQuery, selectedIds]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [recipientQuery, suggestedConnections.length]);

  if (!isOpen) return null;

  const addRecipient = (mbrId: string) => {
    setSelectedIds((prev) => (prev.includes(mbrId) ? prev : [...prev, mbrId]));
    setRecipientQuery('');
    setHighlightedIndex(0);
    setIsDropdownOpen(false);
    toInputRef.current?.focus();
  };

  const removeRecipient = (mbrId: string) => {
    setSelectedIds((prev) => prev.filter((id) => id !== mbrId));
  };

  const handleToKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isDropdownOpen) {
        setIsDropdownOpen(true);
      } else if (suggestedConnections.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % suggestedConnections.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (suggestedConnections.length > 0) {
        setHighlightedIndex((prev) =>
          prev <= 0 ? suggestedConnections.length - 1 : prev - 1
        );
      }
    } else if (e.key === 'Enter') {
      if (isDropdownOpen && suggestedConnections.length > 0) {
        e.preventDefault();
        const target = suggestedConnections[highlightedIndex] || suggestedConnections[0];
        if (target) addRecipient(target.mbrId);
      }
    } else if (e.key === 'Backspace' && !recipientQuery && selectedIds.length > 0) {
      e.preventDefault();
      removeRecipient(selectedIds[selectedIds.length - 1]);
    } else if (e.key === 'Escape' && isDropdownOpen) {
      e.stopPropagation();
      setIsDropdownOpen(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) {
      setError('Please select at least one connected member to message.');
      return;
    }
    if (!subject.trim()) {
      setError('Please enter a subject line.');
      return;
    }
    if (!body.trim()) {
      setError('Please write a message before sending.');
      return;
    }
    setError(null);
    try {
      await onSend({
        recipientMbrIds: selectedIds,
        messageSubject: subject.trim(),
        messageBody: body.trim(),
      });
    } catch (err: any) {
      setError(err?.message || 'Could not send message.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Compose New Message"
    >
      <div className="relative bg-white dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-700 rounded-2xl sm:rounded-3xl w-full max-w-2xl shadow-2xl my-2 sm:my-6">
        {/* Header */}
        <div className="relative overflow-hidden px-4 sm:px-6 py-3.5 sm:py-4 bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-[#DDD6C9] dark:border-slate-700 rounded-t-2xl sm:rounded-t-3xl flex items-center justify-between gap-3">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500" />
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-sm shadow-blue-600/20 shrink-0">
              <Send className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-serif font-bold text-slate-900 dark:text-white leading-tight">New Message</h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-serif truncate">
                Send a private note to one or more of your BackStory connections.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if ((subject.trim() || body.trim()) && !window.confirm('Discard your unsaved message draft?')) {
                return;
              }
              onClose();
            }}
            aria-label="Close compose dialog"
            className="p-2 rounded-xl bg-white/75 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-600 text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-serif font-semibold">
              {error}
            </div>
          )}

          {/* Enterable To Field with Autocomplete Suggestions Dropdown */}
          <div ref={toContainerRef} className="flex items-start gap-3">
            <label
              htmlFor="compose-to-input"
              className="w-14 shrink-0 pt-2.5 text-xs font-serif font-bold text-slate-700"
            >
              To
            </label>

            <div className="flex-1 min-w-0 relative">
              {/* Enterable Chip + Input Box */}
              <div
                onClick={() => toInputRef.current?.focus()}
                className="min-h-[40px] px-3 py-1.5 bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 rounded-xl flex flex-wrap items-center gap-1.5 cursor-text transition-all"
              >
                {selectedIds.map((id) => {
                  const member = connectionMap.get(id);
                  const label = member?.displayName || 'Connected Member';
                  return (
                    <span
                      key={id}
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-900 text-xs font-serif font-semibold"
                    >
                      <span>{label}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeRecipient(id);
                        }}
                        aria-label={`Remove ${label}`}
                        className="p-0.5 rounded-full hover:bg-blue-200/70 text-blue-700 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  );
                })}

                <input
                  id="compose-to-input"
                  ref={toInputRef}
                  type="text"
                  value={recipientQuery}
                  onFocus={() => setIsDropdownOpen(true)}
                  onChange={(e) => {
                    setRecipientQuery(e.target.value);
                    setIsDropdownOpen(true);
                  }}
                  onKeyDown={handleToKeyDown}
                  placeholder={
                    selectedIds.length === 0
                      ? 'Type a connected member’s name...'
                      : 'Add another recipient...'
                  }
                  autoComplete="off"
                  aria-autocomplete="list"
                  aria-expanded={isDropdownOpen}
                  className="flex-1 min-w-[120px] py-0.5 text-xs bg-transparent focus:outline-none font-sans text-slate-800 placeholder:text-slate-400"
                />

                {connections.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedIds(
                        selectedIds.length === connections.length
                          ? []
                          : connections.map((c) => c.mbrId)
                      );
                    }}
                    className="ml-auto text-[11px] font-serif font-semibold text-blue-600 hover:text-blue-700 hover:underline shrink-0 cursor-pointer"
                  >
                    {selectedIds.length === connections.length ? 'Clear All' : 'All'}
                  </button>
                )}
              </div>

              {/* Floating Suggested Connected Members Dropdown */}
              {isDropdownOpen && (
                <div
                  role="listbox"
                  className="absolute left-0 right-0 top-full mt-1.5 z-30 border border-slate-200 rounded-2xl bg-white shadow-xl overflow-hidden"
                >
                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                    {suggestedConnections.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400 font-serif flex flex-col items-center gap-1">
                        <Users className="w-5 h-5 text-slate-300" />
                        <span>
                          {connections.length === 0
                            ? 'You have no connected members yet. Connect with friends or family first.'
                            : recipientQuery.trim()
                            ? `No connected members matching "${recipientQuery.trim()}".`
                            : 'All connected members have been added.'}
                        </span>
                      </div>
                    ) : (
                      suggestedConnections.map((c, idx) => {
                        const isHighlighted = idx === highlightedIndex;
                        const avatarUrl = c.profilePic ? resolveMediaUrl(c.profilePic) : null;
                        return (
                          <button
                            key={c.mbrId}
                            type="button"
                            role="option"
                            aria-selected={isHighlighted}
                            onMouseEnter={() => setHighlightedIndex(idx)}
                            onMouseDown={(e) => {
                              // Prevent input blur before click completes
                              e.preventDefault();
                              addRecipient(c.mbrId);
                            }}
                            className={`w-full px-3 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                              isHighlighted ? 'bg-blue-50/90' : 'hover:bg-slate-50'
                            }`}
                          >
                            {avatarUrl ? (
                              <img
                                src={avatarUrl}
                                alt={c.displayName}
                                className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[11px] font-bold shrink-0">
                                {getInitials(c.displayName)}
                              </div>
                            )}
                            <span className="text-xs font-serif font-semibold text-slate-800 truncate">
                              {c.displayName}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Subject */}
          <div className="flex items-center gap-3">
            <label
              htmlFor="compose-subject-input"
              className="w-14 shrink-0 text-xs font-serif font-bold text-slate-700"
            >
              Subject
            </label>
            <input
              id="compose-subject-input"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
              placeholder="What is this message about?"
              className="flex-1 min-w-0 px-3.5 py-2 text-sm font-serif bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all"
              required
            />
          </div>

          {/* Message Body */}
          <div className="flex items-start gap-3">
            <label
              htmlFor="compose-message-input"
              className="w-14 shrink-0 pt-2.5 text-xs font-serif font-bold text-slate-700"
            >
              Message
            </label>
            <textarea
              id="compose-message-input"
              rows={6}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your message here..."
              className="flex-1 min-w-0 px-3.5 py-2.5 text-sm font-serif bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 leading-relaxed transition-all"
              required
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-serif font-bold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-serif font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{sending ? 'Sending...' : selectedIds.length > 1 ? `Send to ${selectedIds.length} Members` : 'Send Message'}</span>
            </button>
          </div>
        </form>
        <AdminComponentTag name="ComposeMessageModal" />
      </div>
    </div>
  );
};
