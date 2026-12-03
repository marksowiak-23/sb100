/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export default function SbPublicAboutCard() {
  return (
    <section
      aria-label="About BackStory"
      className="bg-[#FDFCFB] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-2xl sm:rounded-3xl px-5 py-4 sm:px-6 sm:py-5 shadow-[0_8px_20px_rgba(0,0,0,0.015)] relative overflow-hidden"
    >
      {/* Subtle Top Accent */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-blue-500 to-indigo-500 opacity-75" />

      <div className="flex items-start gap-3.5 sm:gap-4">
        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/50 flex items-center justify-center shrink-0 mt-0.5">
          <BookOpen className="w-5 h-5 text-amber-600 dark:text-amber-400" />
        </div>

        <div className="space-y-1.5 min-w-0">
          <p className="text-sm sm:text-[15px] font-serif text-slate-800 dark:text-slate-100 leading-relaxed">
            <span className="font-bold text-slate-900 dark:text-white">BackStory</span> is your tool to write and share your story with friends and family. With help from your{' '}
            <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 dark:text-indigo-300">
              <Sparkles className="w-3.5 h-3.5 inline shrink-0" />
              StoryMate AI
            </span>
            , it&apos;s easy!
          </p>

          <p className="text-xs sm:text-sm font-serif font-bold tracking-wide text-amber-700 dark:text-amber-400">
            Live it. Write it. Share it.
          </p>
        </div>
      </div>

      <AdminComponentTag name="SbPublicAboutCard" />
    </section>
  );
}
