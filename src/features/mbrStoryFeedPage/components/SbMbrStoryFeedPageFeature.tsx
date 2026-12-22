/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import LeftColumn from './LeftColumn';
import CenterColumn from './CenterColumn';
import RightColumn from './RightColumn';
import { FeedStoryItem } from './MbrStoryFeedStoryPanel';
import { ReadFilterMode } from './StoryFeedSubHeaderPanel';
import { taskApi, sysConfigApi, resolveMediaUrl } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import PageSeo from '@/src/components/PageSeo';
import { useCoachMarks } from '@/src/features/coachMarks';

interface SbMbrStoryFeedPageFeatureProps {
  isSandbox?: boolean;
  onClickReadStory?: (storyId: string, memberId: string) => void;
  onClickViewAuthor?: (memberId: string) => void;
  onClickAuthorPage?: () => void;
}

const PAGE_SIZE = 5;
const FEED_CACHE_MAX_ITEMS = 25;

function saveFeedCache(cacheKey: string, stories: FeedStoryItem[]) {
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(stories.slice(0, FEED_CACHE_MAX_ITEMS)));
  } catch {}
}

// Mock published stories for Sandbox and fallback demonstrations
const SANDBOX_FEED_STORIES: FeedStoryItem[] = [
  {
    mbrStoryId: 'feed_st_1',
    mbrStoryTitle: 'Sunday Mornings on Claiborne Avenue',
    mbrStoryContent: 'Every Sunday, the brass bands would start tuning up on Claiborne Avenue. You didn’t just hear the notes; you felt them resonance right in the center of your chest. The sound carried across three neighborhoods, pulling neighbors onto porches and children into the streets to dance.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-09-04T18:30:00Z',
    mbrStoryTypeCd: 'sbMbrStryFamly',
    authorMbrId: 'm2',
    authorName: 'Marcus Delacroix',
    authorLocation: 'New Orleans, LA',
    authorAvatarUrl: '/assets/avatars/default_avatar_male_1.jpg',
    authorInitials: 'MD',
    connectionGrpName: 'Friends',
    isConnection: true
  },
  {
    mbrStoryId: 'feed_st_2',
    mbrStoryTitle: 'Arriving at O’Hare with Two Suitcases',
    mbrStoryContent: 'Stepping off the international flight at O’Hare airport in the chill of autumn was the start of an unimaginable journey. With two battered suitcases and a notebook filled with mathematical proofs, I realized my entire life was beginning anew.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-09-03T14:15:00Z',
    mbrStoryTypeCd: 'sbMbrStryEducation',
    authorMbrId: 'm3',
    authorName: 'Priya Chandrasekaran',
    authorLocation: 'Chicago, IL',
    authorAvatarUrl: '/assets/avatars/default_avatar_female_2.jpg',
    authorInitials: 'PC',
    connectionGrpName: 'Colleagues',
    isConnection: true
  },
  {
    mbrStoryId: 'feed_st_3',
    mbrStoryTitle: 'Thirty Years of Red Ink and Fresh Chalk',
    mbrStoryContent: 'Teaching literature wasn’t just a career; it was a daily invitation to help young minds discover empathy through stories. Watching a hesitant reader suddenly unlock a classic book remains the greatest reward of my working life in Portland.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-09-02T10:00:00Z',
    mbrStoryTypeCd: 'sbMbrStryEmployment',
    authorMbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
    authorName: 'Eleanor Hartwell',
    authorLocation: 'Portland, OR',
    authorAvatarUrl: '/assets/avatars/default_avatar_female_1.jpg',
    authorInitials: 'EH',
    connectionGrpName: 'Family',
    isConnection: true
  },
  {
    mbrStoryId: 'feed_st_pub_1',
    mbrStoryTitle: 'Voices from the Columbia River Basin',
    mbrStoryContent: 'The river has a rhythm that dictates everything in the Pacific Northwest basin. From the spring salmon runs to the late summer fires across the timber ridges, our lives were indelibly tied to the water currents and valley winds.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-09-01T15:10:00Z',
    mbrStoryTypeCd: 'sbMbrStryResidence',
    authorMbrId: 'm5',
    authorName: 'David Miller',
    authorLocation: 'Vancouver, WA',
    authorAvatarUrl: '/assets/avatars/default_avatar_male_3.jpg',
    authorInitials: 'DM',
    connectionGrpName: 'Public',
    isConnection: false
  },
  {
    mbrStoryId: 'feed_st_4',
    mbrStoryTitle: 'The Calm of the Mainsail in Boston Harbor',
    mbrStoryContent: 'The wind caught the mainsail, and for a fleeting moment, we were completely weightless over the rolling Atlantic waters. My grandfather held the tiller with a quiet calm that taught me more about resilience than any textbook.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-09-01T09:45:00Z',
    mbrStoryTypeCd: 'sbMbrStryActivity',
    authorMbrId: 'm4',
    authorName: 'Thomas Wakefield',
    authorLocation: 'Boston, MA',
    authorAvatarUrl: '/assets/avatars/default_avatar_male_2.jpg',
    authorInitials: 'TW',
    connectionGrpName: 'Family',
    isConnection: true
  },
  {
    mbrStoryId: 'feed_st_5',
    mbrStoryTitle: 'Writing Whispers of the Coast',
    mbrStoryContent: 'Receiving recognition for biography writing was never something I anticipated when I sat down at my kitchen table in Sellwood. I simply wanted to preserve the voices of harbor workers and maritime elders whose stories were slipping away.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-08-30T16:20:00Z',
    mbrStoryTypeCd: 'sbMbrStryAchievement',
    authorMbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
    authorName: 'Eleanor Hartwell',
    authorLocation: 'Portland, OR',
    authorAvatarUrl: '/assets/avatars/default_avatar_female_1.jpg',
    authorInitials: 'EH',
    connectionGrpName: 'Family',
    isConnection: true
  },
  {
    mbrStoryId: 'feed_st_6',
    mbrStoryTitle: 'First Performance at the French Quarter Festival',
    mbrStoryContent: 'Stepping onto the stage at Jackson Square with my horn trembling in my hands, I saw the crowd gathering along the iron fences. The moment the drummer hit the downbeat, all hesitation evaporated into pure syncopation.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-08-28T12:00:00Z',
    mbrStoryTypeCd: 'sbMbrStryAchievement',
    authorMbrId: 'm2',
    authorName: 'Marcus Delacroix',
    authorLocation: 'New Orleans, LA',
    authorAvatarUrl: '/assets/avatars/default_avatar_male_1.jpg',
    authorInitials: 'MD',
    connectionGrpName: 'Friends',
    isConnection: true
  },
  {
    mbrStoryId: 'feed_st_pub_2',
    mbrStoryTitle: 'Stargazing at Joshua Tree National Park',
    mbrStoryContent: 'Under the inky desert canopy where the Milky Way stretches unbroken from horizon to horizon, time feels both ancient and immediate. Camping beneath the silhouettes of the Joshua trees offered a silence I had not experienced in decades.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-08-26T21:00:00Z',
    mbrStoryTypeCd: 'sbMbrStryActivity',
    authorMbrId: 'm6',
    authorName: 'Clara Vance',
    authorLocation: 'Palm Springs, CA',
    authorAvatarUrl: '/assets/avatars/default_avatar_female_3.jpg',
    authorInitials: 'CV',
    connectionGrpName: 'Public',
    isConnection: false
  },
  {
    mbrStoryId: 'feed_st_7',
    mbrStoryTitle: 'Plein Air Painting in the Willamette Valley',
    mbrStoryContent: 'When I retired from full-time teaching, I picked up watercolor brushes and easel. Capturing the shifting early morning light over Oregon hop fields became my weekend meditation and an enduring way of observing nature.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-08-25T11:30:00Z',
    mbrStoryTypeCd: 'sbMbrStryActivity',
    authorMbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
    authorName: 'Eleanor Hartwell',
    authorLocation: 'Portland, OR',
    authorAvatarUrl: '/assets/avatars/default_avatar_female_1.jpg',
    authorInitials: 'EH',
    connectionGrpName: 'Family',
    isConnection: true
  },
  {
    mbrStoryId: 'feed_st_8',
    mbrStoryTitle: 'Building the Data Science Lab in Chicago',
    mbrStoryContent: 'Our initial university research group began in a windowless basement with three surplus computers and endless thermoses of chai. Five years later, that small team published seminal research on distributed network architectures.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-08-20T15:10:00Z',
    mbrStoryTypeCd: 'sbMbrStryAchievement',
    authorMbrId: 'm3',
    authorName: 'Priya Chandrasekaran',
    authorLocation: 'Chicago, IL',
    authorAvatarUrl: '/assets/avatars/default_avatar_female_2.jpg',
    authorInitials: 'PC',
    connectionGrpName: 'Colleagues',
    isConnection: true
  },
  {
    mbrStoryId: 'feed_st_9',
    mbrStoryTitle: 'The Old Cedar House by the Salt Marsh',
    mbrStoryContent: 'Our childhood home in Coos Bay sat perched on stilts above the salt marsh. High tide meant the ocean water tapped softly against the cedar floorboards below our beds, whispering secrets of distant Pacific currents.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-08-15T08:20:00Z',
    mbrStoryTypeCd: 'sbMbrStryResidence',
    authorMbrId: 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
    authorName: 'Eleanor Hartwell',
    authorLocation: 'Portland, OR',
    authorAvatarUrl: '/assets/avatars/default_avatar_female_1.jpg',
    authorInitials: 'EH',
    connectionGrpName: 'Family',
    isConnection: true
  },
  {
    mbrStoryId: 'feed_st_10',
    mbrStoryTitle: 'Restoring the 1958 Wooden Dory',
    mbrStoryContent: 'Finding the hull covered in moss behind an old boatyard in Marblehead seemed like folly to everyone else. Over eighteen months of sanding oak ribs and sealing teak planks, we brought a classic craft back to the water.',
    mbrStoryPublishStatusCd: 'Published',
    mbrStoryPublishedDate: '2026-08-10T14:40:00Z',
    mbrStoryTypeCd: 'sbMbrStryActivity',
    authorMbrId: 'm4',
    authorName: 'Thomas Wakefield',
    authorLocation: 'Boston, MA',
    authorAvatarUrl: '/assets/avatars/default_avatar_male_2.jpg',
    authorInitials: 'TW',
    connectionGrpName: 'Family',
    isConnection: true
  }
];

