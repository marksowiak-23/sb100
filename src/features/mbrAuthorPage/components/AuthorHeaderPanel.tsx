/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Feather } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { CoachTourTriggerButton } from '@/src/features/coachMarks';

interface AuthorHeaderPanelProps {
  title?: string;
  description?: string;
  className?: string;
}

export default function AuthorHeaderPanel({
  title = 'BackStory Author Studio',
  description = 'Craft, organize, and preserve the chapters of your life story.',
  className = ''
}: AuthorHeaderPanelProps) {
  return (
    <div className={`relative mb-3 lg:mb-6 pb-3 lg:pb-6 border-b border-slate-200 dark:border-slate-800 ${className}`}>
      <div className="flex items-center justify-between gap-2.5 sm:gap-3 min-w-0">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-600/20 text-white shrink-0">
            <Feather className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-2xl font-bold font-serif text-slate-900 dark:text-white tracking-tight leading-tight">
              {title}
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
              {description}
            </p>
          </div>
        </div>

        {/* Mobile Author Tour Button (inline on right to keep header compact on mobile) */}
        <div className="shrink-0 lg:hidden">
          <CoachTourTriggerButton tourId="author_tour" label="Tour" />
        </div>
      </div>

      <AdminComponentTag name="AuthorHeaderPanel.tsx" />
    </div>
  );
}

export { AuthorHeaderPanel, AuthorHeaderPanel as authorHeaderPanel };
