/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Share2,
  X,
  Mail,
  MessageCircle,
  MessageSquareText,
  Copy,
  Check,
  ExternalLink,
  BookOpen,
  RotateCcw,
  Send,
  Smartphone,
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

const MAX_TEASER_CHARS = 320;

interface ShareStoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSandbox?: boolean;
  senderName?: string;
  storyId?: string | null;
  storyTitle: string;
  storyTopic?: string;
  storyContent: string;
  onOpenBackStoryEmail?: () => void;
}

/**
 * Extracts a clean, enticing opening snippet (~260 chars) suitable for social posts,
 * text messages, and email teasers.
 */
function buildDefaultTeaser(rawContent: string): string {
  const cleaned = (rawContent || '')
    .replace(/^<!--story-layout:[\s\S]*?-->\s*/i, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  const targetMax = 240;
  if (cleaned.length <= targetMax) return cleaned;

  const slice = cleaned.slice(0, targetMax);
  const lastSentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  let teaser: string;
  if (lastSentenceEnd >= 110) {
    teaser = slice.slice(0, lastSentenceEnd + 1).trim();
  } else {
    const lastSpace = slice.lastIndexOf(' ');
    teaser = (lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trim();
  }

  if (!teaser.endsWith('...') && !teaser.endsWith('…')) {
    teaser = teaser.replace(/[,;:\s]+$/, '') + '…';
  }
  return teaser;
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

export default function ShareStoryModal({
  isOpen,
  onClose,
  isSandbox = false,
  senderName = 'A BackStory Member',
  storyId,
  storyTitle,
  storyTopic,
  storyContent,
  onOpenBackStoryEmail,
}: ShareStoryModalProps) {
  const defaultTeaser = useMemo(() => buildDefaultTeaser(storyContent), [storyContent]);
  const [teaserText, setTeaserText] = useState(defaultTeaser);
  const [copiedType, setCopiedType] = useState<'link' | 'snippet' | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTeaserText(defaultTeaser);
    setCopiedType(null);
    setFeedbackMsg(null);
  }, [isOpen, defaultTeaser]);

  if (!isOpen) return null;

  const displayTitle = storyTitle.trim() || 'My BackStory';
  const displayTopic = (storyTopic || '').trim();
  const displaySender = senderName.trim() || 'A BackStory Member';

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://realbackstory.com';
  const shareUrl = storyId
    ? `${origin}/?tab=mbrStoryFeedPage&storyId=${encodeURIComponent(storyId)}`
    : `${origin}/?tab=mbrStoryFeedPage`;

  const cleanTeaser = teaserText.trim();
  const fullShareMessage = cleanTeaser
    ? `I just published "${displayTitle}" on BackStory:\n\n“${cleanTeaser}”\n\nRead the rest on BackStory: ${shareUrl}`
    : `I just published "${displayTitle}" on BackStory! Come read the full story: ${shareUrl}`;

  const shortSocialText = cleanTeaser
    ? `I just published "${displayTitle}" on BackStory — “${cleanTeaser}” Read the rest on BackStory:`
    : `I just published "${displayTitle}" on BackStory! Read the full story:`;

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const flashFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `${displayTitle} — BackStory`,
        text: cleanTeaser
          ? `“${cleanTeaser}” — Read the rest of "${displayTitle}" on BackStory:`
          : `Read "${displayTitle}" by ${displaySender} on BackStory:`,
        url: shareUrl,
      });
      flashFeedback('Shared successfully!');
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        flashFeedback('Unable to open device share sheet.');
      }
    }
  };

  const handleOpenPopup = (url: string, label: string) => {
    if (isSandbox) {
      flashFeedback(`Opened ${label} share preview (Sandbox mode).`);
    }
    window.open(url, '_blank', 'noopener,noreferrer,width=640,height=580');
  };

  const handleShareSms = () => {
    const encoded = encodeURIComponent(fullShareMessage);
    // iOS uses sms:&body=..., Android & most others use sms:?body=...
    const smsHref = isIosDevice() ? `sms:&body=${encoded}` : `sms:?body=${encoded}`;
    window.location.href = smsHref;
    flashFeedback('Opening your text messaging app...');
  };

  const handleShareMailto = () => {
    const subject = encodeURIComponent(`Read my story on BackStory: "${displayTitle}"`);
    const body = encodeURIComponent(fullShareMessage);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
    flashFeedback('Opening your email app...');
  };

  const handleCopy = async (type: 'link' | 'snippet') => {
    const value = type === 'link' ? shareUrl : fullShareMessage;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      flashFeedback(type === 'link' ? 'Story link copied to clipboard!' : 'Share message & link copied!');
      window.setTimeout(() => setCopiedType((prev) => (prev === type ? null : prev)), 2500);
    } catch {
      flashFeedback('Could not access clipboard. Please copy manually.');
    }
  };

  const socialChannels = [
    {
      id: 'facebook',
      name: 'Facebook',
      subtitle: 'Share to Feed',
      bgClass: 'bg-[#1877F2]/10 hover:bg-[#1877F2]/15 border-[#1877F2]/25 text-[#1877F2]',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.77l-.44 2.91h-2.33V22c4.78-.76 8.43-4.92 8.43-9.94z" />
        </svg>
      ),
      onClick: () =>
        handleOpenPopup(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shortSocialText)}`,
          'Facebook'
        ),
    },
    {
      id: 'x',
      name: 'X (Twitter)',
      subtitle: 'Post a snippet',
      bgClass: 'bg-slate-900/5 hover:bg-slate-900/10 border-slate-300 text-slate-900',
      icon: (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
      onClick: () =>
        handleOpenPopup(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(shortSocialText)}&url=${encodeURIComponent(shareUrl)}`,
          'X'
        ),
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      subtitle: 'Share with network',
      bgClass: 'bg-[#0A66C2]/10 hover:bg-[#0A66C2]/15 border-[#0A66C2]/25 text-[#0A66C2]',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      ),
      onClick: () =>
        handleOpenPopup(
          `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
          'LinkedIn'
        ),
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      subtitle: 'Send in chat',
      bgClass: 'bg-emerald-500/10 hover:bg-emerald-500/15 border-emerald-500/25 text-emerald-700',
      icon: <MessageCircle className="w-5 h-5" />,
      onClick: () =>
        handleOpenPopup(
          `https://wa.me/?text=${encodeURIComponent(fullShareMessage)}`,
          'WhatsApp'
        ),
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0 border border-white/20">
              <Share2 className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold leading-tight truncate">
                Share Story
              </h2>
              <p className="text-xs text-emerald-50 mt-0.5 truncate">
                <span className="font-semibold text-white">“{displayTitle}”</span>
                {displayTopic ? ` • ${displayTopic}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Share modal"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {feedbackMsg && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{feedbackMsg}</span>
            </div>
          )}

          {/* Native Device Share (Mobile / Supported Browsers) */}
          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-sm font-bold shadow-sm transition-all cursor-pointer"
            >
              <Smartphone className="w-4 h-4" />
              <span>Share via Device Apps (Text, Social, Mail…)</span>
            </button>
          )}

          {/* Direct Channels: Text / SMS & Email */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Text &amp; Email
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Text / SMS */}
              <button
                type="button"
                onClick={handleShareSms}
                className="flex items-center gap-3 p-3 rounded-xl border border-teal-200 bg-teal-50/70 hover:bg-teal-100/70 text-left transition-colors cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <MessageSquareText className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 group-hover:text-teal-800">
                    Text / SMS
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    Send via Messages app
                  </div>
                </div>
              </button>

              {/* Email Client */}
              <button
                type="button"
                onClick={handleShareMailto}
                className="flex items-center gap-3 p-3 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100/70 text-left transition-colors cursor-pointer group"
              >
                <div className="w-9 h-9 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Mail className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 group-hover:text-sky-800">
                    Email App
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    Open in your mail client
                  </div>
                </div>
              </button>
            </div>

            {onOpenBackStoryEmail && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenBackStoryEmail();
                }}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/60 hover:bg-indigo-100/70 text-indigo-800 text-xs font-semibold transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Send className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Send a branded BackStory Story Invitation Email instead</span>
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
              </button>
            )}
          </div>

          {/* Social Media Channels */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Social Media
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {socialChannels.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={ch.onClick}
                  className={`flex items-center gap-2.5 p-2.5 sm:p-3 rounded-xl border text-left transition-all cursor-pointer ${ch.bgClass}`}
                >
                  <div className="w-8 h-8 rounded-lg bg-white/80 flex items-center justify-center shrink-0 shadow-2xs">
                    {ch.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-sm font-bold leading-tight truncate">
                      {ch.name}
                    </div>
                    <div className="text-[10.5px] opacity-80 truncate">
                      {ch.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Editable Teaser Snippet */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="share-story-teaser"
                className="text-xs font-bold text-slate-700 flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                <span>Story Teaser Included in Share</span>
              </label>
              <div className="flex items-center gap-2">
                {teaserText !== defaultTeaser && (
                  <button
                    type="button"
                    onClick={() => setTeaserText(defaultTeaser)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-teal-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset
                  </button>
                )}
                <span className="text-[11px] text-slate-400">
                  {teaserText.length}/{MAX_TEASER_CHARS}
                </span>
              </div>
            </div>
            <textarea
              id="share-story-teaser"
              rows={3}
              maxLength={MAX_TEASER_CHARS}
              value={teaserText}
              onChange={(e) => setTeaserText(e.target.value)}
              placeholder="Write a short teaser to include when sharing your story..."
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-amber-50/30 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 resize-none leading-relaxed"
            />
          </div>

          {/* Copy Link / Copy Message */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.target.select()}
                className="flex-1 bg-transparent text-xs text-slate-600 font-mono px-1.5 focus:outline-none truncate"
              />
              <button
                type="button"
                onClick={() => handleCopy('link')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                {copiedType === 'link' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleCopy('snippet')}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              {copiedType === 'snippet' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Share Message &amp; Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Copy Full Share Message &amp; Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>

        <AdminComponentTag name="ShareStoryModal" />
      </div>
    </div>,
    document.body
  );
}
