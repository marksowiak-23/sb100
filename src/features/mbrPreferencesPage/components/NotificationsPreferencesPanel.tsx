/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Bell, UserPlus, BookOpenCheck, CheckCircle2 } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

interface NotificationsPreferencesPanelProps {
  connReqNotifyInd: boolean;
  onToggleConnReqNotify: (enabled: boolean) => void;
  storyPubNotifyInd: boolean;
  onToggleStoryPubNotify: (enabled: boolean) => void;
  saving?: boolean;
}

export default function NotificationsPreferencesPanel({
  connReqNotifyInd,
  onToggleConnReqNotify,
  storyPubNotifyInd,
  onToggleStoryPubNotify,
  saving = false,
}: NotificationsPreferencesPanelProps) {
  return (
    <div className="space-y-4 sm:space-y-6 relative">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/70 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-serif font-bold text-slate-900 dark:text-white">
                Notification Preferences
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose which member activity notifications you would like to receive. Changes save automatically.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {/* 1. Connection Request Notifications */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  connReqNotifyInd
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}
              >
                <UserPlus className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-serif font-bold text-slate-900 dark:text-white">
                    Connection Request Notifications
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      connReqNotifyInd
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {connReqNotifyInd ? 'ON' : 'OFF'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Receive a notification when another member invites you to connect on BackStory.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={connReqNotifyInd}
              aria-label="Toggle Connection Request Notifications"
              disabled={saving}
              onClick={() => onToggleConnReqNotify(!connReqNotifyInd)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-60 ${
                connReqNotifyInd ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                  connReqNotifyInd ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 2. Story Published Notifications */}
          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  storyPubNotifyInd
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}
              >
                <BookOpenCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-serif font-bold text-slate-900 dark:text-white">
                    Story Published Notifications
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      storyPubNotifyInd
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {storyPubNotifyInd ? 'ON' : 'OFF'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Receive a notification when a connected member publishes a new story shared with you.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={storyPubNotifyInd}
              aria-label="Toggle Story Published Notifications"
              disabled={saving}
              onClick={() => onToggleStoryPubNotify(!storyPubNotifyInd)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-500/40 disabled:opacity-60 ${
                storyPubNotifyInd ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                  storyPubNotifyInd ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="pt-2 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>Both notification settings default to On for all BackStory members.</span>
        </div>
      </div>

      <div className="flex justify-center">
        <AdminComponentTag name="NotificationsPreferencesPanel" />
      </div>
    </div>
  );
}
