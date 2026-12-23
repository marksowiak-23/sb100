/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Bell,
  UserPlus,
  BookOpenCheck,
  Heart,
  MessageCircle,
  LifeBuoy,
  Sparkles,
  Mail,
  CheckCircle2,
  Save,
  Loader2,
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

interface NotificationsPreferencesPanelProps {
  notificationsInd: boolean;
  onToggleNotificationsInd: (enabled: boolean) => void;
  connReqNotifyInd: boolean;
  onToggleConnReqNotify: (enabled: boolean) => void;
  storyPubNotifyInd: boolean;
  onToggleStoryPubNotify: (enabled: boolean) => void;
  storyLikeNotifyInd: boolean;
  onToggleStoryLikeNotify: (enabled: boolean) => void;
  storyCommentNotifyInd: boolean;
  onToggleStoryCommentNotify: (enabled: boolean) => void;
  supportReplyNotifyInd: boolean;
  onToggleSupportReplyNotify: (enabled: boolean) => void;
  accountActivityNotifyInd: boolean;
  onToggleAccountActivityNotify: (enabled: boolean) => void;
  storySparkEmailInd: boolean;
  onToggleStorySparkEmail: (enabled: boolean) => void;
  isDirty?: boolean;
  saving?: boolean;
  onSave?: () => void;
  onCancel?: () => void;
}

interface ToggleRowConfig {
  key: string;
  title: string;
  description: string;
  checked: boolean;
  onToggle: (enabled: boolean) => void;
  icon: React.ComponentType<{ className?: string }>;
  activeBg: string;
  activeSwitch: string;
  activeRing: string;
}

