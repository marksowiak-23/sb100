/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Users,
  UserCheck,
  Briefcase,
  Globe,
  Shield,
  Eye,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Check
} from 'lucide-react';
import {
  UnifiedGroup,
  ConnectedMemberItem,
  StoryGroupAccessEntry
} from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface PrivacyGroupSelectorPanelProps {
  accessibleGroups: UnifiedGroup[];
  activeGroup: UnifiedGroup | null;
  groupAccessMap: Record<string, StoryGroupAccessEntry[]>;
  membersByGroupMap: Record<string, ConnectedMemberItem[]>;
  onSelectGroup: (grpId: string) => void;
}

export function getPrivacyGroupIcon(name: string, sizeClass = 'w-4 h-4') {
  const n = name.toLowerCase();
  if (n.includes('family')) return <Users className={`${sizeClass} text-blue-600 dark:text-blue-400`} />;
  if (n.includes('friend')) return <UserCheck className={`${sizeClass} text-emerald-600 dark:text-emerald-400`} />;
  if (n.includes('work') || n.includes('colleague')) return <Briefcase className={`${sizeClass} text-violet-600 dark:text-violet-400`} />;
  if (n.includes('public')) return <Globe className={`${sizeClass} text-amber-600 dark:text-amber-400`} />;
  return <Shield className={`${sizeClass} text-indigo-600 dark:text-indigo-400`} />;
}

export default function PrivacyGroupSelectorPanel({
  accessibleGroups,
  activeGroup,
  groupAccessMap,
  membersByGroupMap,
  onSelectGroup
}: PrivacyGroupSelectorPanelProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (mobileDropdownRef.current && !mobileDropdownRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    }
    if (mobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mobileMenuOpen]);

  return (
    <div className="relative w-full max-w-full min-w-0">
      {/* 1A. Mobile Group Dropdown Menu (< sm) - Constrained strictly to mobile width */}
      <div
        ref={mobileDropdownRef}
        className="block sm:hidden w-full max-w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative z-20 overflow-hidden"
      >
        <div className="relative px-3 py-2 bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-[#DDD6C9] dark:border-slate-700 flex items-center gap-2">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-75" />
          <div className="w-6 h-6 rounded-lg bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shadow-2xs shrink-0">
            <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <span className="text-[11px] font-serif font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            Select Group ({accessibleGroups.length})
          </span>
        </div>

        <div className="p-3">

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          className="w-full max-w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="shrink-0">
              {activeGroup ? getPrivacyGroupIcon(activeGroup.grpName) : <Users className="w-4 h-4 text-indigo-600" />}
            </span>
            <span className="font-serif font-bold text-xs text-slate-900 dark:text-white truncate">
              {activeGroup ? activeGroup.grpName : 'Select Group'}
            </span>
            {activeGroup?.isCustom && (
              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-violet-100 text-violet-700 shrink-0">
                Custom
              </span>
            )}
          </div>
          {mobileMenuOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          )}
        </button>

        {mobileMenuOpen && (
          <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1 max-h-60 overflow-y-auto w-full max-w-full">
            {accessibleGroups.map((grp) => {
              const isSelected = activeGroup?.grpId === grp.grpId;
              return (
                <button
                  key={grp.grpId}
                  type="button"
                  onClick={() => {
                    onSelectGroup(grp.grpId);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full max-w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-serif transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-200/80 dark:border-indigo-800'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="shrink-0">{getPrivacyGroupIcon(grp.grpName)}</span>
                    <span className="truncate">{grp.grpName}</span>
                    {grp.isCustom && (
                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-violet-100 text-violet-700 shrink-0">
                        Custom
                      </span>
                    )}
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
        </div>
      </div>

      {/* 1B. Desktop Group Selector Card (>= sm) */}
      <div className="hidden sm:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="relative px-4 py-3 bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-[#DDD6C9] dark:border-slate-700 flex items-center justify-between gap-2.5">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-75" />
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center shadow-2xs shrink-0">
              <Users className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h2 className="text-xs font-serif font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Groups with Access ({accessibleGroups.length})
            </h2>
          </div>
        </div>

        <div className="p-4 space-y-3">
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
          {accessibleGroups.map((grp) => {
            const entries = groupAccessMap[grp.grpId] || [];
            const viewCount = entries.filter((e) => e.accessLevel === 'READ').length;
            const commentCount = entries.filter((e) => e.accessLevel === 'WRITE').length;
            const memberCount = (membersByGroupMap[grp.grpId] || []).length;
            const isSelected = activeGroup?.grpId === grp.grpId;

            return (
              <button
                key={grp.grpId}
                type="button"
                onClick={() => onSelectGroup(grp.grpId)}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-indigo-50/90 dark:bg-indigo-950/50 border-indigo-400 dark:border-indigo-600 ring-1 ring-indigo-400/30 shadow-2xs'
                    : 'bg-slate-50/60 dark:bg-slate-800/50 hover:bg-slate-100/80 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 shrink-0">
                      {getPrivacyGroupIcon(grp.grpName)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-serif font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                          {grp.grpName}
                        </span>
                        {grp.isCustom && (
                          <span className="px-1 py-0.2 rounded text-[8.5px] font-bold bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                            Custom
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                        {grp.grpName.toLowerCase() === 'public'
                          ? 'Public access'
                          : `${memberCount} member${memberCount === 1 ? '' : 's'}`}
                      </p>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-white dark:bg-slate-700 text-indigo-700 dark:text-indigo-200 border border-indigo-200/60 dark:border-slate-600 shrink-0">
                    {entries.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[10px]">
                  {commentCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100/80 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 font-semibold">
                      <MessageSquare className="w-2.5 h-2.5" />
                      {commentCount} Comment
                    </span>
                  )}
                  {viewCount > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-100/80 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 font-semibold">
                      <Eye className="w-2.5 h-2.5" />
                      {viewCount} View
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <AdminComponentTag name="PrivacyGroupSelectorPanel" />
        </div>
      </div>

      <div className="block sm:hidden">
        <AdminComponentTag name="PrivacyGroupSelectorPanel" />
      </div>
    </div>
  );
}
