/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  BookMarked,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Users,
  Loader2,
} from 'lucide-react';
import { taskApi } from '@/src/services/api';
import { userManager } from '@/src/services/userManager';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

type SortField = 'author' | 'title' | 'date';
type SortDir = 'asc' | 'desc';

interface RecentConnectedMemberStoriesCardProps {
  onClickReadFeedStory?: (storyId: string, authorMbrId: string) => void;
  onClickReadStory?: (memberId: string) => void;
  onNavigate?: (tab: string) => void;
}

interface FeedStoryRow {
  storyId: string;
  authorMbrId: string;
  authorName: string;
  title: string;
  dateStr: string;
  effectiveTs: number;
  hasPhoto: boolean;
  isUnread: boolean;
}

const MAX_RECENT_FEED_STORIES = 5;

function formatShortDate(raw?: string | null): string {
  if (!raw) return '—';
  const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
  if (isoDateMatch) {
    const yy = isoDateMatch[1].slice(-2);
    const mm = isoDateMatch[2];
    const dd = isoDateMatch[3];
    return `${mm}/${dd}/${yy}`;
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return '—';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${mm}/${dd}/${yy}`;
}

function getEffectiveTimestamp(item: any): number {
  const raw =
    item?.mbrStoryPublishedDate ||
    item?.mbrStoryUpdatedAt ||
    item?.mbrStoryCreatedAt;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

const SANDBOX_FALLBACK_FEED: FeedStoryRow[] = [
  {
    storyId: 'sandbox-feed-1',
    authorMbrId: 'sandbox-conn-1',
    authorName: 'Sarah Johnson',
    title: 'Christmas Eve by the Fireplace',
    dateStr: '12/26/26',
    effectiveTs: new Date('2026-12-26T12:00:00Z').getTime(),
    hasPhoto: true,
    isUnread: true,
  },
  {
    storyId: 'sandbox-feed-2',
    authorMbrId: 'sandbox-conn-2',
    authorName: 'David Miller',
    title: 'Our First Cross-Country Road Trip',
    dateStr: '12/22/26',
    effectiveTs: new Date('2026-12-22T12:00:00Z').getTime(),
    hasPhoto: false,
    isUnread: false,
  },
];

export default function RecentConnectedMemberStoriesCard({
  onClickReadFeedStory,
  onClickReadStory,
  onNavigate,
}: RecentConnectedMemberStoriesCardProps) {
  const [rows, setRows] = useState<FeedStoryRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  useEffect(() => {
    let isMounted = true;

    const loadFeedStories = async (forceRefresh = false) => {
      try {
        const isSandbox = !userManager.getToken();
        if (isSandbox) {
          if (isMounted) {
            setRows(SANDBOX_FALLBACK_FEED);
            setLoading(false);
          }
          return;
        }

        let mbr = userManager.getStoredMember();
        let mbrId = mbr?.mbrId;

        if (!mbrId) {
          try {
            const u = await userManager.getCurrentUser();
            if (u.success && u.member?.mbrId) {
              mbrId = u.member.mbrId;
            } else if (u.user?.user_id) {
              const profile = await taskApi.getMemberByUserId(u.user.user_id).catch(() => null);
              if (profile?.mbrId) mbrId = profile.mbrId;
            }
          } catch {}
        }

        if (!mbrId) {
          if (isMounted) {
            setRows([]);
            setLoading(false);
          }
          return;
        }

        // Hydrate from short SWR cache if available (< 60s)
        const cacheKey = `sb_home_recent_feed_rows_${mbrId}`;
        if (!forceRefresh) {
          try {
            const cachedRaw = sessionStorage.getItem(cacheKey);
            if (cachedRaw) {
              const cached = JSON.parse(cachedRaw);
              if (
                cached &&
                typeof cached.ts === 'number' &&
                Date.now() - cached.ts < 60_000 &&
                Array.isArray(cached.rows)
              ) {
                if (isMounted) {
                  setRows(cached.rows);
                  setLoading(false);
                }
              }
            }
          } catch {}
        }

        const summary = await taskApi
          .getHomeStoriesSummary(mbrId, MAX_RECENT_FEED_STORIES, forceRefresh)
          .catch(() => null);
        if (!isMounted) return;

        const mapped: FeedStoryRow[] = (summary?.recentFeedStories || []).map((s) => ({
          storyId: String(s.mbrStoryId || ''),
          authorMbrId: String(s.authorMbrId || ''),
          authorName: String(s.authorName || 'Connected Member').trim(),
          title: String(s.mbrStoryTitle || 'Untitled Story').trim(),
          dateStr: formatShortDate(
            s.mbrStoryPublishedDate || s.mbrStoryUpdatedAt || s.mbrStoryCreatedAt
          ),
          effectiveTs: getEffectiveTimestamp(s),
          hasPhoto: Boolean(s.hasPhoto),
          isUnread: Boolean(s.isUnread),
        }));
        setRows(mapped);

        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), rows: mapped }));
        } catch {}
      } catch (err) {
        console.warn('Could not load recent connected member stories:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadFeedStories(false);

    const handleRefresh = () => {
      void loadFeedStories(true);
    };
    window.addEventListener('user-switched', handleRefresh);
    window.addEventListener('story-published', handleRefresh);
    return () => {
      isMounted = false;
      window.removeEventListener('user-switched', handleRefresh);
      window.removeEventListener('story-published', handleRefresh);
    };
  }, []);

  const recentRows = useMemo<FeedStoryRow[]>(() => {
    return [...rows].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'author') {
        cmp = a.authorName.localeCompare(b.authorName);
      } else if (sortField === 'title') {
        cmp = a.title.localeCompare(b.title);
      } else {
        cmp = a.effectiveTs - b.effectiveTs;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'date' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 opacity-45 shrink-0" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
    ) : (
      <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
    );
  };

  const handleOpenFeed = () => {
    if (onNavigate) {
      onNavigate('mbrStoryFeedPage');
    }
  };

  const handleOpenStory = (row: FeedStoryRow) => {
    if (onClickReadFeedStory && row.storyId && row.authorMbrId) {
      onClickReadFeedStory(row.storyId, row.authorMbrId);
      return;
    }
    if (onClickReadStory && row.authorMbrId) {
      onClickReadStory(row.authorMbrId);
      return;
    }
    handleOpenFeed();
  };

  return (
    <section className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all overflow-hidden">
      {/* Top Signature Accent Bar */}
      <div className="h-1 w-full bg-gradient-to-r from-[#0F1B35] via-indigo-600 to-emerald-500" />

      {/* Dark Navy Header Bar matching Stories nav badge + centered Title */}
      <div className="bg-[#0F1B35] text-white flex items-center justify-between px-3 sm:px-4 py-2">
        <button
          type="button"
          onClick={handleOpenFeed}
          title="Open Stories Feed"
          className="flex flex-col items-center justify-center px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 transition-colors cursor-pointer shrink-0"
        >
          <BookMarked className="w-4 h-4 text-white" />
          <span className="text-[10px] font-sans font-semibold leading-none mt-1 text-slate-100">
            Stories
          </span>
        </button>

        <h3 className="font-sans text-base sm:text-lg font-semibold tracking-tight text-white text-center flex-1 px-2 truncate">
          Connected Member Stories
        </h3>

        <button
          type="button"
          onClick={handleOpenFeed}
          className="text-[11px] font-sans font-medium text-sky-200 hover:text-white transition-colors cursor-pointer shrink-0 px-1.5 py-1 rounded-md hover:bg-white/10"
          title="View all stories in Stories Feed"
        >
          View All
        </button>
      </div>

      {/* Stories Table */}
      {loading ? (
        <div className="py-7 flex items-center justify-center gap-2 text-xs text-slate-400 font-serif">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          <span>Loading recent stories from your connections...</span>
        </div>
      ) : recentRows.length === 0 ? (
        <div className="py-6 px-4 text-center space-y-2.5">
          <p className="text-xs sm:text-sm font-serif text-slate-600 dark:text-slate-300">
            No recent stories from connected members yet. Invite family and friends to see their latest chapters here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate?.('mbrConnections')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Explore Connections</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-fixed">
            <thead>
              <tr className="bg-[#FAF9F6] dark:bg-slate-800/70 border-b border-slate-200/80 dark:border-slate-700/80 text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">
                <th className="py-1.5 pl-3 sm:pl-4 pr-2 w-[26%] sm:w-[25%]">
                  <button
                    type="button"
                    onClick={() => toggleSort('author')}
                    className={`inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer ${
                      sortField === 'author' ? 'text-blue-600 dark:text-blue-400' : ''
                    }`}
                  >
                    <span>Author</span>
                    {renderSortIcon('author')}
                  </button>
                </th>
                <th className="py-1.5 px-2 w-[47%] sm:w-[50%]">
                  <button
                    type="button"
                    onClick={() => toggleSort('title')}
                    className={`inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer ${
                      sortField === 'title' ? 'text-blue-600 dark:text-blue-400' : ''
                    }`}
                  >
                    <span>Title</span>
                    {renderSortIcon('title')}
                  </button>
                </th>
                <th className="py-1.5 px-2 w-[20%] sm:w-[19%] text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('date')}
                    className={`inline-flex items-center justify-end gap-1 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer ${
                      sortField === 'date' ? 'text-blue-600 dark:text-blue-400' : ''
                    }`}
                  >
                    <span>Date</span>
                    {renderSortIcon('date')}
                  </button>
                </th>
                <th className="py-1.5 pl-0 pr-2.5 sm:pr-3 w-[7%] sm:w-[6%]" aria-label="Read story" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/90 dark:divide-slate-800/80">
              {recentRows.map((row) => (
                <tr
                  key={row.storyId || `${row.authorName}-${row.title}`}
                  onClick={() => handleOpenStory(row)}
                  className="group odd:bg-white even:bg-[#FAF8F4]/80 dark:odd:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30 transition-colors cursor-pointer"
                >
                  <td className="py-1.5 pl-3 sm:pl-4 pr-2 text-xs font-sans text-slate-600 dark:text-slate-300 leading-tight truncate">
                    <span title={row.authorName}>{row.authorName}</span>
                  </td>
                  <td className="py-1.5 px-2 leading-tight">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {row.isUnread && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0"
                          title="Unread story"
                        />
                      )}
                      <span
                        title={row.title}
                        className="font-serif text-xs sm:text-[13.5px] font-bold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors leading-tight truncate"
                      >
                        {row.title}
                      </span>
                      {row.hasPhoto && (
                        <ImageIcon
                          className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 shrink-0"
                          aria-label="Includes photo"
                        />
                      )}
                    </div>
                  </td>
                  <td className="py-1.5 px-2 text-right font-mono text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 leading-tight whitespace-nowrap tabular-nums">
                    {row.dateStr}
                  </td>
                  <td className="py-1.5 pl-0 pr-2.5 sm:pr-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenStory(row);
                      }}
                      aria-label={`Read ${row.title} by ${row.authorName}`}
                      title="Read full story"
                      className="inline-flex items-center justify-center p-0.5 rounded-md text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminComponentTag name="RecentConnectedMemberStoriesCard" />
    </section>
  );
}
