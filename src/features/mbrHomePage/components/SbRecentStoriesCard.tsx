/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  ChevronRight,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  Feather,
  Loader2,
} from 'lucide-react';
import { taskApi, MbrStory } from '@/src/services/api';
import { userManager } from '@/src/services/userManager';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

type SortField = 'topic' | 'title' | 'date';
type SortDir = 'asc' | 'desc';

interface SbRecentStoriesCardProps {
  onClickAuthorPage?: (initialPrompt?: string, section?: string, trivia?: any) => void;
  onNavigate?: (tab: string) => void;
}

const MAX_RECENT_STORIES = 5;

function formatShortDate(raw?: string | null): string {
  if (!raw) return '—';
  // Handle YYYY-MM-DD cleanly without UTC timezone shift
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

function getEffectiveTimestamp(story: MbrStory): number {
  const raw =
    story.mbrStoryUpdatedAt ||
    story.mbrStoryPublishedDate ||
    story.mbrStoryCreatedAt;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

const SANDBOX_FALLBACK_STORIES: MbrStory[] = [
  {
    mbrStoryId: 'sandbox-recent-1',
    mbrStoryTitle: 'My Cousins and the games we played',
    mbrStoryTopicName: 'Family',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-12-26',
    mbrStoryCreatedAt: '2026-12-26T12:00:00Z',
    mbrStoryUpdatedAt: '2026-12-26T12:00:00Z',
    mbrMbrId: 'sandbox',
  } as MbrStory,
  {
    mbrStoryId: 'sandbox-recent-2',
    mbrStoryTitle: 'Poker with the Guys',
    mbrStoryTopicName: 'Activities and Hobbies',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-12-23',
    mbrStoryCreatedAt: '2026-12-23T12:00:00Z',
    mbrStoryUpdatedAt: '2026-12-23T12:00:00Z',
    mbrMbrId: 'sandbox',
  } as MbrStory,
];

interface RecentStoryRow {
  storyId: string;
  topicLabel: string;
  navSection: string;
  title: string;
  effectiveTs: number;
  dateStr: string;
  hasPhoto: boolean;
}

export default function SbRecentStoriesCard({
  onClickAuthorPage,
  onNavigate,
}: SbRecentStoriesCardProps) {
  const [rows, setRows] = useState<RecentStoryRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  useEffect(() => {
    let isMounted = true;

    const mapSandboxStories = (list: MbrStory[]): RecentStoryRow[] =>
      list
        .filter((s) => !(s as any).mbrStoryOriginalId)
        .map((s) => ({
          storyId: s.mbrStoryId || '',
          topicLabel: (s as any).mbrStoryTopicName || 'Other',
          navSection: (s as any).mbrStoryTopicName || 'Other',
          title: (s.mbrStoryTitle || 'Untitled Story').trim(),
          effectiveTs: getEffectiveTimestamp(s),
          dateStr: formatShortDate(
            s.mbrStoryPublishedDate || s.mbrStoryUpdatedAt || s.mbrStoryCreatedAt
          ),
          hasPhoto: Boolean(s.mbrStoryHeaderPhotoUrl),
        }))
        .sort((a, b) => b.effectiveTs - a.effectiveTs)
        .slice(0, MAX_RECENT_STORIES);

    const loadRecentStories = async (forceRefresh = false) => {
      try {
        const isSandbox = !userManager.getToken();
        let mbr = userManager.getStoredMember();
        let mbrId = mbr?.mbrId;

        if (!mbrId && !isSandbox) {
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

        if (!mbrId && isSandbox) {
          try {
            const sbRaw = sessionStorage.getItem('sandbox_mbr');
            if (sbRaw) mbrId = JSON.parse(sbRaw)?.mbrId;
          } catch {}
        }

        if (!mbrId) {
          if (isMounted) {
            setRows(isSandbox ? mapSandboxStories(SANDBOX_FALLBACK_STORIES) : []);
            setLoading(false);
          }
          return;
        }

        if (isSandbox) {
          try {
            const sandboxRaw =
              sessionStorage.getItem(`sb_sandbox_stories_${mbrId}`) ||
              sessionStorage.getItem('sb_sandbox_stories');
            const parsed: MbrStory[] = sandboxRaw ? JSON.parse(sandboxRaw) : [];
            if (isMounted) {
              setRows(
                mapSandboxStories(
                  Array.isArray(parsed) && parsed.length > 0 ? parsed : SANDBOX_FALLBACK_STORIES
                )
              );
              setLoading(false);
            }
          } catch {
            if (isMounted) {
              setRows(mapSandboxStories(SANDBOX_FALLBACK_STORIES));
              setLoading(false);
            }
          }
          return;
        }

        // Hydrate immediately from short SWR cache if fresh (< 60s)
        const cacheKey = `sb_home_recent_own_stories_${mbrId}`;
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
          .getHomeStoriesSummary(mbrId, MAX_RECENT_STORIES, forceRefresh)
          .catch(() => null);
        if (!isMounted) return;

        const mapped: RecentStoryRow[] = (summary?.recentOwnStories || []).map((s) => ({
          storyId: s.mbrStoryId,
          topicLabel: s.topicLabel || 'Other',
          navSection: s.navSection || 'Other',
          title: (s.mbrStoryTitle || 'Untitled Story').trim(),
          effectiveTs: getEffectiveTimestamp(s as unknown as MbrStory),
          dateStr: formatShortDate(
            s.mbrStoryPublishedDate || s.mbrStoryUpdatedAt || s.mbrStoryCreatedAt
          ),
          hasPhoto: Boolean(s.hasPhoto),
        }));
        setRows(mapped);

        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), rows: mapped }));
        } catch {}
      } catch (err) {
        console.warn('Could not load recent stories for Home page:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    void loadRecentStories(false);

    const handleRefresh = () => {
      void loadRecentStories(true);
    };
    window.addEventListener('stories-updated', handleRefresh);
    window.addEventListener('story-published', handleRefresh);
    window.addEventListener('user-switched', handleRefresh);
    return () => {
      isMounted = false;
      window.removeEventListener('stories-updated', handleRefresh);
      window.removeEventListener('story-published', handleRefresh);
      window.removeEventListener('user-switched', handleRefresh);
    };
  }, []);

  const recentRows = useMemo(() => {
    return [...rows].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'topic') {
        cmp = a.topicLabel.localeCompare(b.topicLabel);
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

  const handleOpenAuthorStudio = () => {
    try {
      sessionStorage.removeItem('sb_author_active_section');
      sessionStorage.removeItem('sb_pending_open_story_id');
    } catch {}
    if (onClickAuthorPage) {
      onClickAuthorPage();
    } else if (onNavigate) {
      onNavigate('mbrAuthorPage');
    }
  };

  const handleOpenStory = (navSection: string, storyId: string) => {
    try {
      sessionStorage.removeItem('sb_pending_create_new_story');
      sessionStorage.removeItem('sb_pending_edit_story_id');
      sessionStorage.setItem('sb_pending_open_story_id', storyId);
      sessionStorage.setItem('sb_author_active_section', navSection);
    } catch {}

    if (onClickAuthorPage) {
      onClickAuthorPage(undefined, navSection);
    } else if (onNavigate) {
      onNavigate('mbrAuthorPage');
    }

    window.dispatchEvent(
      new CustomEvent('author-navigate-section', {
        detail: { section: navSection },
      })
    );
  };

  return (
    <section className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all overflow-hidden">
      {/* Top Signature Accent Bar */}
      <div className="h-1 w-full bg-gradient-to-r from-[#0F1B35] via-blue-600 to-indigo-500" />

      {/* Dark Navy Header Bar matching Author nav badge + centered "My Stories" */}
      <div className="bg-[#0F1B35] text-white flex items-center justify-between px-3 sm:px-4 py-2">
        <button
          type="button"
          onClick={handleOpenAuthorStudio}
          title="Open Author Studio"
          className="flex flex-col items-center justify-center px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 transition-colors cursor-pointer shrink-0"
        >
          <BookOpen className="w-4 h-4 text-white" />
          <span className="text-[10px] font-sans font-semibold leading-none mt-1 text-slate-100">
            Author
          </span>
        </button>

        <h3 className="font-sans text-base sm:text-lg font-semibold tracking-tight text-white text-center flex-1 px-2">
          My Stories
        </h3>

        {/* Right balance spacer / subtle View All link */}
        <button
          type="button"
          onClick={handleOpenAuthorStudio}
          className="text-[11px] font-sans font-medium text-sky-200 hover:text-white transition-colors cursor-pointer shrink-0 px-1.5 py-1 rounded-md hover:bg-white/10"
          title="View all stories in Author Studio"
        >
          View All
        </button>
      </div>

      {/* Stories Table */}
      {loading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-400 font-serif">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          <span>Loading your recent stories...</span>
        </div>
      ) : recentRows.length === 0 ? (
        <div className="py-7 px-4 text-center space-y-2.5">
          <p className="text-xs sm:text-sm font-serif text-slate-600 dark:text-slate-300">
            You haven&apos;t started a story yet. Your 5 most recent stories will appear here.
          </p>
          <button
            type="button"
            onClick={handleOpenAuthorStudio}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            <Feather className="w-3.5 h-3.5" />
            <span>Start Your First Story</span>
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
                    onClick={() => toggleSort('topic')}
                    className={`inline-flex items-center gap-1 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer ${
                      sortField === 'topic' ? 'text-blue-600 dark:text-blue-400' : ''
                    }`}
                  >
                    <span>Topic</span>
                    {renderSortIcon('topic')}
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
                <th className="py-1.5 pl-0 pr-2.5 sm:pr-3 w-[7%] sm:w-[6%]" aria-label="Open story" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/90 dark:divide-slate-800/80">
              {recentRows.map((row) => (
                <tr
                  key={row.storyId || `${row.topicLabel}-${row.title}`}
                  onClick={() => handleOpenStory(row.navSection, row.storyId)}
                  className="group odd:bg-white even:bg-[#FAF8F4]/80 dark:odd:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-blue-50/70 dark:hover:bg-blue-950/30 transition-colors cursor-pointer"
                >
                  <td className="py-1.5 pl-3 sm:pl-4 pr-2 text-xs font-sans text-slate-600 dark:text-slate-300 leading-tight truncate">
                    <span title={row.topicLabel}>{row.topicLabel}</span>
                  </td>
                  <td className="py-1.5 px-2 leading-tight">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        title={row.title}
                        className="font-serif text-xs sm:text-[13.5px] font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors leading-tight truncate"
                      >
                        {row.title}
                      </span>
                      {row.hasPhoto && (
                        <ImageIcon
                          className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 shrink-0"
                          aria-label="Includes header photo"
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
                        handleOpenStory(row.navSection, row.storyId);
                      }}
                      aria-label={`Open ${row.title} in Story Editor`}
                      title="Open in Story Editor"
                      className="inline-flex items-center justify-center p-0.5 rounded-md text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all cursor-pointer"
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

      <AdminComponentTag name="SbRecentStoriesCard" />
    </section>
  );
}
