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
    <div className={`relative mb-6 pb-6 border-b border-slate-200 dark:border-slate-800 ${className}`}>
      {/* Mobile Author Tour Button (upper-right corner above title row so text gets full width) */}
      <div className="flex justify-end mb-2 lg:hidden">
        <CoachTourTriggerButton tourId="author_tour" label="Author Tour" />
      </div>

      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-600/20 text-white shrink-0">
          <Feather className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold font-serif text-slate-900 dark:text-white tracking-tight">
            {title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
      </div>

      <AdminComponentTag name="AuthorHeaderPanel.tsx" />
    </div>
  );
}

export { AuthorHeaderPanel, AuthorHeaderPanel as authorHeaderPanel };
