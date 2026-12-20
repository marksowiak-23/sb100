/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { UserCheck, Search } from 'lucide-react';
import {
  ConnectedMemberItem,
  StoryMemberAccessEntry
} from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface PrivacyMemberSelectorPanelProps {
  membersWithAccess: ConnectedMemberItem[];
  activeMember: ConnectedMemberItem | null;
  memberAccessMap: Record<string, StoryMemberAccessEntry[]>;
  memberSearch: string;
  onMemberSearchChange: (val: string) => void;
  onSelectMember: (mbrId: string) => void;
}

export default function PrivacyMemberSelectorPanel({
  membersWithAccess,
  activeMember,
  memberAccessMap,
  memberSearch,
  onMemberSearchChange,
  onSelectMember
}: PrivacyMemberSelectorPanelProps) {
  return (
    <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
      <div className="relative px-4 py-3 bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-[#DDD6C9] dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-75" />
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shadow-2xs shrink-0">
            <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h2 className="text-xs font-serif font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
            Connected Members with Access ({membersWithAccess.length})
          </h2>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={memberSearch}
            onChange={(e) => onMemberSearchChange(e.target.value)}
            placeholder="Search member by name, group, city..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white/90 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 shadow-2xs"
          />
        </div>
      </div>

      <div className="p-4 space-y-3">

      {membersWithAccess.length === 0 ? (
        <div className="py-6 text-center space-y-1">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 font-serif">
            {memberSearch.trim()
              ? `No accessible members match "${memberSearch}"`
              : 'No Connected Members Have Story Access'}
          </p>
          <p className="text-[11px] text-slate-400">
            Members with no access are automatically excluded.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
          {membersWithAccess.map((m) => {
            const entries = memberAccessMap[m.mbrConnectionMbrId] || [];
            const isSelected = activeMember?.mbrConnectionMbrId === m.mbrConnectionMbrId;

            return (
              <button
                key={m.mbrConnectionMbrId}
                type="button"
                onClick={() => onSelectMember(m.mbrConnectionMbrId)}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/50 border-emerald-400 dark:border-emerald-600 ring-1 ring-emerald-400/30 shadow-2xs'
                    : 'bg-slate-50/60 dark:bg-slate-800/50 hover:bg-slate-100/80 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {m.avatarUrl ? (
                    <img
                      src={m.avatarUrl}
                      alt={m.fullName}
                      className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-serif font-bold text-xs flex items-center justify-center shrink-0">
                      {m.fullName.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-serif font-bold text-xs text-slate-900 dark:text-white truncate">
                      {m.fullName}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {m.groupNames.length > 0
                        ? m.groupNames.join(', ')
                        : m.location || 'Connected'}
                    </div>
                  </div>
                </div>

                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-slate-600 shrink-0">
                  {entries.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <AdminComponentTag name="PrivacyMemberSelectorPanel" />
      </div>
    </div>
  );
}