function getSyncViewerId(): string {
  try {
    const storedMbr = sessionStorage.getItem('sb_current_mbr');
    if (storedMbr) {
      const parsed = JSON.parse(storedMbr);
      if (parsed?.mbrId) return parsed.mbrId;
    }
  } catch {}
  return 'e20986fa-0fb9-4081-ae5d-35bc8f504df0';
}

function getFeedCacheKey(isSandbox: boolean, viewerId?: string | null): string {
  const id = viewerId || getSyncViewerId();
  return `sb_cached_feed_stories_${isSandbox ? 'sbx' : 'live'}_${id}`;
}

function computeStoryPublishedTs(s: any): number {
  if (typeof s?.publishedTs === 'number') return s.publishedTs;
  const raw = s?.mbrStoryPublishDt || s?.mbrStoryPublishedDate || s?.mbrStoryCreatedAt || 0;
  if (!raw) return 0;
  const t = new Date(raw).getTime();
  return isNaN(t) ? 0 : t;
}

export default function SbMbrStoryFeedPageFeature({
  isSandbox = true,
  onClickReadStory,
  onClickViewAuthor,
  onClickAuthorPage
}: SbMbrStoryFeedPageFeatureProps) {
  const initialCachedStoriesRef = useRef<FeedStoryItem[] | null>(null);
  if (initialCachedStoriesRef.current === null) {
    let parsedStories: FeedStoryItem[] = [];
    try {
      const cached = sessionStorage.getItem(getFeedCacheKey(isSandbox));
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) parsedStories = parsed;
      }
    } catch {}
    initialCachedStoriesRef.current = parsedStories;
  }

  const [allStories, setAllStories] = useState<FeedStoryItem[]>(() => initialCachedStoriesRef.current || []);
  const [visibleCount, setVisibleCount] = useState<number>(() => {
    try {
      const savedCount = sessionStorage.getItem('sb_feed_visible_count');
      if (savedCount) {
        const parsed = parseInt(savedCount, 10);
        if (!isNaN(parsed) && parsed >= PAGE_SIZE) return parsed;
      }
    } catch {}
    return PAGE_SIZE;
  });
  const visibleCountRef = useRef(visibleCount);
  visibleCountRef.current = visibleCount;

  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  const [readStoryIds, setReadStoryIds] = useState<Set<string>>(() => {
    try {
      const raw = sessionStorage.getItem('sb_read_stories');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {}
    return new Set();
  });
  const [readFilterMode, setReadFilterMode] = useState<ReadFilterMode>(() => {
    try {
      const saved = localStorage.getItem('sb_feed_read_mode') || sessionStorage.getItem('sb_feed_read_mode');
      if (saved === 'move_to_end' || saved === 'hide' || saved === 'all') {
        return saved as ReadFilterMode;
      }
    } catch {}
    return 'move_to_end'; // Default as requested: read stories moved to end
  });

  const [pinnedReturnStoryId, setPinnedReturnStoryId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('sb_feed_pin_unread_story_id');
    } catch {
      return null;
    }
  });
  const hasRestoredScrollRef = useRef(false);

  const handleReadFilterModeChange = useCallback((mode: ReadFilterMode) => {
    setReadFilterMode(mode);
    setPinnedReturnStoryId(null);
    try {
      localStorage.setItem('sb_feed_read_mode', mode);
      sessionStorage.setItem('sb_feed_read_mode', mode);
      sessionStorage.removeItem('sb_feed_return_story_id');
      sessionStorage.removeItem('sb_feed_pin_unread_story_id');
    } catch {}
  }, []);
  const [loading, setLoading] = useState<boolean>(() => (initialCachedStoriesRef.current?.length || 0) === 0);
  const [loadingMore] = useState<boolean>(false);
  const [connectedCirclesCount, setConnectedCirclesCount] = useState<number>(0);
  const [viewerMbrId, setViewerMbrId] = useState<string | null>(null);
  const { requestAutoTour } = useCoachMarks();

  useEffect(() => {
    return requestAutoTour('feed_tour', {
      delayMs: 900,
      blocked: loading
    });
  }, [requestAutoTour, loading]);

  // Load connected member stories and enforce connection group access privileges
  useEffect(() => {
    let isCancelled = false;

    const loadFeed = async () => {
      // If we don't have cached stories yet, show loading skeleton
      if (allStories.length === 0) {
        setLoading(true);
      }
      try {
        // 1. Resolve logged-in viewer member ID
        let resolvedViewerId: string | null = null;
        const storedMbr = sessionStorage.getItem('sb_current_mbr');
        if (storedMbr) {
          try {
            const parsed = JSON.parse(storedMbr);
            if (parsed.mbrId) resolvedViewerId = parsed.mbrId;
          } catch {}
        }
        if (!resolvedViewerId) {
          const userStr = sessionStorage.getItem('user');
          if (userStr) {
            try {
              const u = JSON.parse(userStr);
              if (u.user_id) {
                const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
                if (mbrProfile && mbrProfile.mbrId) resolvedViewerId = mbrProfile.mbrId;
              }
            } catch (e) {
              console.warn("Could not resolve member profile for story feed:", e);
            }
          }
        }

        if (!resolvedViewerId) {
          resolvedViewerId = 'e20986fa-0fb9-4081-ae5d-35bc8f504df0'; // Eleanor fallback
        }

        if (isCancelled) return;
        setViewerMbrId(resolvedViewerId);

        // Helper to evaluate permission codes
        const isPrivAllow = (val?: string) => {
          if (!val) return false;
          const upper = val.toUpperCase().trim();
          return upper === 'READ' || upper === 'WRITE' || upper === 'VIEW' || upper.includes('VIEW') || upper.includes('COMMENT') || upper === 'ALLOW';
        };

        // In Sandbox mode, we use rich mock feed stories filtered to other members
        if (isSandbox) {
          const sandboxStories = [...SANDBOX_FEED_STORIES];

          // Check if any additional sandbox stories were granted to this viewer via mbrStoryConnectionPrivs in sessionStorage
          try {
            for (let i = 0; i < sessionStorage.length; i++) {
              const key = sessionStorage.key(i);
              if (key && key.startsWith('sandbox_story_conn_privs_')) {
                const storyId = key.replace('sandbox_story_conn_privs_', '');
                const rawPrivs = sessionStorage.getItem(key);
                if (rawPrivs) {
                  const privList = JSON.parse(rawPrivs);
                  if (Array.isArray(privList)) {
                    const match = privList.find((p: any) => p.mbrConnectionMbrId === resolvedViewerId && isPrivAllow(p.privValueCd));
                    if (match && !sandboxStories.some(s => s.mbrStoryId === storyId)) {
                      const rawStory = sessionStorage.getItem(`sandbox_story_${storyId}`);
                      if (rawStory) {
                        const parsed = JSON.parse(rawStory);
                        sandboxStories.push({
                          mbrStoryId: parsed.mbrStoryId || storyId,
                          mbrStoryTitle: parsed.mbrStoryTitle || 'Directly Shared Story',
                          mbrStoryContent: parsed.mbrStoryContent || '',
                          mbrStoryPublishStatusCd: parsed.mbrStoryPublishStatusCd || 'Published',
                          mbrStoryPublishedDate: parsed.mbrStoryPublishedDate || parsed.mbrStoryCreatedAt || new Date().toISOString(),
                          mbrStoryTypeCd: parsed.mbrStoryTypeCd || 'Story Chapter',
                          authorMbrId: parsed.mbrMbrId || parsed.mbrId || 'author_connection',
                          authorName: 'Connected Member',
                          connectionGrpName: 'Direct Share',
                          isConnection: true,
                          isDirectShared: true
                        });
                      }
                    }
                  }
                }
              }
            }
          } catch {}

          // Exclude stories where author is the viewer themselves
          const filtered = sandboxStories
            .filter(s => s.authorMbrId !== resolvedViewerId)
            .map(s => ({ ...s, publishedTs: computeStoryPublishedTs(s) }));
          // Sort by published date descending
          const sorted = [...filtered].sort((a, b) => (b.publishedTs || 0) - (a.publishedTs || 0));

          // Distinct connection groups count
          const uniqueCircles = new Set(sorted.map(s => s.connectionGrpName).filter(Boolean)).size;

          if (!isCancelled) {
            setAllStories(sorted);
            setConnectedCirclesCount(uniqueCircles || 3);
            setVisibleCount(PAGE_SIZE);
            saveFeedCache(getFeedCacheKey(true, resolvedViewerId), sorted);
          }
          return;
        }

        // Live DB Mode:
        // Fast Path: Single pre-aggregated backend feed request (eliminates 11 table dumps + 2 waterfalls + 20 per-card requests)
        try {
          const feedResp = await taskApi.getMemberStoryFeed(resolvedViewerId, 200);
          if (feedResp && Array.isArray(feedResp.stories)) {
            if (isCancelled) return;

            const loadedReadSet = new Set<string>(
              Array.isArray(feedResp.readStoryIds) ? feedResp.readStoryIds : []
            );
            try {
              const raw = sessionStorage.getItem('sb_read_stories');
              if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                  parsed.forEach((id: string) => loadedReadSet.add(id));
                }
              }
            } catch {}
            setReadStoryIds(loadedReadSet);

            const hydratedStories: FeedStoryItem[] = feedResp.stories.map((s: any) => ({
              ...s,
              authorAvatarUrl: s.authorAvatarUrl ? resolveMediaUrl(s.authorAvatarUrl) : undefined,
              publishedTs: computeStoryPublishedTs(s)
            }));
            hydratedStories.sort((a, b) => (b.publishedTs || 0) - (a.publishedTs || 0));

            setAllStories(hydratedStories);
            setConnectedCirclesCount(feedResp.connectedCirclesCount || 0);
            setVisibleCount(PAGE_SIZE);
            saveFeedCache(getFeedCacheKey(false, resolvedViewerId), hydratedStories);
            return;
          }
        } catch (fastFeedErr) {
          console.warn('Fast feed endpoint unavailable, falling back to client-side feed assembly:', fastFeedErr);
        }

        // Fallback client-side assembly:
        const [
          viewerConns,
          authorConns,
          connectionGrps,
          topicsList,
          allDbStories,
          allMembers,
          allStoryPrivs,
          groupsGlobal,
          groupsCustom,
          connPrivsForViewer,
          memberStoryReads
        ] = await Promise.all([
          taskApi.getMemberConnections({ mbrId: resolvedViewerId }).catch(() => []),
          taskApi.getMemberConnections({ connectedMbrId: resolvedViewerId }).catch(() => []),
          taskApi.getMemberConnectionGrps().catch(() => []),
          taskApi.getTopics().catch(() => []),
          taskApi.getStories(undefined, 300).catch(() => []),
          taskApi.getMembers({ limit: 200 }).catch(() => []),
          taskApi.getMemberStoryGroupPrivs({ limit: 1000 }).catch(() => []),
          taskApi.getGroupsGlobal().catch(() => []),
          taskApi.getGroupsCustom(resolvedViewerId).catch(() => []),
          taskApi.getMemberStoryConnectionPrivs({ mbrConnectionMbrId: resolvedViewerId, limit: 1000 }).catch(() => []),
          taskApi.getMemberStoryReads(resolvedViewerId).catch(() => [])
        ]);

        if (isCancelled) return;

        // Populate read stories set from database and merge with sessionStorage
        const loadedReadSet = new Set<string>();
        if (Array.isArray(memberStoryReads)) {
          memberStoryReads.forEach((r: any) => {
            if (r.mbrStoryId) loadedReadSet.add(r.mbrStoryId);
          });
        }
        try {
          const raw = sessionStorage.getItem('sb_read_stories');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              parsed.forEach((id: string) => loadedReadSet.add(id));
            }
          }
        } catch {}
        setReadStoryIds(loadedReadSet);

        // Group Name Lookup Map
        const allGroups = [
          ...(groupsGlobal || []),
          ...(groupsCustom || []),
          { grpId: 'g1', grpName: 'Family' },
          { grpId: 'g2', grpName: 'Friends' },
          { grpId: 'g3', grpName: 'Colleagues' },
          { grpId: 'g4', grpName: 'Public' }
        ];
        const groupNameById = new Map<string, string>();
        for (const g of allGroups) {
          if (g.grpId && g.grpName) groupNameById.set(g.grpId, g.grpName);
        }

        // Identify all Public group IDs
        const publicGrpIds = new Set<string>();
        for (const g of allGroups) {
          if (g.grpName?.toLowerCase() === 'public' && g.grpId) {
            publicGrpIds.add(g.grpId);
          }
        }
        publicGrpIds.add('13efcbad-d840-44ad-9b50-d6d2218e5cac');
        publicGrpIds.add('g4');

        // Map connection ID -> list of assigned group IDs and names
        const grpsByConnId = new Map<string, Array<{ grpId: string; grpName: string }>>();
        for (const cg of (connectionGrps || [])) {
          if (cg.mbrConnectionId && cg.grpId) {
            const gName = groupNameById.get(cg.grpId) || 'Connected';
            const list = grpsByConnId.get(cg.mbrConnectionId) || [];
            list.push({ grpId: cg.grpId, grpName: gName });
            grpsByConnId.set(cg.mbrConnectionId, list);
          }
        }

        // Member Profile Lookup Map
        const memberById = new Map<string, any>();
        for (const m of (allMembers || [])) {
          if (m.mbrId) memberById.set(m.mbrId, m);
        }

        // Story Privileges grouped by story ID (from mbrStoryGroupPrivs)
        const privsByStoryId = new Map<string, any[]>();
        for (const p of (allStoryPrivs || [])) {
          if (p.mbrStoryId) {
            const list = privsByStoryId.get(p.mbrStoryId) || [];
            list.push(p);
            privsByStoryId.set(p.mbrStoryId, list);
          }
        }

        // Individual Member Connection Privileges (from mbrStoryConnectionPrivs)
        // where logged-in member ID is used as mbrConnectionMbrId
        const allowedConnPrivsByStoryId = new Map<string, any>();
        for (const cp of (connPrivsForViewer || [])) {
          if (cp.mbrStoryId && cp.mbrConnectionMbrId === resolvedViewerId && isPrivAllow(cp.privValueCd)) {
            allowedConnPrivsByStoryId.set(cp.mbrStoryId, cp);
          }
        }

        // Identify additional stories granted via mbrStoryConnectionPrivs that may not be in allDbStories
        const existingStoryIdSet = new Set((allDbStories || []).map((s: any) => s.mbrStoryId).filter(Boolean));
        const missingConnStoryIds = Array.from(allowedConnPrivsByStoryId.keys()).filter(id => !existingStoryIdSet.has(id));

        let extraConnStories: any[] = [];
        if (missingConnStoryIds.length > 0) {
          const fetched = await Promise.all(
            missingConnStoryIds.map(id => taskApi.getStoryById(id).catch(() => null))
          );
          extraConnStories = fetched.filter((s): s is any => Boolean(s && s.mbrStoryId));
        }

        // Combine DB stories with any extra stories fetched via mbrStoryConnectionPrivs (no duplicates)
        const combinedDbStories = [
          ...(allDbStories || []),
          ...extraConnStories
        ];

        // Fetch any authors not already present in memberById
        const missingAuthorIds = new Set<string>();
        for (const s of combinedDbStories) {
          const aId = s.mbrMbrId || s.mbrId;
          if (aId && !memberById.has(aId)) {
            missingAuthorIds.add(aId);
          }
        }
        if (missingAuthorIds.size > 0) {
          const fetchedAuthors = await Promise.all(
            Array.from(missingAuthorIds).map(id => taskApi.getMemberById(id).catch(() => null))
          );
          for (const m of fetchedAuthors) {
            if (m && m.mbrId) memberById.set(m.mbrId, m);
          }
        }

        // Fast Connection lookups between author and viewer
        // 1. Logged-in viewer's connections to other members (Viewer -> Author):
        const viewerConnsByTargetMbrId = new Map<string, any[]>();
        for (const c of (viewerConns || [])) {
          if (c.mbrId === resolvedViewerId && c.mbrConnectionMbrId) {
            const list = viewerConnsByTargetMbrId.get(c.mbrConnectionMbrId) || [];
            list.push(c);
            viewerConnsByTargetMbrId.set(c.mbrConnectionMbrId, list);
          }
        }

        // 2. Author's connections to the logged-in viewer (Author -> Viewer):
        const authorConnsByAuthorId = new Map<string, any[]>();
        for (const c of (authorConns || [])) {
          if (c.mbrId && c.mbrConnectionMbrId === resolvedViewerId) {
            const list = authorConnsByAuthorId.get(c.mbrId) || [];
            list.push(c);
            authorConnsByAuthorId.set(c.mbrId, list);
          }
        }

        // Helper to normalize topic codes
        const normalizeTopicKey = (typeCd?: string): string => {
          if (!typeCd) return '';
          const clean = typeCd.toLowerCase().replace('sbmbrstry', '').replace('mbrstry', '');
          if (clean === 'famly' || clean === 'family') return 'family';
          if (clean === 'residence' || clean === 'residencies') return 'residencies';
          if (clean === 'achievement' || clean === 'achievements') return 'achievements';
          if (clean === 'education') return 'education';
          if (clean === 'employment' || clean === 'career') return 'employment';
          if (clean === 'activity' || clean === 'activities' || clean === 'hobbies') return 'hobbies';
          return clean;
        };

        // 3. In-memory joins and access evaluation for all published stories from other authors
        const feedItems: FeedStoryItem[] = [];
        const seenStoryIds = new Set<string>();

        const candidateStories = (combinedDbStories || []).filter((s: any) => {
          const authorId = s.mbrMbrId || s.mbrId;
          const status = (s.mbrStoryPublishStatusCd || '').toLowerCase();
          return authorId && authorId !== resolvedViewerId && status === 'published';
        });

        for (const story of candidateStories) {
          if (!story.mbrStoryId || seenStoryIds.has(story.mbrStoryId)) continue;
          const authorId = story.mbrMbrId || story.mbrId;
          if (!authorId) continue;

          const mbrProfile = memberById.get(authorId);
          const authorName = mbrProfile ? `${mbrProfile.mbrFirstName || ''} ${mbrProfile.mbrLastName || ''}`.trim() || 'Member' : 'Member';
          const authorLocation = mbrProfile ? (mbrProfile.mbrLivesCityState || mbrProfile.mbrFromCityState || '') : '';
          const authorAvatarUrl = mbrProfile ? resolveMediaUrl(mbrProfile.mbrProfilePic) : undefined;
          const authorInitials = mbrProfile ? `${mbrProfile.mbrFirstName?.[0] || ''}${mbrProfile.mbrLastName?.[0] || ''}`.toUpperCase() || 'SB' : 'SB';

          // Get connections between author and viewer
          const viewerConnsList = viewerConnsByTargetMbrId.get(authorId) || [];
          const authorConnsList = authorConnsByAuthorId.get(authorId) || [];

          // Collect all assigned group IDs for access evaluation
          const accessGrpIds = new Set<string>();
          for (const conn of authorConnsList) {
            const grpList = grpsByConnId.get(conn.mbrConnectionId) || [];
            for (const g of grpList) {
              accessGrpIds.add(g.grpId);
            }
          }
          for (const conn of viewerConnsList) {
            const grpList = grpsByConnId.get(conn.mbrConnectionId) || [];
            for (const g of grpList) {
              accessGrpIds.add(g.grpId);
            }
          }

          const storyPrivs = story.mbrStoryId ? (privsByStoryId.get(story.mbrStoryId) || []) : [];

          let hasAccess = false;

          // 1. Check if viewer has access through assigned connection groups in mbrStoryGroupPrivs
          for (const grpId of accessGrpIds) {
            const priv = storyPrivs.find((p: any) => p.grpId === grpId);
            if (priv && isPrivAllow(priv.privValueCd)) {
              hasAccess = true;
              break;
            }
          }

          // 2. Check if the story has given access to the Public group in mbrStoryGroupPrivs
          if (!hasAccess) {
            const pubPriv = storyPrivs.find((p: any) => 
              publicGrpIds.has(p.grpId) || 
              (groupNameById.get(p.grpId)?.toLowerCase() === 'public')
            );
            if (pubPriv && isPrivAllow(pubPriv.privValueCd)) {
              hasAccess = true;
            }
          }

          // 3. Check if the story has granted direct access in mbrStoryConnectionPrivs
          const directConnPriv = allowedConnPrivsByStoryId.get(story.mbrStoryId);
          const hasDirectMemberPriv = Boolean(directConnPriv && isPrivAllow(directConnPriv.privValueCd));
          if (!hasAccess && hasDirectMemberPriv) {
            hasAccess = true;
          }

          // Skip if viewer does not have access
          if (!hasAccess) {
            continue;
          }

          // Mark story as seen so we never duplicate
          seenStoryIds.add(story.mbrStoryId);

          const isConnection = viewerConnsList.length > 0 || authorConnsList.length > 0 || hasDirectMemberPriv;

          // Determine connection group assigned by the logged-in viewer to the author
          const viewerAssignedGrps: Array<{ grpId: string; grpName: string }> = [];
          for (const conn of viewerConnsList) {
            const grpList = grpsByConnId.get(conn.mbrConnectionId) || [];
            for (const g of grpList) {
              viewerAssignedGrps.push(g);
            }
          }

          let displayedConnectionGrpName: string;
          if (viewerAssignedGrps.length > 0) {
            const namedGrp = viewerAssignedGrps.find(g => g.grpName && g.grpName.toLowerCase() !== 'connected');
            displayedConnectionGrpName = namedGrp ? namedGrp.grpName : viewerAssignedGrps[0].grpName;
          } else if (viewerConnsList.length > 0) {
            displayedConnectionGrpName = 'Connected';
          } else if (authorConnsList.length > 0) {
            const authorAssignedGrps: Array<{ grpId: string; grpName: string }> = [];
            for (const conn of authorConnsList) {
              const grpList = grpsByConnId.get(conn.mbrConnectionId) || [];
              for (const g of grpList) {
                authorAssignedGrps.push(g);
              }
            }
            const namedGrp = authorAssignedGrps.find(g => g.grpName && g.grpName.toLowerCase() !== 'connected');
            displayedConnectionGrpName = namedGrp ? namedGrp.grpName : (authorAssignedGrps[0]?.grpName || 'Connected');
          } else if (hasDirectMemberPriv) {
            displayedConnectionGrpName = 'Direct Share';
          } else {
            displayedConnectionGrpName = 'Public';
          }

          const normStoryTopic = normalizeTopicKey(story.mbrStoryTypeCd);
          const matchedTopic = (topicsList || []).find(t => 
            t.topicId === story.mbrStoryTypeCd || 
            normalizeTopicKey(t.topicName) === normStoryTopic
          );

          const item: FeedStoryItem = {
            mbrStoryId: story.mbrStoryId,
            mbrStoryTitle: story.mbrStoryTitle,
            mbrStoryContent: story.mbrStoryContent,
            mbrStoryPublishStatusCd: story.mbrStoryPublishStatusCd,
            mbrStoryPublishedDate: story.mbrStoryPublishedDate,
            mbrStoryCreatedAt: story.mbrStoryCreatedAt,
            mbrStoryUpdatedAt: story.mbrStoryUpdatedAt,
            mbrStoryTypeCd: matchedTopic?.topicName || story.mbrStoryTypeCd,
            mbrStoryTopicName: story.mbrStoryTopicName,
            mbrStoryLayoutCd: story.mbrStoryLayoutCd,
            mbrStoryHeaderPhotoUrl: story.mbrStoryHeaderPhotoUrl,
            mbrStoryHeaderPhotoCaption: story.mbrStoryHeaderPhotoCaption,
            mbrStoryHeaderPhotoStyleCd: story.mbrStoryHeaderPhotoStyleCd,
            mbrStoryAiVoiceFlag: Boolean(story.mbrStoryAiVoiceFlag),
            authorMbrId: authorId,
            authorName,
            authorLocation,
            authorAvatarUrl,
            authorInitials,
            connectionGrpName: displayedConnectionGrpName,
            isConnection,
            isDirectShared: hasDirectMemberPriv,
            publishedTs: computeStoryPublishedTs(story)
          };
          feedItems.push(item);
        }

        if (isCancelled) return;

        // Sort all feed items by published date descending
        const sortedFeed = feedItems.sort((a, b) => (b.publishedTs || 0) - (a.publishedTs || 0));

        const uniqueCircles = new Set(sortedFeed.map(s => s.connectionGrpName).filter(Boolean)).size;

        setAllStories(sortedFeed);
        setConnectedCirclesCount(uniqueCircles || 0);
        setVisibleCount(PAGE_SIZE);
        saveFeedCache(getFeedCacheKey(false, resolvedViewerId), sortedFeed);

      } catch (err) {
        console.error("Failed to load stories feed:", err);
        if (!isCancelled) {
          setAllStories([]);
          setConnectedCirclesCount(0);
          setVisibleCount(PAGE_SIZE);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    loadFeed();

    return () => {
      isCancelled = true;
    };
  }, [isSandbox]);

  // Restore scroll position & anchor to the story the user left from when returning to feed (StrictMode-safe)
  useEffect(() => {
    if (hasRestoredScrollRef.current || loading || allStories.length === 0) return;

    const savedScroll = sessionStorage.getItem('sb_feed_scroll_pos');
    const savedStoryId = sessionStorage.getItem('sb_feed_return_story_id');
    if (savedScroll === null && !savedStoryId) return;

    const top = savedScroll !== null ? parseInt(savedScroll, 10) : 0;
    let cancelled = false;
    let timer1: ReturnType<typeof setTimeout> | null = null;
    let timer2: ReturnType<typeof setTimeout> | null = null;

    const restorePosition = () => {
      if (cancelled) return;
      if (savedStoryId) {
        const el = document.querySelector<HTMLElement>(
          `[data-feed-story-id="${CSS.escape(savedStoryId)}"]`
        );
        if (el) {
          el.scrollIntoView({ behavior: 'instant', block: 'start' });
          return;
        }
      }
      if (!isNaN(top) && top > 0) {
        window.scrollTo({ top, left: 0, behavior: 'instant' });
      }
    };

    const rafId = requestAnimationFrame(() => {
      if (cancelled) return;
      restorePosition();
      hasRestoredScrollRef.current = true;
      try {
        sessionStorage.removeItem('sb_feed_scroll_pos');
        sessionStorage.removeItem('sb_feed_return_story_id');
        sessionStorage.removeItem('sb_feed_pin_unread_story_id');
      } catch {}
      timer1 = setTimeout(restorePosition, 200);
      timer2 = setTimeout(restorePosition, 480);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (timer1) clearTimeout(timer1);
      if (timer2) clearTimeout(timer2);
    };
  }, [loading, allStories.length]);

  const [enableStoryPublicPrivs, setEnableStoryPublicPrivs] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    const loadPublicPrivConfig = async () => {
      if (isSandbox) {
        try {
          const raw = sessionStorage.getItem('sb_sandbox_sys_configs');
          if (raw) {
            const list = JSON.parse(raw);
            if (Array.isArray(list)) {
              const found = list.find(
                (c: any) => (c?.configTag || '').toUpperCase() === 'ENABLE_STORY_PUBLIC_PRIVS'
              );
              if (!cancelled && found) {
                setEnableStoryPublicPrivs(String(found.configValue).trim().toLowerCase() === 'true');
                return;
              }
            }
          }
        } catch {}
        if (!cancelled) setEnableStoryPublicPrivs(false);
        return;
      }

      try {
        const cfg = await sysConfigApi.getSysConfigByTag('ENABLE_STORY_PUBLIC_PRIVS');
        if (!cancelled) {
          setEnableStoryPublicPrivs(String(cfg?.configValue ?? 'false').trim().toLowerCase() === 'true');
        }
      } catch {
        if (!cancelled) setEnableStoryPublicPrivs(false);
      }
    };

    void loadPublicPrivConfig();
    return () => {
      cancelled = true;
    };
  }, [isSandbox]);

  const [connectionsOnly, setConnectionsOnly] = useState<boolean>(() => {
    try {
      const stored = sessionStorage.getItem('sb_feed_connections_only');
      return stored !== null ? stored === 'true' : true;
    } catch {
      return true;
    }
  });

  // When ENABLE_STORY_PUBLIC_PRIVS is false, always retrieve stories from connections only
  const effectiveConnectionsOnly = !enableStoryPublicPrivs ? true : connectionsOnly;

  const handleToggleConnectionsOnly = useCallback((val: boolean) => {
    setConnectionsOnly(val);
    try {
      sessionStorage.setItem('sb_feed_connections_only', val ? 'true' : 'false');
    } catch {}
  }, []);

  // Filtered and sorted stories based on connectionsOnly toggle and readFilterMode
  const { filteredStories, totalReadCount, hiddenReadCount } = useMemo(() => {
    const baseList = effectiveConnectionsOnly
      ? allStories.filter(story => {
          if (typeof story.isConnection === 'boolean') {
            return story.isConnection;
          }
          return story.connectionGrpName && story.connectionGrpName.toLowerCase() !== 'public';
        })
      : allStories;

    const readCount = baseList.filter(s => readStoryIds.has(s.mbrStoryId)).length;

    if (readFilterMode === 'hide') {
      const unreadList = baseList.filter(
        story => !readStoryIds.has(story.mbrStoryId) || story.mbrStoryId === pinnedReturnStoryId
      );
      return {
        filteredStories: unreadList,
        totalReadCount: readCount,
        hiddenReadCount: readCount
      };
    }

    if (readFilterMode === 'move_to_end') {
      // Place unread stories first, and read stories at the end (User default).
      // Keep the story the user just returned from in its original unread position so the feed doesn't jump.
      const sorted = [...baseList].sort((a, b) => {
        const aRead = readStoryIds.has(a.mbrStoryId) && a.mbrStoryId !== pinnedReturnStoryId ? 1 : 0;
        const bRead = readStoryIds.has(b.mbrStoryId) && b.mbrStoryId !== pinnedReturnStoryId ? 1 : 0;
        if (aRead !== bRead) {
          return aRead - bRead; // 0 (unread) before 1 (read)
        }
        // Preserve chronological sort (newest published first)
        return computeStoryPublishedTs(b) - computeStoryPublishedTs(a);
      });

      return {
        filteredStories: sorted,
        totalReadCount: readCount,
        hiddenReadCount: 0
      };
    }

    // 'all': Default chronological order
    return {
      filteredStories: baseList,
      totalReadCount: readCount,
      hiddenReadCount: 0
    };
  }, [allStories, effectiveConnectionsOnly, readStoryIds, readFilterMode, pinnedReturnStoryId]);

  // Sliced top stories based on visibleCount
  const visibleStories = useMemo(() => {
    return filteredStories.slice(0, visibleCount);
  }, [filteredStories, visibleCount]);

  const hasMore = visibleCount < filteredStories.length;

  // Handle loading next 5 stories (instant in-memory slice, no artificial 300ms delay)
  const handleLoadMore = useCallback(() => {
    if (loading || !hasMore) return;
    setVisibleCount(prev => {
      const next = Math.min(prev + PAGE_SIZE, filteredStories.length);
      try {
        sessionStorage.setItem('sb_feed_visible_count', next.toString());
      } catch {}
      return next;
    });
  }, [loading, hasMore, filteredStories.length]);

  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  // Infinite scroll via IntersectionObserver (avoids layout-thrashing scrollHeight reads)
  useEffect(() => {
    if (loading || !hasMore) return;
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [handleLoadMore, loading, hasMore]);

  // Handle clicking to read story with scroll position saving and persistent read marking
  const handleReadStory = useCallback((storyId: string, memberId: string) => {
    try {
      const wasUnread = !readStoryIds.has(storyId);
      sessionStorage.setItem('sb_feed_scroll_pos', window.scrollY.toString());
      sessionStorage.setItem('sb_feed_visible_count', visibleCountRef.current.toString());
      sessionStorage.setItem('sb_feed_return_story_id', storyId);
      if (wasUnread) {
        sessionStorage.setItem('sb_feed_pin_unread_story_id', storyId);
      } else {
        sessionStorage.removeItem('sb_feed_pin_unread_story_id');
      }
      const raw = sessionStorage.getItem('sb_read_stories');
      const list: string[] = raw ? JSON.parse(raw) : [];
      if (!list.includes(storyId)) {
        list.push(storyId);
        sessionStorage.setItem('sb_read_stories', JSON.stringify(list));
      }
      setReadStoryIds(prev => new Set(prev).add(storyId));
    } catch {}

    // Record persistent story read in Live DB mode
    if (!isSandbox && viewerMbrId) {
      taskApi.recordStoryRead({ mbrStoryId: storyId, mbrId: viewerMbrId }).catch(err => {
        console.warn('Could not record story read in feed:', err);
      });
    }

    onClickReadStory?.(storyId, memberId);
  }, [isSandbox, viewerMbrId, readStoryIds, onClickReadStory]);

  return (
    <div className="w-full relative">
      <PageSeo
        title="Member Stories Feed — BackStory"
        description="Discover published life stories, memoirs, and shared history from your trusted circle of connections."
      />

      {/* 3-Column Responsive Grid Structure */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 max-w-7xl w-full mx-auto items-start">
        
        {/* Left Column Section: Header & Feed Info (Desktop only) */}
        {isDesktop && (
          <div className="lg:col-span-3">
            <LeftColumn
              totalStoriesCount={filteredStories.length}
              connectionsCount={connectedCirclesCount}
              onClickAuthorPage={onClickAuthorPage}
            />
          </div>
        )}

        {/* Center Column Section: Stories Feed */}
        <div className="lg:col-span-6 p-1 lg:p-0 rounded-3xl">
          <CenterColumn
            stories={visibleStories}
            loading={loading}
            loadingMore={loadingMore}
            hasMore={hasMore}
            isDesktop={isDesktop}
            loadMoreSentinelRef={loadMoreSentinelRef}
            readStoryIds={readStoryIds}
            connectionsOnly={effectiveConnectionsOnly}
            setConnectionsOnly={handleToggleConnectionsOnly}
            showConnectionsOnlyFilter={enableStoryPublicPrivs}
            readFilterMode={readFilterMode}
            onReadFilterModeChange={handleReadFilterModeChange}
            hiddenReadCount={hiddenReadCount}
            totalReadCount={totalReadCount}
            onLoadMore={handleLoadMore}
            onClickReadStory={handleReadStory}
            onClickViewAuthor={onClickViewAuthor}
          />
        </div>

        {/* Right Column Section: Sponsors Panel */}
        <div className="lg:col-span-3">
          <RightColumn />
        </div>

      </div>

      <AdminComponentTag name="SbMbrStoryFeedPageFeature" />
    </div>
  );
}

export { SbMbrStoryFeedPageFeature as MbrStoryFeedPageFeature };
