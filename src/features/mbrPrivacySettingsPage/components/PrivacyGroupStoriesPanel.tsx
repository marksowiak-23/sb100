/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Search,
  Eye,
  MessageSquare,
  ShieldAlert,
  Calendar
} from 'lucide-react';
import {
  UnifiedGroup,
  StoryGroupAccessEntry
} from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { getPrivacyGroupIcon } from './PrivacyGroupSelectorPanel';

export interface PrivacyGroupStoriesPanelProps {
  activeGroup: UnifiedGroup;
  visibleStoryEntries: StoryGroupAccessEntry[];
  storySearch: string;
  onStorySearchChange: (val: string) => void;
  onEditStoryPrivacy: (storyId: string, storyTitle: string) => void;
}

export default function PrivacyGroupStoriesPanel({
  activeGroup,
  visibleStoryEntries,
  storySearch,
  onStorySearchChange,
  onEditStoryPrivacy
}: PrivacyGroupStoriesPanelProps) {
  return (
    <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3.5">
      {/* Compact Group Sub-Header + Story Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          {getPrivacyGroupIcon(activeGroup.grpName)}
          <h2 className="text-sm sm:text-base font-bold font-serif text-slate-900 dark:text-white">
            {activeGroup.grpName}
          </h2>
          <span className="text-xs text-slate-400">
            • {visibleStoryEntries.length} visible {visibleStoryEntries.length === 1 ? 'story' : 'stories'}
          </span>
        </div>

        <div className="relative w-full md:w-56 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={storySearch}
            onChange={(e) => onStorySearchChange(e.target.value)}
            placeholder="Search visible stories..."
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {/* Compact Multi-Column Story Grid */}
      {visibleStoryEntries.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 font-serif">
          No published stories match "{storySearch}" in {activeGroup.grpName}.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {visibleStoryEntries.map((entry) => {
            const isWrite = entry.accessLevel === 'WRITE';
            const dateStr = entry.story.mbrStoryPublishedDate || entry.story.mbrStoryUpdatedAt;

            return (
              <div
                key={`${activeGroup.grpId}_${entry.story.mbrStoryId}`}
                className="group flex flex-col justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-2xs transition-all gap-2"
              >
                {/* Top Row: Topic + Access Badge + Edit Button */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300 truncate">
                      {entry.topicLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                        isWrite
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-200/80'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200/80'
                      }`}
                    >
                      {isWrite ? (
                        <>
                          <MessageSquare className="w-2.5 h-2.5" />
                          <span>View &amp; comment</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-2.5 h-2.5" />
                          <span>View</span>
                        </>
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        onEditStoryPrivacy(
                          entry.story.mbrStoryId,
                          entry.story.mbrStoryTitle || 'Untitled Story'
                        )
                      }
                      className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                      title="Edit story privacy"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Story Title & Date */}
                <div>
                  <h4
                    className="font-serif font-bold text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-1"
                    title={entry.story.mbrStoryTitle || 'Untitled Story'}
                  >
                    {entry.story.mbrStoryTitle || 'Untitled Story'}
                  </h4>
                  {dateStr && (
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-0.5">
                      <Calendar className="w-2.5 h-2.5" />
                      <span>
                        {new Date(dateStr).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdminComponentTag name="PrivacyGroupStoriesPanel" />
    </div>
  );
}
