/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sparkles } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface PrivacyGuidancePanelProps {
  className?: string;
}

export default function PrivacyGuidancePanel({ className = '' }: PrivacyGuidancePanelProps) {
  return (
    <div
      className={`hidden lg:block relative bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-2.5 shadow-xs ${className}`}
    >
      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
        <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
        <h4 className="text-xs font-bold font-serif">Privacy Guidance</h4>
      </div>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif leading-relaxed">
        Use <strong>By Group</strong> or <strong>By Member</strong> to see which stories each circle or individual connection can view or comment on.
      </p>
      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif leading-relaxed">
        Use <strong>By Story</strong> to audit a specific story&rsquo;s audience and update permissions in place.
      </p>
      <AdminComponentTag name="PrivacyGuidancePanel" />
    </div>
  );
}