export default function NotificationsPreferencesPanel({
  notificationsInd,
  onToggleNotificationsInd,
  connReqNotifyInd,
  onToggleConnReqNotify,
  storyPubNotifyInd,
  onToggleStoryPubNotify,
  storyLikeNotifyInd,
  onToggleStoryLikeNotify,
  storyCommentNotifyInd,
  onToggleStoryCommentNotify,
  supportReplyNotifyInd,
  onToggleSupportReplyNotify,
  accountActivityNotifyInd,
  onToggleAccountActivityNotify,
  storySparkEmailInd,
  onToggleStorySparkEmail,
  isDirty = false,
  saving = false,
  onSave,
  onCancel,
}: NotificationsPreferencesPanelProps) {
  const categoryToggles: ToggleRowConfig[] = [
    {
      key: 'connReq',
      title: 'Connection Requests & Acceptances',
      description:
        'Receive a notification when another member invites you to connect or accepts your request.',
      checked: connReqNotifyInd,
      onToggle: onToggleConnReqNotify,
      icon: UserPlus,
      activeBg: 'bg-blue-600 text-white shadow-xs',
      activeSwitch: 'bg-blue-600',
      activeRing: 'focus:ring-blue-500/40',
    },
    {
      key: 'storyPub',
      title: 'Story Published Notifications',
      description:
        'Receive a notification when a connected member publishes a new story shared with you.',
      checked: storyPubNotifyInd,
      onToggle: onToggleStoryPubNotify,
      icon: BookOpenCheck,
      activeBg: 'bg-indigo-600 text-white shadow-xs',
      activeSwitch: 'bg-indigo-600',
      activeRing: 'focus:ring-indigo-500/40',
    },
    {
      key: 'storyLike',
      title: 'Story Likes',
      description:
        'Receive a notification when another member likes one of your published stories.',
      checked: storyLikeNotifyInd,
      onToggle: onToggleStoryLikeNotify,
      icon: Heart,
      activeBg: 'bg-rose-500 text-white shadow-xs',
      activeSwitch: 'bg-rose-500',
      activeRing: 'focus:ring-rose-500/40',
    },
    {
      key: 'storyComment',
      title: 'Story Comments & Replies',
      description:
        'Receive a notification when someone comments on your story or replies to your comment.',
      checked: storyCommentNotifyInd,
      onToggle: onToggleStoryCommentNotify,
      icon: MessageCircle,
      activeBg: 'bg-purple-600 text-white shadow-xs',
      activeSwitch: 'bg-purple-600',
      activeRing: 'focus:ring-purple-500/40',
    },
    {
      key: 'supportReply',
      title: 'Support Ticket Updates',
      description:
        'Receive a notification when BackStory Support replies to or resolves your support tickets.',
      checked: supportReplyNotifyInd,
      onToggle: onToggleSupportReplyNotify,
      icon: LifeBuoy,
      activeBg: 'bg-teal-600 text-white shadow-xs',
      activeSwitch: 'bg-teal-600',
      activeRing: 'focus:ring-teal-500/40',
    },
    {
      key: 'accountActivity',
      title: 'Credits & Story Book Orders',
      description:
        'Receive notifications for credit grants, promotional offers, and printed Story Book order updates.',
      checked: accountActivityNotifyInd,
      onToggle: onToggleAccountActivityNotify,
      icon: Sparkles,
      activeBg: 'bg-amber-500 text-white shadow-xs',
      activeSwitch: 'bg-amber-500',
      activeRing: 'focus:ring-amber-500/40',
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 relative">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xs overflow-hidden">
        {/* Shaded Panel Header */}
        <div className="relative px-5 py-4 sm:px-6 sm:py-5 bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-[#DDD6C9] dark:border-slate-700 flex items-center gap-3">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-80" />
          <div className="w-9 h-9 rounded-xl bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-2xs shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-serif font-bold text-slate-900 dark:text-white leading-tight">
              Notification Preferences
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 font-serif leading-snug mt-0.5">
              Choose which member activity notifications appear in your Notifications menu.
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">

        {/* Master Switch */}
        <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                notificationsInd
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Bell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-serif font-bold text-slate-900 dark:text-white">
                  Enable In-App Notifications
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    notificationsInd
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                      : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                  }`}
                >
                  {notificationsInd ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Master switch for all activity notifications in your top navigation bell menu. Direct messages remain on the Messaging icon.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={notificationsInd}
            aria-label="Toggle All In-App Notifications"
            disabled={saving}
            onClick={() => onToggleNotificationsInd(!notificationsInd)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-60 ${
              notificationsInd ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                notificationsInd ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Category Toggles */}
        <div
          className={`space-y-3 transition-opacity ${
            notificationsInd ? 'opacity-100' : 'opacity-50 pointer-events-none'
          }`}
        >
          {categoryToggles.map((item) => {
            const Icon = item.icon;
            const isActive = notificationsInd && item.checked;
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isActive
                        ? item.activeBg
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-serif font-bold text-slate-900 dark:text-white">
                        {item.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          isActive
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {isActive ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  aria-label={`Toggle ${item.title}`}
                  disabled={saving || !notificationsInd}
                  onClick={() => item.onToggle(!item.checked)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 ${item.activeRing} disabled:opacity-60 ${
                    item.checked ? item.activeSwitch : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                      item.checked ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        <div className="pt-2 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>In-app activity notifications default to On for BackStory members.</span>
        </div>

        {/* Email Prompts & Digests Section (Independent of In-App Bell Switch) */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-sm font-serif font-bold text-slate-900 dark:text-white">
              Email Prompts &amp; Inspiration
            </h3>
          </div>

          <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                  storySparkEmailInd
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-serif font-bold text-slate-900 dark:text-white">
                    Weekly Story Spark Emails
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      storySparkEmailInd
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {storySparkEmailInd ? 'OPTED IN' : 'OFF'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Receive a weekly email with 3 curated Story Spark ideas to inspire your next chapter. Sent once a week at 7:00 AM CT (opt-in; unsubscribe anytime).
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={storySparkEmailInd}
              aria-label="Toggle Weekly Story Spark Emails"
              disabled={saving}
              onClick={() => onToggleStorySparkEmail(!storySparkEmailInd)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-amber-500/40 disabled:opacity-60 ${
                storySparkEmailInd ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                  storySparkEmailInd ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving || !isDirty}
            className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold font-sans transition-all ${
              isDirty && !saving
                ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30 active:scale-98 cursor-pointer'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none opacity-65'
            }`}
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save Preferences</span>
              </>
            )}
          </button>
        </div>
        </div>
      </div>

      <div className="flex justify-center">
        <AdminComponentTag name="NotificationsPreferencesPanel" />
      </div>
    </div>
  );
}
