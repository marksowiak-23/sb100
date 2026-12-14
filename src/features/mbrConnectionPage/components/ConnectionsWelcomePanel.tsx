/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ArrowLeft, Users, Search, Mail, ListTree } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

interface ConnectionsWelcomePanelProps {
  onOpenMakeConnections?: () => void;
  onOpenGroups?: () => void;
  onOpenInviteEmail?: () => void;
}

export default function ConnectionsWelcomePanel({
  onOpenMakeConnections,
  onOpenGroups,
  onOpenInviteEmail
}: ConnectionsWelcomePanelProps) {
  const handleOpenMobileMenu = () => {
    window.dispatchEvent(new CustomEvent('open-connections-mobile-menu'));
  };

  return (
    <div className="relative bg-[#FDFCFB] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-indigo-500 to-amber-500" />

      <div className="flex flex-col items-center text-center max-w-xl mx-auto space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-xs">
          <Users className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Grow &amp; Manage Your BackStory Circle
          </h2>
          <p className="font-serif text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Use the <strong className="font-semibold text-slate-800 dark:text-white">Connections</strong> menu to view your existing connections, search for people to connect with, or invite friends and family via email.
          </p>
        </div>

        <div className="hidden lg:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold">
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Choose an option from the Connections menu on the left</span>
        </div>

        <button
          type="button"
          onClick={handleOpenMobileMenu}
          className="inline-flex lg:hidden items-center gap-2 px-4 py-2 rounded-full bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
        >
          <ListTree className="w-4 h-4 shrink-0" />
          <span>Open the Connections menu above to get started</span>
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full pt-2 text-left">
          <button
            type="button"
            onClick={onOpenGroups}
            className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
              <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>View Existing Connections</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Review your current connections and organize them into Family, Friends, Work, or custom groups.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenMakeConnections}
            className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
              <Search className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Search Connections</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Use Make Connections to search BackStory members by name or location and send requests.
            </p>
          </button>

          <button
            type="button"
            onClick={onOpenInviteEmail}
            className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5 text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-white">
              <Mail className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Invite via Email</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Send personal email invitations to bring family and friends into your BackStory circle.
            </p>
          </button>
        </div>
      </div>

      <AdminComponentTag name="ConnectionsWelcomePanel.tsx" />
    </div>
  );
}
