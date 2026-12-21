/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Bell,
  Users,
  UserPlus,
  BookOpen,
  Heart,
  MessageCircle,
  LifeBuoy,
  Sparkles,
  Package,
  Check,
  CheckCheck,
  MoreHorizontal,
  Settings,
  Trash2,
  Loader2,
  X,
} from 'lucide-react';
import {
  mbrNotificationApi,
  MbrNotificationFeedItem,
  taskApi,
  resolveMediaUrl,
} from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface NotificationsDropdownProps {
  isOpen: boolean;
  isSandbox?: boolean;
  onClose: () => void;
  onNavigateTab: (tab: string) => void;
  onUnreadCountChange?: (count: number) => void;
  variant?: 'popover' | 'mobile';
}

const SANDBOX_NOTIF_KEY = 'sb_sandbox_notifications_v1';

function getInitialSandboxNotifications(): MbrNotificationFeedItem[] {
  const now = Date.now();
  return [
    {
      mbrNotifId: 'sb-notif-1',
      mbrId: 'sandbox-mbr',
      actorMbrId: 'sandbox-actor-1',
      mbrNotifTypeCd: 'CONN_REQUEST',
      mbrNotifTitle: 'Eleanor Vance',
      mbrNotifBody: 'sent you a connection request.',
      mbrNotifEntityType: 'CONNECTION',
      mbrNotifEntityId: 'sb-conn-req-1',
      mbrNotifTargetTab: 'mbrConnections',
      mbrNotifMetaJson: JSON.stringify({ connectionId: 'sb-conn-req-1', subTab: 'requests' }),
      mbrNotifReadInd: false,
      mbrNotifDismissedInd: false,
      mbrNotifCreatedAt: new Date(now - 12 * 60 * 1000).toISOString(),
      mbrNotifUpdatedAt: new Date(now - 12 * 60 * 1000).toISOString(),
      actorName: 'Eleanor Vance',
      actorProfilePic: null,
      connectionStatusCd: 'Pending',
    },
    {
      mbrNotifId: 'sb-notif-2',
      mbrId: 'sandbox-mbr',
      actorMbrId: 'sandbox-actor-2',
      mbrNotifTypeCd: 'STORY_PUBLISHED',
      mbrNotifTitle: 'James Sterling',
      mbrNotifBody: 'published a new story: "Friday Night Fish Fry".',
      mbrNotifEntityType: 'STORY',
      mbrNotifEntityId: 'sb-story-1',
      mbrNotifTargetTab: 'mbrStoryFeedPage',
      mbrNotifMetaJson: JSON.stringify({ storyTitle: 'Friday Night Fish Fry' }),
      mbrNotifReadInd: false,
      mbrNotifDismissedInd: false,
      mbrNotifCreatedAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      mbrNotifUpdatedAt: new Date(now - 2 * 60 * 60 * 1000).toISOString(),
      actorName: 'James Sterling',
      actorProfilePic: null,
    },
    {
      mbrNotifId: 'sb-notif-3',
      mbrId: 'sandbox-mbr',
      actorMbrId: 'sandbox-actor-3',
      mbrNotifTypeCd: 'STORY_LIKE',
      mbrNotifTitle: 'Sarah Miller and 2 others',
      mbrNotifBody: 'liked your story "Summer at the Lake".',
      mbrNotifEntityType: 'STORY',
      mbrNotifEntityId: 'sb-story-2',
      mbrNotifTargetTab: 'mbrStoryFeedPage',
      mbrNotifMetaJson: JSON.stringify({ storyTitle: 'Summer at the Lake', actorCount: 3 }),
      mbrNotifReadInd: true,
      mbrNotifDismissedInd: false,
      mbrNotifCreatedAt: new Date(now - 26 * 60 * 60 * 1000).toISOString(),
      mbrNotifUpdatedAt: new Date(now - 26 * 60 * 60 * 1000).toISOString(),
      actorName: 'Sarah Miller',
      actorProfilePic: null,
    },
  ];
}

