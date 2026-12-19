/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { BookOpen, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { taskApi, resolveMediaUrl, MbrStory } from '@/src/services/api';
import MbrStoryFeedStoryPanel, {
  FeedStoryItem,
} from '@/src/features/mbrStoryFeedPage/components/MbrStoryFeedStoryPanel';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

const PAGE_SIZE = 5;
const SWR_CACHE_TTL_MS = 60_000;

const isUuid = (id?: string | null): boolean => {
  if (!id || typeof id !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
};

function computePublishedTs(s: Partial<MbrStory>): number {
  const raw = s.mbrStoryPublishedDate || s.mbrStoryUpdatedAt || s.mbrStoryCreatedAt;
  if (!raw) return 0;
  const ts = new Date(raw).getTime();
  return Number.isFinite(ts) ? ts : 0;
}

function resolveViewerIdSync(propViewerId?: string | null): string | null {
  if (propViewerId && isUuid(propViewerId)) return propViewerId;
  try {
    const cur = sessionStorage.getItem('sb_current_mbr') || sessionStorage.getItem('mbr');
    if (cur) {
      const parsed = JSON.parse(cur);
      if (parsed.mbrId && isUuid(parsed.mbrId)) return parsed.mbrId;
    }
  } catch {}
  return null;
}

interface CachedMemberFeed {
  ts: number;
  stories: FeedStoryItem[];
  readStoryIds: string[];
}

function readSwrCache(cacheKey: string): CachedMemberFeed | null {
  try {
    const raw = sessionStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedMemberFeed;
    if (!parsed || !Array.isArray(parsed.stories)) return null;
    if (Date.now() - (parsed.ts || 0) > SWR_CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSwrCache(cacheKey: string, stories: FeedStoryItem[], readStoryIds: string[]): void {
  try {
    // Keep cache compact by storing essential fields (skipping huge inline data URLs if any)
    const payload: CachedMemberFeed = {
      ts: Date.now(),
      stories,
      readStoryIds,
    };
    sessionStorage.setItem(cacheKey, JSON.stringify(payload));
  } catch {}
}

interface ReturnFeedState {
  storyId: string;
  filterMode: 'unread' | 'all';
  visibleCount: number;
  scrollY: number;
  ts: number;
}

const RETURN_STATE_TTL_MS = 30 * 60_000;

function readReturnState(key: string): ReturnFeedState | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ReturnFeedState;
    if (!parsed || !parsed.storyId) return null;
    if (Date.now() - (parsed.ts || 0) > RETURN_STATE_TTL_MS) {
      sessionStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface ConnectedMemberStoriesFeedProps {
  authorMbrId: string;
  authorProfile?: any;
  viewerMbrId?: string | null;
  connectionGrpName?: string;
  isConnected?: boolean;
  onClickReadStory?: (storyId: string, authorMbrId: string) => void;
}

export default function ConnectedMemberStoriesFeed({
  authorMbrId,
  authorProfile,
  viewerMbrId,
  connectionGrpName,
  isConnected = false,
  onClickReadStory,
}: ConnectedMemberStoriesFeedProps) {
  const effectiveViewerId = useMemo(() => resolveViewerIdSync(viewerMbrId), [viewerMbrId]);
  const cacheKey = useMemo(
    () => `sb_conn_mbr_stories_${effectiveViewerId || 'anon'}_${authorMbrId}`,
    [effectiveViewerId, authorMbrId]
  );
  const returnStateKey = useMemo(
    () => `sb_conn_feed_return_${authorMbrId}`,
    [authorMbrId]
  );

  // Hydrate synchronously from 60s SWR sessionStorage cache for 0ms repeat navigation
  const initialCache = useMemo(() => readSwrCache(cacheKey), [cacheKey]);
  const initialReturnState = useMemo(() => readReturnState(returnStateKey), [returnStateKey]);

  const [loading, setLoading] = useState<boolean>(() => !initialCache);
  const [rawFeedStories, setRawFeedStories] = useState<FeedStoryItem[]>(() => initialCache?.stories || []);
  const [readStoryIds, setReadStoryIds] = useState<Set<string>>(() => {
    const set = new Set<string>(initialCache?.readStoryIds || []);
    try {
      const raw = sessionStorage.getItem('sb_read_stories');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) parsed.forEach((id: string) => set.add(id));
      }
    } catch {}
    return set;
  });
  const [filterMode, setFilterMode] = useState<'unread' | 'all'>(
    () => initialReturnState?.filterMode || 'unread'
  );
  const [visibleCount, setVisibleCount] = useState<number>(() =>
    initialReturnState ? Math.max(PAGE_SIZE, initialReturnState.visibleCount) : PAGE_SIZE
  );
  const [pinnedReturnStoryId, setPinnedReturnStoryId] = useState<string | null>(
    () => initialReturnState?.storyId || null
  );
  const visibleCountRef = useRef(visibleCount);
  visibleCountRef.current = visibleCount;
  const pendingScrollRestoreRef = useRef<ReturnFeedState | null>(initialReturnState);
  const prevAuthorIdRef = useRef<string>(authorMbrId);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Sync return state ONLY when authorMbrId actually changes to a different member (StrictMode-safe)
  useEffect(() => {
    if (prevAuthorIdRef.current === authorMbrId) return;
    prevAuthorIdRef.current = authorMbrId;
    const ret = readReturnState(returnStateKey);
    pendingScrollRestoreRef.current = ret;
    if (ret) {
      setFilterMode(ret.filterMode);
      setVisibleCount(Math.max(PAGE_SIZE, ret.visibleCount));
      setPinnedReturnStoryId(ret.storyId);
    } else {
      setPinnedReturnStoryId(null);
      setFilterMode('unread');
      setVisibleCount(PAGE_SIZE);
    }
  }, [authorMbrId, returnStateKey]);

  // Single-request fetch (replaces 8-request client-side permission waterfall & 200-story over-fetch)
  // Deliberately excludes connectionGrpName / isConnected so prop hydration never triggers a double-fetch
  useEffect(() => {
    let isCancelled = false;

    const loadMemberStories = async () => {
      if (!authorMbrId || !isUuid(authorMbrId)) {
        setRawFeedStories([]);
        setLoading(false);
        return;
      }

      const cached = readSwrCache(cacheKey);
      if (cached) {
        setRawFeedStories(cached.stories);
        setLoading(false);
      } else {
        setLoading(true);
      }
      if (!pendingScrollRestoreRef.current) {
        setVisibleCount(PAGE_SIZE);
      }

      try {
        if (effectiveViewerId && effectiveViewerId.toLowerCase() !== authorMbrId.toLowerCase()) {
          // 1 single cached backend call returning ONLY this author's accessible published stories,
          // already pre-hydrated with initialLikes, initialComments, initialMedia, and readStoryIds!
          const feedResp = await taskApi.getMemberStoryFeed(effectiveViewerId, 200, authorMbrId);
          if (isCancelled) return;

          const loadedReadSet = new Set<string>(
            Array.isArray(feedResp?.readStoryIds) ? feedResp.readStoryIds : []
          );
          try {
            const localRaw = sessionStorage.getItem('sb_read_stories');
            if (localRaw) {
              const localArr = JSON.parse(localRaw);
              if (Array.isArray(localArr)) localArr.forEach((id: string) => loadedReadSet.add(id));
            }
          } catch {}
          setReadStoryIds(loadedReadSet);

          const hydrated: FeedStoryItem[] = (Array.isArray(feedResp?.stories) ? feedResp.stories : [])
            .map((s: any) => ({
              mbrStoryId: s.mbrStoryId,
              mbrStoryTitle: s.mbrStoryTitle || 'Untitled Story',
              mbrStoryTitleSub: s.mbrStoryTitleSub,
              mbrStoryContent: s.mbrStoryContent || '',
              mbrStoryPublishStatusCd: s.mbrStoryPublishStatusCd,
              mbrStoryPublishedDate: s.mbrStoryPublishedDate,
              mbrStoryCreatedAt: s.mbrStoryCreatedAt,
              mbrStoryUpdatedAt: s.mbrStoryUpdatedAt,
              mbrStoryTypeCd: s.mbrStoryTypeCd,
              mbrStoryTopicName: s.mbrStoryTopicName,
              mbrStoryLayoutCd: s.mbrStoryLayoutCd,
              mbrStoryHeaderPhotoUrl: s.mbrStoryHeaderPhotoUrl,
              mbrStoryHeaderPhotoCaption: s.mbrStoryHeaderPhotoCaption,
              mbrStoryHeaderPhotoStyleCd: s.mbrStoryHeaderPhotoStyleCd,
              mbrStoryAiVoiceFlag: s.mbrStoryAiVoiceFlag,
              authorMbrId: s.authorMbrId || authorMbrId,
              authorName: s.authorName || 'BackStory Member',
              authorLocation: s.authorLocation,
              authorAvatarUrl: s.authorAvatarUrl ? resolveMediaUrl(s.authorAvatarUrl) : undefined,
              authorInitials: s.authorInitials,
              connectionGrpName: s.connectionGrpName,
              isConnection: s.isConnection,
              isDirectShared: s.isDirectShared,
              initialLikes: s.initialLikes,
              initialComments: s.initialComments,
              initialMedia: s.initialMedia,
              publishedTs: computePublishedTs(s),
            }))
            .sort((a, b) => (b.publishedTs || 0) - (a.publishedTs || 0));

          setRawFeedStories(hydrated);
          writeSwrCache(cacheKey, hydrated, Array.from(loadedReadSet));
          return;
        }

        // Anonymous / fallback path: backend /mbr-stories/member/{mbrId} already enforces public access
        const stories = await taskApi.getStories(authorMbrId).catch(() => []);
        if (isCancelled) return;

        const published = (Array.isArray(stories) ? stories : [])
          .filter((s) => (s.mbrStoryPublishStatusCd || '').trim().toLowerCase() === 'published')
          .map((s) => ({
            mbrStoryId: s.mbrStoryId,
            mbrStoryTitle: s.mbrStoryTitle || 'Untitled Story',
            mbrStoryTitleSub: s.mbrStoryTitleSub,
            mbrStoryContent: s.mbrStoryContent || '',
            mbrStoryPublishStatusCd: s.mbrStoryPublishStatusCd,
            mbrStoryPublishedDate: s.mbrStoryPublishedDate,
            mbrStoryCreatedAt: s.mbrStoryCreatedAt,
            mbrStoryUpdatedAt: s.mbrStoryUpdatedAt,
            mbrStoryTypeCd: s.mbrStoryTypeCd,
            mbrStoryTopicName: s.mbrStoryTopicName,
            mbrStoryLayoutCd: s.mbrStoryLayoutCd,
            mbrStoryHeaderPhotoUrl: s.mbrStoryHeaderPhotoUrl,
            mbrStoryHeaderPhotoCaption: s.mbrStoryHeaderPhotoCaption,
            mbrStoryHeaderPhotoStyleCd: s.mbrStoryHeaderPhotoStyleCd,
            mbrStoryAiVoiceFlag: s.mbrStoryAiVoiceFlag,
            authorMbrId,
            authorName: 'BackStory Member',
            publishedTs: computePublishedTs(s),
          }))
          .sort((a, b) => (b.publishedTs || 0) - (a.publishedTs || 0));

        setRawFeedStories(published);
        writeSwrCache(cacheKey, published, Array.from(readStoryIds));
      } catch (err) {
        console.warn('Could not load connected member stories feed:', err);
        if (!isCancelled && !cached) setRawFeedStories([]);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    loadMemberStories();
    return () => {
      isCancelled = true;
    };
  }, [authorMbrId, effectiveViewerId, cacheKey]);

  // Overlay latest connectionGrpName / isConnected / authorProfile without re-fetching
  const allStories = useMemo(() => {
    const fallbackName =
      authorProfile?.name ||
      `${authorProfile?.mbrFirstName || ''} ${authorProfile?.mbrLastName || ''}`.trim() ||
      'BackStory Member';
    const fallbackAvatar = authorProfile?.avatarUrl
      ? resolveMediaUrl(authorProfile.avatarUrl)
      : authorProfile?.mbrProfilePic
      ? resolveMediaUrl(authorProfile.mbrProfilePic)
      : undefined;
    const fallbackLocation = authorProfile?.location || authorProfile?.mbrLivesCityState || undefined;
    const fallbackInitials = fallbackName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w: string) => w[0]?.toUpperCase() || '')
      .join('');

    return rawFeedStories.map((s) => ({
      ...s,
      authorName: s.authorName && s.authorName !== 'BackStory Member' ? s.authorName : fallbackName,
      authorAvatarUrl: s.authorAvatarUrl || fallbackAvatar,
      authorLocation: s.authorLocation || fallbackLocation,
      authorInitials: s.authorInitials || fallbackInitials,
      connectionGrpName: connectionGrpName || s.connectionGrpName,
      isConnection: isConnected || s.isConnection,
    }));
  }, [rawFeedStories, authorProfile, connectionGrpName, isConnected]);

  const unreadStories = useMemo(
    () =>
      allStories.filter(
        (s) => !readStoryIds.has(s.mbrStoryId) || s.mbrStoryId === pinnedReturnStoryId
      ),
    [allStories, readStoryIds, pinnedReturnStoryId]
  );

  const displayedStories = useMemo(
    () => (filterMode === 'unread' ? unreadStories : allStories),
    [filterMode, unreadStories, allStories]
  );

  const visibleStories = useMemo(
    () => displayedStories.slice(0, visibleCount),
    [displayedStories, visibleCount]
  );

  const hasMore = visibleCount < displayedStories.length;

  const handleChangeFilterMode = useCallback((mode: 'unread' | 'all') => {
    setFilterMode(mode);
    setPinnedReturnStoryId(null);
    setVisibleCount(PAGE_SIZE);
  }, []);

  // Ensure the pinned return story is included in visibleCount and restore scroll position on return (StrictMode-safe)
  useEffect(() => {
    const pending = pendingScrollRestoreRef.current;
    if (!pending || loading || displayedStories.length === 0) return;

    const targetIdx = displayedStories.findIndex((s) => s.mbrStoryId === pending.storyId);
    if (targetIdx >= 0 && targetIdx + 1 > visibleCount) {
      setVisibleCount(targetIdx + 1);
      return;
    }

    let cancelled = false;
    let timer1: ReturnType<typeof setTimeout> | null = null;
    let timer2: ReturnType<typeof setTimeout> | null = null;

    const restorePosition = () => {
      if (cancelled) return;
      const targetEl = document.querySelector<HTMLElement>(
        `[data-conn-story-id="${CSS.escape(pending.storyId)}"]`
      );
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'instant', block: 'start' });
      } else if (pending.scrollY > 0) {
        window.scrollTo({ top: pending.scrollY, left: 0, behavior: 'instant' });
      }
    };

    const raf1 = requestAnimationFrame(() => {
      if (cancelled) return;
      restorePosition();
      // Only clear pending state AFTER scroll actually runs (so StrictMode cleanup never wipes it early)
      pendingScrollRestoreRef.current = null;
      try {
        sessionStorage.removeItem(returnStateKey);
      } catch {}
      // Re-anchor after profile panel hydration / enter animation settles
      timer1 = setTimeout(restorePosition, 200);
      timer2 = setTimeout(restorePosition, 480);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      if (timer1) clearTimeout(timer1);
      if (timer2) clearTimeout(timer2);
    };
  }, [loading, displayedStories, visibleCount, returnStateKey]);

  // Save feed state & scroll position before navigating to read a full story
  const handleReadStory = useCallback(
    (storyId: string, memberId: string) => {
      try {
        const snapshot: ReturnFeedState = {
          storyId,
          filterMode,
          visibleCount: visibleCountRef.current,
          scrollY: window.scrollY,
          ts: Date.now(),
        };
        sessionStorage.setItem(returnStateKey, JSON.stringify(snapshot));

        const raw = sessionStorage.getItem('sb_read_stories');
        const list: string[] = raw ? JSON.parse(raw) : [];
        if (!list.includes(storyId)) {
          list.push(storyId);
          sessionStorage.setItem('sb_read_stories', JSON.stringify(list));
        }
        setReadStoryIds((prev) => new Set(prev).add(storyId));
      } catch {}

      if (effectiveViewerId) {
        taskApi.recordStoryRead({ mbrStoryId: storyId, mbrId: effectiveViewerId }).catch((err) => {
          console.warn('Could not record story read in connected member feed:', err);
        });
      }

      onClickReadStory?.(storyId, memberId);
    },
    [filterMode, returnStateKey, effectiveViewerId, onClickReadStory]
  );

  // Infinite scroll: load 5 more stories when scrolling near the bottom
  useEffect(() => {
    if (!hasMore || loading) return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, displayedStories.length));
        }
      },
      { rootMargin: '250px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, displayedStories.length]);

  const firstName =
    (authorProfile?.mbrFirstName || authorProfile?.name?.split(' ')[0] || 'This Member').trim();

  return (
    <div className="space-y-4 relative">
      {/* Feed Header & Unread/All Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-2xl px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-serif text-sm font-bold text-slate-900 dark:text-white truncate">
              {filterMode === 'unread'
                ? `${firstName}'s Unread Stories`
                : `${firstName}'s Published Stories`}
            </h2>
            <p className="text-[11px] font-serif text-slate-500 dark:text-slate-400">
              {loading
                ? 'Loading recent published stories...'
                : `Showing ${visibleStories.length} of ${displayedStories.length} ${
                    filterMode === 'unread' ? 'unread' : 'published'
                  } ${displayedStories.length === 1 ? 'story' : 'stories'}`}
            </p>
          </div>
        </div>

        {!loading && allStories.length > 0 && (
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => handleChangeFilterMode('unread')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-sans font-semibold transition-all cursor-pointer ${
                filterMode === 'unread'
                  ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Unread ({unreadStories.length})
            </button>
            <button
              type="button"
              onClick={() => handleChangeFilterMode('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-sans font-semibold transition-all cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white dark:bg-slate-700 text-blue-700 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Published ({allStories.length})
            </button>
          </div>
        )}
      </div>

      {/* Stories List */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl p-10 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
          <span className="text-xs font-serif">Fetching {firstName}&apos;s latest stories...</span>
        </div>
      ) : displayedStories.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl p-8 text-center space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            {filterMode === 'unread' && allStories.length > 0 ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
          </div>
          <div>
            <h3 className="font-serif text-sm font-bold text-slate-800 dark:text-white">
              {filterMode === 'unread' && allStories.length > 0
                ? "You're all caught up!"
                : 'No published stories shared yet'}
            </h3>
            <p className="text-xs font-serif text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              {filterMode === 'unread' && allStories.length > 0
                ? `You've read all ${allStories.length} published ${
                    allStories.length === 1 ? 'story' : 'stories'
                  } from ${firstName}.`
                : `When ${firstName} publishes stories shared with your circle, they will appear here.`}
            </p>
          </div>
          {filterMode === 'unread' && allStories.length > 0 && (
            <button
              type="button"
              onClick={() => handleChangeFilterMode('all')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-sans font-semibold transition-colors cursor-pointer shadow-xs"
            >
              View All {allStories.length} Published {allStories.length === 1 ? 'Story' : 'Stories'}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {visibleStories.map((story, idx) => (
            <div
              key={story.mbrStoryId}
              data-conn-story-id={story.mbrStoryId}
              className="[content-visibility:auto] [contain-intrinsic-size:auto_420px] scroll-mt-24"
            >
              <MbrStoryFeedStoryPanel
                story={story}
                isFirstCard={idx === 0}
                isRead={readStoryIds.has(story.mbrStoryId)}
                onClickReadStory={handleReadStory}
              />
            </div>
          ))}

          {/* Infinite Scroll Sentinel + Manual Fallback */}
          {hasMore && (
            <div ref={sentinelRef} className="py-4 flex flex-col items-center justify-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) => Math.min(prev + PAGE_SIZE, displayedStories.length))
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-sans font-semibold text-slate-700 dark:text-slate-300 shadow-2xs transition-colors cursor-pointer"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>
                  Load more stories ({displayedStories.length - visibleCount} remaining)
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      <AdminComponentTag name="ConnectedMemberStoriesFeed" />
    </div>
  );
}
