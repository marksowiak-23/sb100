/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Search,
  Eye,
  MessageSquare,
  MapPin,
  Users,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import {
  ConnectedMemberItem,
  StoryMemberAccessEntry
} from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface PrivacyMemberStoriesPanelProps {
  activeMember: ConnectedMemberItem;
  memberStories: StoryMemberAccessEntry[];
  storySearch: string;
  onStorySearchChange: (val: string) => void;
  onEditStoryPrivacy: (storyId: string, storyTitle: string) => void;
}

export default function PrivacyMemberStoriesPanel({
  activeMember,
  memberStories,
  storySearch,
  onStorySearchChange,
  onEditStoryPrivacy
}: PrivacyMemberStoriesPanelProps) {
  return (
    <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3.5">
      {/* Compact Member Header + Story Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          {activeMember.avatarUrl ? (
            <img
              src={activeMember.avatarUrl}
              alt={activeMember.fullName}
              className="w-9 h-9 rounded-full object-cover border border-emerald-200 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-serif font-bold text-xs flex items-center justify-center shrink-0">
              {activeMember.fullName.charAt(0)}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold font-serif text-slate-900 dark:text-white">
                {activeMember.fullName}
              </h3>
              <span className="text-xs text-slate-400">
                • {memberStories.length} accessible {memberStories.length === 1 ? 'story' : 'stories'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              {activeMember.location && (
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  {activeMember.location}
                </span>
              )}
              {activeMember.groupNames.length > 0 && (
                <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-medium">
                  <Users className="w-3 h-3" />
                  {activeMember.groupNames.join(', ')}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="relative w-full sm:w-56 shrink-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={storySearch}
            onChange={(e) => onStorySearchChange(e.target.value)}
            placeholder="Filter member's stories..."
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
      </div>

      {/* Compact Multi-Column Story Grid */}
      {memberStories.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 font-serif">
          No published stories match "{storySearch}" for {activeMember.fullName}.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {memberStories.map((entry) => {
            const isWrite = entry.accessLevel === 'WRITE';

            return (
              <div
                key={`${activeMember.mbrConnectionMbrId}_${entry.story.mbrStoryId}`}
                className="flex flex-col justify-between p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 hover:border-emerald-300 dark:hover:border-emerald-700 hover:shadow-2xs transition-all gap-2"
              >
                {/* Top Row: Topic + Access Badge + Edit */}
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

                {/* Title */}
                <h4
                  className="font-serif font-bold text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-1"
                  title={entry.story.mbrStoryTitle || 'Untitled Story'}
                >
                  {entry.story.mbrStoryTitle || 'Untitled Story'}
                </h4>

                {/* Compact Source Pills */}
                <div className="flex flex-wrap items-center gap-1 text-[10px]">
                  {entry.directAccess && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border border-violet-200/60 font-medium">
                      <Sparkles className="w-2.5 h-2.5" />
                      Direct
                    </span>
                  )}
                  {entry.grantedViaGroups.map((g) => (
                    <span
                      key={g.grpId}
                      className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/60 font-medium"
                    >
                      <Users className="w-2.5 h-2.5" />
                      Via {g.grpName}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AdminComponentTag name="PrivacyMemberStoriesPanel" />
    </div>
  );
}