export function loadSandboxNotifications(): MbrNotificationFeedItem[] {
  try {
    const raw = sessionStorage.getItem(SANDBOX_NOTIF_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  const initial = getInitialSandboxNotifications();
  try {
    sessionStorage.setItem(SANDBOX_NOTIF_KEY, JSON.stringify(initial));
  } catch {}
  return initial;
}

function saveSandboxNotifications(items: MbrNotificationFeedItem[]) {
  try {
    sessionStorage.setItem(SANDBOX_NOTIF_KEY, JSON.stringify(items));
  } catch {}
}

function formatRelativeTime(isoStr?: string | null): string {
  if (!isoStr) return '';
  const ts = new Date(isoStr).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  const diffWk = Math.floor(diffDay / 7);
  return `${diffWk}w`;
}

function getInitials(name?: string | null): string {
  if (!name) return 'BS';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'BS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getCategoryBadge(typeCd: string) {
  switch ((typeCd || '').toUpperCase()) {
    case 'CONN_REQUEST':
      return { Icon: UserPlus, bg: 'bg-blue-600' };
    case 'CONN_ACCEPTED':
      return { Icon: Users, bg: 'bg-emerald-600' };
    case 'STORY_PUBLISHED':
      return { Icon: BookOpen, bg: 'bg-amber-500' };
    case 'STORY_LIKE':
      return { Icon: Heart, bg: 'bg-rose-500' };
    case 'STORY_COMMENT':
    case 'STORY_COMMENT_REPLY':
      return { Icon: MessageCircle, bg: 'bg-indigo-500' };
    case 'SUPPORT_REPLY':
      return { Icon: LifeBuoy, bg: 'bg-teal-600' };
    case 'CREDITS_GRANTED':
      return { Icon: Sparkles, bg: 'bg-amber-500' };
    case 'BOOK_ORDER_UPDATE':
      return { Icon: Package, bg: 'bg-emerald-600' };
    default:
      return { Icon: Bell, bg: 'bg-blue-500' };
  }
}

export default function NotificationsDropdown({
  isOpen,
  isSandbox = false,
  onClose,
  onNavigateTab,
  onUnreadCountChange,
  variant = 'popover',
}: NotificationsDropdownProps) {
  const [filter, setFilter] = useState<'all' | 'unread'>('unread');
  const [items, setItems] = useState<MbrNotificationFeedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [openRowMenuId, setOpenRowMenuId] = useState<string | null>(null);
  const [busyRowIds, setBusyRowIds] = useState<Record<string, boolean>>({});
  const [connFeedback, setConnFeedback] = useState<Record<string, string>>({});

  const PAGE_SIZE = 20;

  const syncUnreadCount = useCallback(
    (list: MbrNotificationFeedItem[], currentFilter: 'all' | 'unread') => {
      if (!onUnreadCountChange) return;
      if (currentFilter === 'all') {
        const unread = list.filter((n) => !n.mbrNotifReadInd && !n.mbrNotifDismissedInd).length;
        onUnreadCountChange(unread);
      } else if (currentFilter === 'unread' && list.length < PAGE_SIZE) {
        const unread = list.filter((n) => !n.mbrNotifReadInd && !n.mbrNotifDismissedInd).length;
        onUnreadCountChange(unread);
      }
    },
    [onUnreadCountChange]
  );

  const fetchNotifications = useCallback(
    async (nextFilter: 'all' | 'unread', append = false) => {
      const skip = append ? items.length : 0;
      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        if (isSandbox) {
          const all = loadSandboxNotifications().filter((n) => !n.mbrNotifDismissedInd);
          const filtered = nextFilter === 'unread' ? all.filter((n) => !n.mbrNotifReadInd) : all;
          setItems(filtered);
          setHasMore(false);
          onUnreadCountChange?.(all.filter((n) => !n.mbrNotifReadInd).length);
          return;
        }

        const fetched = await mbrNotificationApi.getMyNotifications(nextFilter, skip, PAGE_SIZE);
        setHasMore(fetched.length === PAGE_SIZE);
        setItems((prev) => {
          const nextList = append ? [...prev, ...fetched] : fetched;
          syncUnreadCount(nextList, nextFilter);
          return nextList;
        });
      } catch (err) {
        console.warn('Could not fetch notifications:', err);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [isSandbox, items.length, onUnreadCountChange, syncUnreadCount]
  );

  useEffect(() => {
    if (!isOpen) {
      setShowHeaderMenu(false);
      setOpenRowMenuId(null);
      setFilter('unread');
      return;
    }
    void fetchNotifications(filter, false);
  }, [isOpen, filter]);

  const handleMarkRead = async (item: MbrNotificationFeedItem, nextRead: boolean) => {
    setOpenRowMenuId(null);
    if (isSandbox) {
      const all = loadSandboxNotifications().map((n) =>
        n.mbrNotifId === item.mbrNotifId ? { ...n, mbrNotifReadInd: nextRead } : n
      );
      saveSandboxNotifications(all);
      const visible = all.filter((n) => !n.mbrNotifDismissedInd);
      setItems(filter === 'unread' ? visible.filter((n) => !n.mbrNotifReadInd) : visible);
      onUnreadCountChange?.(visible.filter((n) => !n.mbrNotifReadInd).length);
      return;
    }

    // Optimistic update
    setItems((prev) => {
      const updated = prev.map((n) =>
        n.mbrNotifId === item.mbrNotifId ? { ...n, mbrNotifReadInd: nextRead } : n
      );
      return filter === 'unread' && nextRead
        ? updated.filter((n) => n.mbrNotifId !== item.mbrNotifId)
        : updated;
    });
    try {
      if (nextRead) await mbrNotificationApi.markRead(item.mbrNotifId);
      else await mbrNotificationApi.markUnread(item.mbrNotifId);
      const summary = await mbrNotificationApi.getSummary().catch(() => null);
      if (summary) onUnreadCountChange?.(summary.unreadCount);
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch (err) {
      console.warn('Failed to toggle notification read state:', err);
    }
  };

  const handleMarkAllRead = async () => {
    setShowHeaderMenu(false);
    if (isSandbox) {
      const all = loadSandboxNotifications().map((n) => ({ ...n, mbrNotifReadInd: true }));
      saveSandboxNotifications(all);
      setItems(filter === 'unread' ? [] : all.filter((n) => !n.mbrNotifDismissedInd));
      onUnreadCountChange?.(0);
      return;
    }

    setItems((prev) =>
      filter === 'unread' ? [] : prev.map((n) => ({ ...n, mbrNotifReadInd: true }))
    );
    onUnreadCountChange?.(0);
    try {
      await mbrNotificationApi.markAllRead();
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch (err) {
      console.warn('Failed to mark all notifications read:', err);
    }
  };

  const handleDismiss = async (item: MbrNotificationFeedItem) => {
    setOpenRowMenuId(null);
    if (isSandbox) {
      const all = loadSandboxNotifications().map((n) =>
        n.mbrNotifId === item.mbrNotifId
          ? { ...n, mbrNotifDismissedInd: true, mbrNotifReadInd: true }
          : n
      );
      saveSandboxNotifications(all);
      const visible = all.filter((n) => !n.mbrNotifDismissedInd);
      setItems(filter === 'unread' ? visible.filter((n) => !n.mbrNotifReadInd) : visible);
      onUnreadCountChange?.(visible.filter((n) => !n.mbrNotifReadInd).length);
      return;
    }

    setItems((prev) => prev.filter((n) => n.mbrNotifId !== item.mbrNotifId));
    try {
      await mbrNotificationApi.dismiss(item.mbrNotifId);
      const summary = await mbrNotificationApi.getSummary().catch(() => null);
      if (summary) onUnreadCountChange?.(summary.unreadCount);
      window.dispatchEvent(new CustomEvent('notifications-updated'));
    } catch (err) {
      console.warn('Failed to dismiss notification:', err);
    }
  };

  const handleConnectionDecision = async (
    e: React.MouseEvent,
    item: MbrNotificationFeedItem,
    decision: 'confirm' | 'delete'
  ) => {
    e.stopPropagation();
    let connId = item.mbrNotifEntityId || '';
    if (!connId && item.mbrNotifMetaJson) {
      try {
        const meta = JSON.parse(item.mbrNotifMetaJson);
        connId = meta?.connectionId || '';
      } catch {}
    }

    setBusyRowIds((prev) => ({ ...prev, [item.mbrNotifId]: true }));
    try {
      if (isSandbox) {
        const all = loadSandboxNotifications().map((n) =>
          n.mbrNotifId === item.mbrNotifId
            ? {
                ...n,
                mbrNotifReadInd: true,
                connectionStatusCd: decision === 'confirm' ? 'Connected' : 'Removed',
              }
            : n
        );
        saveSandboxNotifications(all);
        const visible = all.filter((n) => !n.mbrNotifDismissedInd);
        setItems(filter === 'unread' ? visible.filter((n) => !n.mbrNotifReadInd) : visible);
        onUnreadCountChange?.(visible.filter((n) => !n.mbrNotifReadInd).length);
        setConnFeedback((prev) => ({
          ...prev,
          [item.mbrNotifId]: decision === 'confirm' ? 'Connection confirmed' : 'Request deleted',
        }));
        return;
      }

      await mbrNotificationApi.respondToConnectionRequest(item.mbrNotifId, decision);
      setItems((prev) =>
        prev.map((n) =>
          n.mbrNotifId === item.mbrNotifId
            ? {
                ...n,
                mbrNotifReadInd: true,
                connectionStatusCd: decision === 'confirm' ? 'Connected' : 'Removed',
              }
            : n
        )
      );
      setConnFeedback((prev) => ({
        ...prev,
        [item.mbrNotifId]: decision === 'confirm' ? 'Connection confirmed' : 'Request deleted',
      }));
      const summary = await mbrNotificationApi.getSummary().catch(() => null);
      if (summary) onUnreadCountChange?.(summary.unreadCount);
      window.dispatchEvent(new CustomEvent('notifications-updated'));
      window.dispatchEvent(new CustomEvent('connections-updated'));
    } catch (err) {
      console.warn(`Failed to ${decision} connection request:`, err);
    } finally {
      setBusyRowIds((prev) => ({ ...prev, [item.mbrNotifId]: false }));
    }
  };

  const handleRowClick = (item: MbrNotificationFeedItem) => {
    if (!item.mbrNotifReadInd) {
      void handleMarkRead(item, true);
    }
    onClose();

    let meta: Record<string, any> = {};
    if (item.mbrNotifMetaJson) {
      try {
        meta = JSON.parse(item.mbrNotifMetaJson);
      } catch {}
    }

    const typeCd = (item.mbrNotifTypeCd || '').toUpperCase();
    if (typeCd === 'CONN_REQUEST' || typeCd === 'CONN_ACCEPTED') {
      onNavigateTab('mbrConnections');
      return;
    }
    if (
      typeCd === 'STORY_PUBLISHED' ||
      typeCd === 'STORY_LIKE' ||
      typeCd === 'STORY_COMMENT' ||
      typeCd === 'STORY_COMMENT_REPLY'
    ) {
      onNavigateTab('mbrStoryFeedPage');
      if (item.mbrNotifEntityId || meta.storyId) {
        setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent('open-story-from-notification', {
              detail: {
                storyId: item.mbrNotifEntityId || meta.storyId,
                authorMbrId: meta.authorMbrId,
              },
            })
          );
        }, 120);
      }
      return;
    }
    if (typeCd === 'SUPPORT_REPLY') {
      onNavigateTab('mbrHelpPage');
      return;
    }
    if (typeCd === 'CREDITS_GRANTED') {
      onNavigateTab('mbrAccountPage');
      return;
    }
    onNavigateTab(item.mbrNotifTargetTab || 'mbrHomePage');
  };

  // Group into "New" (unread within last 24h) vs "Earlier"
  const { newItems, earlierItems } = useMemo(() => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const fresh: MbrNotificationFeedItem[] = [];
    const older: MbrNotificationFeedItem[] = [];
    for (const item of items) {
      const ts = new Date(item.mbrNotifUpdatedAt || item.mbrNotifCreatedAt).getTime();
      if (!item.mbrNotifReadInd && !Number.isNaN(ts) && ts >= cutoff) {
        fresh.push(item);
      } else {
        older.push(item);
      }
    }
    return { newItems: fresh, earlierItems: older };
  }, [items]);

  const renderRow = (item: MbrNotificationFeedItem) => {
    const { Icon: BadgeIcon, bg: badgeBg } = getCategoryBadge(item.mbrNotifTypeCd);
    const avatarSrc = item.actorProfilePic ? resolveMediaUrl(item.actorProfilePic) : '';
    const isUnread = !item.mbrNotifReadInd;
    const isPendingConnReq =
      (item.mbrNotifTypeCd || '').toUpperCase() === 'CONN_REQUEST' &&
      !connFeedback[item.mbrNotifId] &&
      ['pending', 'requested', 'invited', ''].includes(
        (item.connectionStatusCd || 'pending').trim().toLowerCase()
      );
    const isBusy = Boolean(busyRowIds[item.mbrNotifId]);
    const isRowMenuOpen = openRowMenuId === item.mbrNotifId;

    return (
      <div
        key={item.mbrNotifId}
        onClick={() => handleRowClick(item)}
        className={`relative group px-2.5 py-2.5 rounded-xl transition-colors cursor-pointer flex items-start gap-3 ${
          isUnread
            ? 'bg-blue-500/12 hover:bg-blue-500/20'
            : 'hover:bg-white/6'
        }`}
      >
        {/* Actor Avatar + Category Overlay Badge */}
        <div className="relative shrink-0 mt-0.5">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={item.actorName || item.mbrNotifTitle}
              className="w-11 h-11 rounded-full object-cover border border-slate-700"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-serif font-bold text-slate-200">
              {getInitials(item.actorName || item.mbrNotifTitle)}
            </div>
          )}
          <span
            className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full ${badgeBg} text-white flex items-center justify-center ring-2 ring-[#0F1B35] shadow-xs`}
          >
            <BadgeIcon className="w-2.5 h-2.5" />
          </span>
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1 pr-5">
          <p className="text-[12.5px] text-slate-200 leading-snug break-words">
            <strong className="text-white font-semibold">{item.mbrNotifTitle}</strong>{' '}
            <span>{item.mbrNotifBody}</span>
          </p>
          <span
            className={`text-[11px] font-mono mt-0.5 inline-block ${
              isUnread ? 'text-blue-400 font-semibold' : 'text-slate-400'
            }`}
          >
            {formatRelativeTime(item.mbrNotifUpdatedAt || item.mbrNotifCreatedAt)}
          </span>

          {/* Inline Confirm / Delete actions for pending Connection Requests */}
          {isPendingConnReq && (
            <div className="flex items-center gap-2 mt-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={(e) => void handleConnectionDecision(e, item, 'confirm')}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {isBusy ? 'Working...' : 'Confirm'}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={(e) => void handleConnectionDecision(e, item, 'delete')}
                className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-700/90 hover:bg-slate-600 text-slate-100 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                Delete
              </button>
            </div>
          )}

          {connFeedback[item.mbrNotifId] && (
            <div className="mt-1.5 text-[11px] font-medium text-emerald-400 flex items-center gap-1">
              <Check className="w-3 h-3" />
              <span>{connFeedback[item.mbrNotifId]}</span>
            </div>
          )}
        </div>

        {/* Unread Blue Dot + Hover Action Menu */}
        <div className="flex flex-col items-center gap-1.5 shrink-0 pt-1">
          {isUnread && (
            <span
              className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_6px_rgba(59,130,246,0.6)]"
              title="Unread"
            />
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenRowMenuId(isRowMenuOpen ? null : item.mbrNotifId);
            }}
            aria-label="Notification options"
            className={`p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-700/80 transition-opacity cursor-pointer ${
              isRowMenuOpen ? 'opacity-100 bg-slate-700/80 text-white' : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100'
            }`}
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Row Overflow Menu */}
        {isRowMenuOpen && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute right-8 top-8 z-50 w-44 bg-[#162442] border border-slate-700 rounded-xl shadow-2xl py-1 text-left"
          >
            <button
              type="button"
              onClick={() => void handleMarkRead(item, isUnread)}
              className="w-full px-3 py-1.5 text-[11.5px] text-slate-200 hover:bg-white/10 flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span>{isUnread ? 'Mark as read' : 'Mark as unread'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDismiss(item)}
              className="w-full px-3 py-1.5 text-[11.5px] text-rose-300 hover:bg-rose-500/15 flex items-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>Remove notification</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  if (!isOpen) return null;

  const panelBody = (
    <div
      className={
        variant === 'popover'
          ? 'surface-dark w-[360px] max-w-[calc(100vw-1.5rem)] bg-[#0F1B35] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col'
          : 'surface-dark bg-[#0F1B35] border border-slate-800 rounded-2xl overflow-hidden flex flex-col'
      }
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="px-4 pt-3.5 pb-2.5 border-b border-slate-800/90 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-rose-400" />
            <h4 className="font-serif font-bold text-sm text-white tracking-tight">
              Notifications
            </h4>
          </div>

          <div className="relative flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowHeaderMenu((prev) => !prev)}
              aria-label="Notification settings menu"
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {variant === 'popover' && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close notifications"
                className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {showHeaderMenu && (
              <div className="absolute right-0 top-9 z-50 w-52 bg-[#162442] border border-slate-700 rounded-xl shadow-2xl py-1.5">
                <button
                  type="button"
                  onClick={() => void handleMarkAllRead()}
                  className="w-full px-3.5 py-2 text-xs text-slate-200 hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>Mark all as read</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowHeaderMenu(false);
                    onClose();
                    onNavigateTab('mbrPreferencesPage');
                  }}
                  className="w-full px-3.5 py-2 text-xs text-slate-200 hover:bg-white/10 flex items-center gap-2.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Notification settings</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* All / Unread Filter Pills */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                filter === 'all'
                  ? 'bg-blue-600/25 text-blue-300 border border-blue-500/40'
                  : 'text-slate-300 hover:bg-white/10 border border-transparent'
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                filter === 'unread'
                  ? 'bg-blue-600/25 text-blue-300 border border-blue-500/40'
                  : 'text-slate-300 hover:bg-white/10 border border-transparent'
              }`}
            >
              Unread
            </button>
          </div>

          {items.some((n) => !n.mbrNotifReadInd) && (
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Feed */}
      <div className="p-2 max-h-[420px] overflow-y-auto space-y-2 scrollbar-thin">
        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
            <span className="text-xs">Loading notifications...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-10 px-4 text-center flex flex-col items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400">
              <Bell className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-slate-200">
              {filter === 'unread' ? 'You are all caught up!' : 'No notifications yet'}
            </p>
            <p className="text-[11px] text-slate-400 max-w-[230px] leading-snug">
              {filter === 'unread'
                ? 'All your notifications have been read.'
                : 'When connections accept requests, like or comment on your stories, or publish new chapters, you will see them here.'}
            </p>
          </div>
        ) : (
          <>
            {newItems.length > 0 && (
              <div className="space-y-1">
                <div className="px-2.5 pt-1 pb-0.5 text-[11px] font-bold text-slate-300 tracking-wide">
                  New
                </div>
                {newItems.map(renderRow)}
              </div>
            )}

            {earlierItems.length > 0 && (
              <div className="space-y-1">
                {newItems.length > 0 && (
                  <div className="px-2.5 pt-2 pb-0.5 text-[11px] font-bold text-slate-400 tracking-wide border-t border-slate-800/70">
                    Earlier
                  </div>
                )}
                {earlierItems.map(renderRow)}
              </div>
            )}

            {hasMore && (
              <div className="pt-1 pb-1 px-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={() => void fetchNotifications(filter, true)}
                  className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loadingMore ? 'Loading...' : 'See previous notifications'}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <AdminComponentTag name="NotificationsDropdown" />
    </div>
  );

  if (variant === 'mobile') {
    return panelBody;
  }

  return (
    <>
      <div className="fixed inset-0 z-40 cursor-default" onClick={onClose} />
      <div className="absolute right-0 top-16 z-50">{panelBody}</div>
    </>
  );
}
