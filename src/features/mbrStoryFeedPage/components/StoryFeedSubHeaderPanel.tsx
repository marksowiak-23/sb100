/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Users } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export type ReadFilterMode = 'move_to_end' | 'hide' | 'all';

export interface StoryFeedSubHeaderPanelProps {
  storiesCount?: number;
  title?: string;
  subtitle?: string;
  connectionsOnly?: boolean;
  setConnectionsOnly?: (val: boolean) => void;
  onToggleConnectionsOnly?: (val: boolean) => void;
  showConnectionsOnlyFilter?: boolean;
  readFilterMode?: ReadFilterMode;
  onReadFilterModeChange?: (mode: ReadFilterMode) => void;
  hiddenReadCount?: number;
  totalReadCount?: number;
  className?: string;
}

export default function StoryFeedSubHeaderPanel({
  storiesCount = 0,
  title = 'Member Stories',
  subtitle = 'Ordered chronologically by most recently published chapter',
  connectionsOnly = true,
  setConnectionsOnly,
  onToggleConnectionsOnly,
  showConnectionsOnlyFilter = true,
  readFilterMode = 'move_to_end',
  onReadFilterModeChange,
  hiddenReadCount = 0,
  className = ''
}: StoryFeedSubHeaderPanelProps) {
  const handleCheckboxChange = (checked: boolean) => {
    setConnectionsOnly?.(checked);
    onToggleConnectionsOnly?.(checked);
  };

  if (!showConnectionsOnlyFilter && !onReadFilterModeChange) {
    return null;
  }

  return (
    <div className={`bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl py-3 px-3.5 sm:py-3.5 sm:px-5 shadow-sm relative overflow-hidden group ${className}`}>
      {/* Top Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />

      {/* Filter Row: Connections & Read Status */}
      <div className={`flex flex-wrap items-center gap-2.5 sm:gap-3 ${showConnectionsOnlyFilter ? 'justify-between' : 'justify-start'}`}>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <span className="text-xs font-serif font-bold text-slate-700 dark:text-slate-200 shrink-0">
            Filter:
          </span>

          {showConnectionsOnlyFilter && (
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none group">
                <input
                  type="checkbox"
                  checked={connectionsOnly}
                  onChange={(e) => handleCheckboxChange(e.target.checked)}
                  className="w-4 h-4 rounded-md border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500/20 focus:ring-2 cursor-pointer transition-all accent-blue-600"
                />
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors" />
                  <span className="text-xs font-serif font-medium text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                    My Connections Only
                  </span>
                </div>
              </label>

              {connectionsOnly && (
                <span className="text-[11px] font-sans font-semibold text-blue-600 dark:text-blue-400 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-800/60 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                  Connections
                </span>
              )}
            </div>
          )}

          {!showConnectionsOnlyFilter && onReadFilterModeChange && (
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-[11px] font-serif font-semibold">
              {([
                { id: 'move_to_end' as ReadFilterMode, label: 'Unread First' },
                { id: 'all' as ReadFilterMode, label: 'All' },
                { id: 'hide' as ReadFilterMode, label: hiddenReadCount > 0 ? `Hide Read (${hiddenReadCount})` : 'Hide Read' }
              ]).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onReadFilterModeChange(opt.id)}
                  className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                    readFilterMode === opt.id
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Read-Status Filter Segmented Control (when Connections filter is also visible) */}
        {showConnectionsOnlyFilter && onReadFilterModeChange && (
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-[11px] font-serif font-semibold">
            {([
              { id: 'move_to_end' as ReadFilterMode, label: 'Unread First' },
              { id: 'all' as ReadFilterMode, label: 'All' },
              { id: 'hide' as ReadFilterMode, label: hiddenReadCount > 0 ? `Hide Read (${hiddenReadCount})` : 'Hide Read' }
            ]).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onReadFilterModeChange(opt.id)}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  readFilterMode === opt.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-bold'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <AdminComponentTag name="StoryFeedSubHeaderPanel" />
    </div>
  );
}

export { StoryFeedSubHeaderPanel as storyFeedSubHeaderPanel, StoryFeedSubHeaderPanel as MbrStoryFeedSubHeaderPanel };
