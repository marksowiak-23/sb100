/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  LifeBuoy,
  Sparkles,
  MessageCircle,
  BookOpen,
  ArrowUpRight
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface HelpCenterPanelProps {
  onNavigate?: (tab: string) => void;
}

export default function HelpCenterPanel({ onNavigate }: HelpCenterPanelProps) {
  const handleOpenHelp = () => {
    if (onNavigate) {
      onNavigate('mbrHelpPage');
    } else {
      window.dispatchEvent(new CustomEvent('navigate-tab', { detail: { tab: 'mbrHelpPage' } }));
    }
  };

  return (
    <section className="relative bg-gradient-to-br from-blue-50/60 via-white to-indigo-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 border border-blue-200/80 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 rounded-2xl shadow-xs hover:shadow-md transition-all overflow-hidden">
      {/* Top Signature Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#0F1B35] via-blue-600 to-indigo-500" />

      <div className="p-4 space-y-3.5">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 border border-blue-200/80 dark:border-blue-700/60 flex items-center justify-center text-blue-700 dark:text-blue-400 shrink-0">
              <LifeBuoy className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white leading-tight truncate">
                Help Center
              </h3>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Free Member Support
              </span>
            </div>
          </div>
        </div>

        {/* Intro Message */}
        <p className="text-xs text-slate-600 dark:text-slate-300 font-sans leading-relaxed">
          Have a question about writing stories, photo albums, privacy, or keepsake books? Help is always a click away.
        </p>

        {/* Feature Highlights */}
        <div className="space-y-2 pt-0.5">
          <div className="flex items-start gap-2 p-2 rounded-xl bg-white/80 dark:bg-slate-800/60 border border-blue-100/90 dark:border-slate-700/70">
            <div className="w-6 h-6 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-serif font-bold text-slate-900 dark:text-white leading-tight">
                AI Help Chatbot
              </div>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 font-sans leading-snug mt-0.5">
                Get instant 24/7 answers from our built-in Help Assistant at 0 credits.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 p-2 rounded-xl bg-white/80 dark:bg-slate-800/60 border border-blue-100/90 dark:border-slate-700/70">
            <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-serif font-bold text-slate-900 dark:text-white leading-tight">
                Guides &amp; Support Team
              </div>
              <p className="text-[10.5px] text-slate-500 dark:text-slate-400 font-sans leading-snug mt-0.5">
                Browse quick-start FAQs or send a direct support message anytime.
              </p>
            </div>
          </div>
        </div>

        {/* Navigation CTA Button */}
        <button
          type="button"
          onClick={handleOpenHelp}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 bg-[#0F1B35] hover:bg-blue-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-all cursor-pointer active:scale-[0.98]"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Visit Help Center</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <AdminComponentTag name="HelpCenterPanel" />
    </section>
  );
}
