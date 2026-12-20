/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  RefreshCw,
  Printer,
  BookOpen,
  Users,
  UserCheck,
  ShieldAlert,
  AlertCircle
} from 'lucide-react';
import { AccessTabMode } from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { CoachTourTriggerButton } from '@/src/features/coachMarks';

interface PrivacyHeaderProps {
  loading: boolean;
  error: string | null;
  activeTab: AccessTabMode;
  onTabChange?: (tab: AccessTabMode) => void;
  totalAccessibleStories: number;
  totalActiveGroups: number;
  totalActiveMembers: number;
  onRefresh: () => void;
  onPrintPdf: () => void;
}

export default function PrivacyHeader({
  loading,
  error,
  activeTab,
  onRefresh,
  onPrintPdf
}: PrivacyHeaderProps) {
  const headerMeta =
    activeTab === 'by-member'
      ? {
          title: 'Access by Member',
          subtitle: 'See which stories each connected member can view or comment on.',
          Icon: UserCheck,
          iconBg: 'from-emerald-600 to-teal-600 shadow-emerald-600/20',
        }
      : activeTab === 'by-story'
      ? {
          title: 'Access by Story',
          subtitle: 'Review and edit group or individual member permissions for each story.',
          Icon: BookOpen,
          iconBg: 'from-amber-600 to-orange-500 shadow-amber-600/20',
        }
      : {
          title: 'Access by Group',
          subtitle: 'See which stories each connection group has View or View & comment access to.',
          Icon: Users,
          iconBg: 'from-blue-600 to-indigo-600 shadow-blue-600/20',
        };

  const HeaderIcon = headerMeta.Icon;

  return (
    <div className="relative mb-3 sm:mb-6 lg:mb-8 pb-3 sm:pb-4 lg:pb-6 border-b border-slate-200 dark:border-slate-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <div
            className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr ${headerMeta.iconBg} flex items-center justify-center shadow-md text-white shrink-0 mt-0.5 sm:mt-0`}
          >
            <HeaderIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-xl sm:text-2xl font-bold font-serif text-slate-900 dark:text-white tracking-tight truncate">
                {headerMeta.title}
              </h1>
              {/* Mobile Privacy Tour button flushed right of the title */}
              <div className="sm:hidden shrink-0">
                <CoachTourTriggerButton tourId="privacy_tour" label="Privacy Tour" />
              </div>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-tight sm:leading-normal">
              {headerMeta.subtitle}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-1 leading-snug">
              Look for the{' '}
              <span
                className="inline-flex items-center justify-center align-middle px-1.5 py-0.5 mx-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/70 text-indigo-600 dark:text-indigo-300 shadow-2xs"
                title="Edit story privacy"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
              </span>{' '}
              icon to edit story access.
            </p>
          </div>
        </div>

        {/* Action Buttons (Right-justified Refresh & Print on mobile; full row on desktop) */}
        <div className="flex items-center justify-end gap-1.5 shrink-0 self-end sm:self-auto w-full sm:w-auto">
          <div className="hidden sm:inline-flex">
            <CoachTourTriggerButton tourId="privacy_tour" label="Privacy Tour" />
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs"
            title="Refresh story access data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={onPrintPdf}
            disabled={loading}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs"
            title="Download Story Access PDF Report"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PDF</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-center gap-2 text-xs font-medium">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <AdminComponentTag name="PrivacyHeader" />
    </div>
  );
}
