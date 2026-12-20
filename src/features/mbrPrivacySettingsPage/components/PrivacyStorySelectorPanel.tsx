/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BookOpen,
  Search,
  Users,
  UserCheck
} from 'lucide-react';
import { EnrichedStoryItem } from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface PrivacyStorySelectorPanelProps {
  filteredStories: EnrichedStoryItem[];
  activeStoryItem: EnrichedStoryItem | null;
  storySearch: string;
  onStorySearchChange: (val: string) => void;
  showUnsharedStories: boolean;
  onShowUnsharedStoriesChange: (checked: boolean) => void;
  onSelectStory: (storyId: string) => void;
}

export default function PrivacyStorySelectorPanel({
  filteredStories,
  activeStoryItem,
  storySearch,
  onStorySearchChange,
  showUnsharedStories,
  onShowUnsharedStoriesChange,
  onSelectStory
}: PrivacyStorySelectorPanelProps) {
  return (
    <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
      <div className="relative px-4 py-3 bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-[#DDD6C9] dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-75" />
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shadow-2xs shrink-0">
              <BookOpen className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            </div>
            <h2 className="text-xs font-serif font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Select Story ({filteredStories.length})
            </h2>
          </div>

          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none bg-white/75 dark:bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-200/70 dark:border-slate-700">
            <input
              type="checkbox"
              checked={showUnsharedStories}
              onChange={(e) => onShowUnsharedStoriesChange(e.target.checked)}
              className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
            />
            <span>Include unshared stories</span>
          </label>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={storySearch}
            onChange={(e) => onStorySearchChange(e.target.value)}
            placeholder="Search stories by title or topic..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white/90 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 shadow-2xs"
          />
        </div>
      </div>

      <div className="p-4 space-y-3">

      {filteredStories.length === 0 ? (
        <div className="py-6 text-center space-y-1.5">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-serif">
            No Shared Stories Found
          </p>
          <button
            type="button"
            onClick={() => onShowUnsharedStoriesChange(true)}
            className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
          >
            Show all stories to configure access
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
          {filteredStories.map((item) => {
            const grpCount = item.groupsWithAccess.length;
            const mbrCount = item.membersWithAccess.length;
            const isSelected = activeStoryItem?.story.mbrStoryId === item.story.mbrStoryId;

            return (
              <button
                key={item.story.mbrStoryId}
                type="button"
                onClick={() => onSelectStory(item.story.mbrStoryId)}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? 'bg-amber-50/90 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600 ring-1 ring-amber-400/30 shadow-2xs'
                    : 'bg-slate-50/60 dark:bg-slate-800/50 hover:bg-slate-100/80 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="px-1.5 py-0.2 rounded text-[9.5px] font-semibold bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300 truncate">
                      {item.topicLabel}
                    </span>
                  </div>
                  <div
                    className="font-serif font-bold text-xs text-slate-900 dark:text-white line-clamp-1"
                    title={item.story.mbrStoryTitle || 'Untitled Story'}
                  >
                    {item.story.mbrStoryTitle || 'Untitled Story'}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
                    <Users className="w-3 h-3" />
                    {grpCount} {grpCount === 1 ? 'Grp' : 'Grps'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                    <UserCheck className="w-3 h-3" />
                    {mbrCount} {mbrCount === 1 ? 'Mbr' : 'Mbrs'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <AdminComponentTag name="PrivacyStorySelectorPanel" />
      </div>
    </div>
  );
}
