/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, BookOpen, Sparkles, Image as ImageIcon, ListTree } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export default function AuthorSelectTopicPanel() {
  const handleOpenMobileIndex = () => {
    window.dispatchEvent(new CustomEvent('open-author-mobile-index', { detail: { showPrompt: true } }));
  };

  const handlePickTopicCardClick = () => {
    if (window.innerWidth < 1024) {
      handleOpenMobileIndex();
    }
  };

  return (
    <div className="relative bg-[#FDFCFB] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-500 to-amber-500" />

      <div className="flex flex-col items-center text-center max-w-xl mx-auto space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-xs">
          <BookOpen className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Choose a Topic to Begin Your BackStory
          </h2>
          <p className="font-serif text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Select any topic under the <strong className="font-semibold text-slate-800 dark:text-white">Story Index</strong> to start writing memories, organizing life chapters, and telling your BackStory.
          </p>
        </div>

        <div className="hidden lg:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold">
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Pick a topic from the Story Index panel on the left</span>
        </div>

        <button
          type="button"
          onClick={handleOpenMobileIndex}
          className="inline-flex lg:hidden items-center gap-2 px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
        >
          <ListTree className="w-4 h-4 shrink-0" />
          <span>Open the Story Index menu above to pick a topic</span>
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full pt-2 text-left">
          <div
            role="button"
            tabIndex={0}
            onClick={handlePickTopicCardClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handlePickTopicCardClick();
              }
            }}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5 cursor-pointer lg:cursor-default hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 lg:hover:border-slate-200/80 lg:dark:hover:border-slate-700/80 lg:hover:bg-slate-50 lg:dark:hover:bg-slate-800/60 active:scale-[0.99] lg:active:scale-100 transition-all"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-800 dark:text-white">
              <div className="flex items-center gap-2">
                <ListTree className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>1. Pick a Topic</span>
              </div>
              <span className="lg:hidden text-[10px] font-semibold text-blue-600 dark:text-blue-400">
                Tap to open
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Explore Family, Childhood, Career, Trips, Journal, or create your own custom topics.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>2. Write Your Way</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Draft freely, spark ideas from prompts, or co-write effortlessly with StoryMate AI.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
              <ImageIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>3. Enrich & Share</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Attach photos, generate voice narration, and control exactly who can read each story.
            </p>
          </div>
        </div>
      </div>

      <AdminComponentTag name="AuthorSelectTopicPanel.tsx" />
    </div>
  );
}
