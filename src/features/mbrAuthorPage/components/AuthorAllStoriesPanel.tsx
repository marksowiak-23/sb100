/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useDeferredValue } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Globe,
  FileEdit,
  Eye,
  ChevronRight,
  ChevronDown,
  Image as ImageIcon,
  Mic,
  Loader2,
  Plus,
  X,
  Sparkles,
  Lightbulb,
} from 'lucide-react';
import { taskApi, mbrStoryStatApi, MbrStory, Topic, TopicSpark, Cd } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import SparkQuestionModal from './SparkQuestionModal';

const DEFAULT_TOPIC_CATEGORIES: Array<{ cdValue: string; cdLabel: string; cdSortOrder: number }> = [
  { cdValue: 'PPL', cdLabel: 'People and Relationships', cdSortOrder: 1 },
  { cdValue: 'PP', cdLabel: 'Places, Path, & Journeys', cdSortOrder: 2 },
  { cdValue: 'MB', cdLabel: 'Milestones & Beliefs', cdSortOrder: 3 },
  { cdValue: 'CAR', cdLabel: 'Growth, Career & Education', cdSortOrder: 4 },
  { cdValue: 'EL', cdLabel: 'Daily Life & Leisure', cdSortOrder: 5 },
  { cdValue: 'CME', cdLabel: 'Culture, Media & the Era', cdSortOrder: 6 },
  { cdValue: 'LSM', cdLabel: 'Life Stages & Milestones', cdSortOrder: 7 },
  { cdValue: 'OTHER', cdLabel: 'Other', cdSortOrder: 8 },
];

export interface AuthorAllStoriesPanelProps {
  isSandbox?: boolean;
  dbTopics?: Topic[];
}

type SortField = 'topic' | 'title' | 'views' | 'date' | 'status';
type SortDir = 'asc' | 'desc';
type StatusFilter = 'all' | 'published' | 'draft';

const INITIAL_VISIBLE_ROWS = 15;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveStoredMemberId(): string | null {
  try {
    const keys = ['sb_current_mbr', 'mbr', 'sandbox_mbr'];
    for (const k of keys) {
      const raw = sessionStorage.getItem(k);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.mbrId && UUID_RE.test(parsed.mbrId)) return parsed.mbrId;
      }
    }
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      const u = JSON.parse(userStr);
      if (u?.mbr_id && UUID_RE.test(u.mbr_id)) return u.mbr_id;
    }
  } catch {}
  return null;
}

function formatShortDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr.split('T')[0] || '—';
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${mm}/${dd}/${yy}`;
}

function AuthorAllStoriesPanel({
  isSandbox = false,
  dbTopics = [],
}: AuthorAllStoriesPanelProps) {
  const [stories, setStories] = useState<MbrStory[]>([]);
  const [topics, setTopics] = useState<Topic[]>(dbTopics);
  const [topicCategories, setTopicCategories] = useState<Partial<Cd>[]>(DEFAULT_TOPIC_CATEGORIES);
  const [customTopicsMap, setCustomTopicsMap] = useState<Record<string, string>>({});
  const [viewsByStoryId, setViewsByStoryId] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [isAddStoryModalOpen, setIsAddStoryModalOpen] = useState<boolean>(false);
  const [isSparkModalOpen, setIsSparkModalOpen] = useState<boolean>(false);
  const [topicSearchQuery, setTopicSearchQuery] = useState<string>('');
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (dbTopics.length > 0) {
      setTopics(dbTopics);
    }
  }, [dbTopics]);

  useEffect(() => {
    let isMounted = true;

    const loadStories = async () => {
      try {
        let mbrId = resolveStoredMemberId();
        if (!mbrId && !isSandbox) {
          try {
            const userStr = sessionStorage.getItem('user');
            if (userStr) {
              const u = JSON.parse(userStr);
              const uid = u?.user_id || u?.id;
              if (uid) {
                const profile = await taskApi.getMemberByUserId(uid).catch(() => null);
                if (profile?.mbrId) mbrId = profile.mbrId;
              }
            }
          } catch {}
        }

        if (!mbrId) {
          if (isMounted) {
            setStories([]);
            setLoading(false);
          }
          return;
        }

        // Hydrate immediately from SWR cache if available
        const cacheKey = `sb_author_index_stories_cache_${mbrId}`;
        if (!isSandbox) {
          try {
            const cachedRaw = sessionStorage.getItem(cacheKey);
            if (cachedRaw) {
              const cached = JSON.parse(cachedRaw);
              if (
                cached &&
                typeof cached.ts === 'number' &&
                Date.now() - cached.ts < 60_000 &&
                Array.isArray(cached.stories)
              ) {
                if (isMounted) {
                  setStories(cached.stories);
                  setLoading(false);
                }
              }
            }
          } catch {}
        }

        if (isSandbox) {
          const sandboxRaw =
            sessionStorage.getItem(`sb_sandbox_stories_${mbrId}`) ||
            sessionStorage.getItem('sb_sandbox_stories');
          const parsed: MbrStory[] = sandboxRaw ? JSON.parse(sandboxRaw) : [];
          if (isMounted) {
            setStories(Array.isArray(parsed) ? parsed : []);
            setLoading(false);
          }
          return;
        }

        const [fetchedStories, fetchedTopics, fetchedCustomTopics, fetchedStoryStats, fetchedCds] = await Promise.all([
          taskApi.getStories(mbrId).catch(() => []),
          dbTopics.length > 0 ? Promise.resolve(dbTopics) : taskApi.getTopics().catch(() => []),
          taskApi.getCustomTopics(mbrId).catch(() => []),
          mbrStoryStatApi.getMemberStoryStatsByMbrId(mbrId).catch(() => []),
          taskApi.getCds('topicCategoryCd').catch(() => []),
        ]);

        if (!isMounted) return;

        const list = Array.isArray(fetchedStories) ? fetchedStories : [];
        setStories(list);
        if (Array.isArray(fetchedTopics) && fetchedTopics.length > 0) {
          setTopics(fetchedTopics);
        }
        if (Array.isArray(fetchedCds) && fetchedCds.length > 0) {
          setTopicCategories(fetchedCds);
        }

        const cMap: Record<string, string> = {};
        if (Array.isArray(fetchedCustomTopics)) {
          fetchedCustomTopics.forEach((ct: any) => {
            const id = ct.topicCustomId || ct.mbrCustomTopicId;
            if (id && ct.topicCustomName) {
              cMap[id] = ct.topicCustomName;
            }
          });
        }
        setCustomTopicsMap(cMap);

        const vMap: Record<string, number> = {};
        if (Array.isArray(fetchedStoryStats)) {
          fetchedStoryStats.forEach((st) => {
            if (st?.mbrStoryId) {
              vMap[st.mbrStoryId] = Number(st.mbrStoryStatViewedCnt || 0);
            }
          });
        }
        setViewsByStoryId(vMap);

        try {
          sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), stories: list }));
        } catch {}
      } catch (err) {
        console.warn('Could not load member stories in AuthorAllStoriesPanel:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadStories();

    const handleRefresh = () => {
      loadStories();
    };
    window.addEventListener('stories-updated', handleRefresh);
    window.addEventListener('story-published', handleRefresh);
    return () => {
      isMounted = false;
      window.removeEventListener('stories-updated', handleRefresh);
      window.removeEventListener('story-published', handleRefresh);
    };
  }, [isSandbox, dbTopics.length]);

  const topicById = useMemo(() => {
    const map = new Map<string, Topic>();
    topics.forEach((t) => {
      if (t.topicId) map.set(t.topicId, t);
    });
    return map;
  }, [topics]);

  // Enrich primary stories (exclude subordinate revision draft copies of published stories)
  const enrichedStories = useMemo(() => {
    return stories
      .filter((s) => !(s as any).mbrStoryOriginalId)
      .map((s) => {
        const matchedTopic = s.topicId ? topicById.get(s.topicId) : undefined;
        const customName =
          s.mbrStorySubordinateId && customTopicsMap[s.mbrStorySubordinateId]
            ? customTopicsMap[s.mbrStorySubordinateId]
            : undefined;
        const topicLabel =
          customName ||
          matchedTopic?.topicFullName ||
          matchedTopic?.topicName ||
          (s as any).mbrStoryTopicName ||
          'Other';
        const navSection = matchedTopic?.topicName || matchedTopic?.topicFullName || 'Other';

        const statusRaw = String(s.mbrStoryPublishStatusCd || 'DRAFT').trim().toUpperCase();
        const isPublished = statusRaw === 'PUBLISHED';
        const effectiveDate =
          (isPublished ? (s as any).mbrStoryPublishedDate : null) ||
          s.mbrStoryUpdatedAt ||
          s.mbrStoryCreatedAt ||
          '';
        const effectiveTs = effectiveDate ? new Date(effectiveDate).getTime() || 0 : 0;

        return {
          story: s,
          topicLabel,
          navSection,
          title: (s.mbrStoryTitle || 'Untitled Story').trim(),
          isPublished,
          statusLabel: isPublished ? 'Published' : 'Draft',
          effectiveDate,
          effectiveTs,
          views: viewsByStoryId[s.mbrStoryId] ?? 0,
          hasPhoto: Boolean((s as any).mbrStoryHeaderPhotoUrl),
          hasAudio: Boolean((s as any).mbrStoryAudioUrl || (s as any).mbrStoryAudioPath),
        };
      });
  }, [stories, topicById, customTopicsMap, viewsByStoryId]);

  const counts = useMemo(() => {
    let published = 0;
    let draft = 0;
    enrichedStories.forEach((item) => {
      if (item.isPublished) published += 1;
      else draft += 1;
    });
    return { total: enrichedStories.length, published, draft };
  }, [enrichedStories]);

  const filteredAndSorted = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const list = enrichedStories.filter((item) => {
      if (statusFilter === 'published' && !item.isPublished) return false;
      if (statusFilter === 'draft' && item.isPublished) return false;
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.topicLabel.toLowerCase().includes(q) ||
          item.statusLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'topic') {
        cmp = a.topicLabel.localeCompare(b.topicLabel);
      } else if (sortField === 'title') {
        cmp = a.title.localeCompare(b.title);
      } else if (sortField === 'views') {
        cmp = a.views - b.views;
      } else if (sortField === 'status') {
        cmp = a.statusLabel.localeCompare(b.statusLabel);
      } else {
        cmp = a.effectiveTs - b.effectiveTs;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [enrichedStories, deferredSearch, statusFilter, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'date' || field === 'views' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 opacity-40 shrink-0" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
    ) : (
      <ArrowDown className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
    );
  };

  const handleOpenStory = (navSection: string, storyId: string) => {
    try {
      sessionStorage.removeItem('sb_pending_create_new_story');
      sessionStorage.removeItem('sb_pending_edit_story_id');
      sessionStorage.setItem('sb_pending_open_story_id', storyId);
    } catch {}
    window.dispatchEvent(
      new CustomEvent('author-navigate-section', {
        detail: { section: navSection },
      })
    );
  };

  // Story counts per topicId for the Add Story Topic Picker modal
  const storyCountByTopicId = useMemo(() => {
    const map = new Map<string, number>();
    enrichedStories.forEach((item) => {
      const tid = item.story.topicId;
      if (tid) {
        map.set(tid, (map.get(tid) || 0) + 1);
      }
    });
    return map;
  }, [enrichedStories]);

  // Grouped topics (excluding Profile) for the Add Story Topic Picker dialog
  const groupedTopicSections = useMemo(() => {
    const q = topicSearchQuery.trim().toLowerCase();
    const sortedCats = [...topicCategories].sort(
      (a, b) => (a.cdSortOrder ?? 99) - (b.cdSortOrder ?? 99)
    );
    const byCat = new Map<string, Topic[]>();
    topics.forEach((t) => {
      const nameLower = (t.topicName || '').trim().toLowerCase();
      if (!nameLower || nameLower === 'profile') return;
      if (q) {
        const fullLower = (t.topicFullName || '').toLowerCase();
        if (!nameLower.includes(q) && !fullLower.includes(q)) return;
      }
      const catCode = ((t as any).topicCategoryCd || 'OTHER').toUpperCase();
      if (!byCat.has(catCode)) byCat.set(catCode, []);
      byCat.get(catCode)!.push(t);
    });

    const sections: Array<{ catCode: string; catLabel: string; items: Topic[] }> = [];
    sortedCats.forEach((cat) => {
      const code = (cat.cdValue || '').toUpperCase();
      const items = byCat.get(code);
      if (items && items.length > 0) {
        items.sort((a, b) => ((a as any).topicSortOrder ?? 99) - ((b as any).topicSortOrder ?? 99));
        sections.push({
          catCode: code,
          catLabel: cat.cdLabel || cat.cdValue || 'Topics',
          items,
        });
        byCat.delete(code);
      }
    });
    byCat.forEach((items, code) => {
      if (items.length > 0) {
        items.sort((a, b) => ((a as any).topicSortOrder ?? 99) - ((b as any).topicSortOrder ?? 99));
        sections.push({ catCode: code, catLabel: code, items });
      }
    });
    return sections;
  }, [topics, topicCategories, topicSearchQuery]);

  const handleSelectTopicForNewStory = (topic: Topic) => {
    const topicKey = topic.topicName || topic.topicFullName || topic.topicId;
    try {
      sessionStorage.removeItem('sb_pending_edit_story_id');
      sessionStorage.setItem(
        'sb_pending_create_new_story',
        JSON.stringify({ topicId: topic.topicId, topicName: topicKey, ts: Date.now() })
      );
    } catch {}
    setIsAddStoryModalOpen(false);
    setTopicSearchQuery('');
    window.dispatchEvent(
      new CustomEvent('author-navigate-section', {
        detail: { section: topicKey },
      })
    );
  };

  const handleSelectSparkIdea = (ideaQuestion: string, spark?: TopicSpark) => {
    setIsSparkModalOpen(false);
    const matchedTopic =
      (spark?.topicId
        ? topics.find((t) => t.topicId === spark.topicId)
        : undefined) ||
      topics.find((t) => t.topicId === 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e') ||
      topics.find((t) => (t.topicName || '').toLowerCase().includes('question spark'));

    const targetTopicId = spark?.topicId || matchedTopic?.topicId || 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e';
    const targetSection = matchedTopic?.topicName || matchedTopic?.topicFullName || 'Question Spark';
    const targetTitle = matchedTopic?.topicFullName || matchedTopic?.topicName || 'Question Spark';

    try {
      sessionStorage.removeItem('sb_pending_edit_story_id');
      sessionStorage.setItem(
        'sb_pending_create_new_story',
        JSON.stringify({ topicId: targetTopicId, topicName: targetSection, ts: Date.now() })
      );
    } catch {}

    window.dispatchEvent(
      new CustomEvent('author-navigate-section', {
        detail: { section: targetSection },
      })
    );

    setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('start-story-from-spark-idea', {
          detail: {
            ideaQuestion,
            spark,
            topicId: targetTopicId,
            topicTitle: targetTitle,
          },
        })
      );
    }, 350);
  };

  return (
    <div className="relative bg-[#FDFCFB] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm overflow-hidden space-y-3.5">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-blue-500 to-indigo-500 opacity-75" />

      {/* Header + Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-serif text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
                My Stories
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-mono font-bold">
                {counts.total}
              </span>
            </div>
            <p className="text-[11px] font-serif text-slate-500 dark:text-slate-400">
              {counts.total > 0
                ? `${counts.published} published · ${counts.draft} draft${counts.draft === 1 ? '' : 's'} — click any story to open`
                : 'Your personal story collection starts here'}
            </p>
          </div>
        </div>

        {/* Status Pills (shown only when member has stories) + Add Story Button */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
          {counts.total > 0 && (
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
              {(['all', 'published', 'draft'] as StatusFilter[]).map((sf) => (
                <button
                  key={sf}
                  type="button"
                  onClick={() => setStatusFilter(sf)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-all cursor-pointer ${
                    statusFilter === sf
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {sf}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setTopicSearchQuery('');
              setIsAddStoryModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-serif font-bold shadow-xs transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Add Story</span>
          </button>
        </div>
      </div>

      {/* Compact Search Input */}
      {counts.total > 0 && (
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter stories by topic, title, or status..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/60 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-400"
          />
        </div>
      )}

      {/* Stories Compact Table */}
      {loading && stories.length === 0 ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500 font-serif">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          <span>Loading your stories...</span>
        </div>
      ) : counts.total === 0 ? (
        <div className="rounded-2xl border border-[#EAE5DC] dark:border-slate-800 bg-gradient-to-b from-white via-[#FDFCFB] to-amber-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/60 overflow-hidden shadow-xs">
          {/* Inspiring Hero Image Banner */}
          <div className="relative h-40 sm:h-48 w-full overflow-hidden bg-slate-900">
            <img
              src="/carousel_your_story.webp"
              alt="Begin writing your BackStory"
              className="w-full h-full object-cover object-center opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/30 to-transparent" />
            <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/90 text-slate-950 text-[10px] font-mono font-bold uppercase tracking-wider shadow-xs">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>Your First Chapter Awaits</span>
                </span>
                <h4 className="font-serif text-lg sm:text-xl font-bold text-white mt-1.5 drop-shadow-xs leading-snug">
                  Every Great BackStory Begins with One Memory
                </h4>
              </div>
            </div>
          </div>

          {/* Encouraging Prompt & StoryMate AI Reminder */}
          <div className="p-5 sm:p-6 space-y-4 text-center">
            <p className="font-serif text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
              Capture a favorite childhood memory, a family tradition, a life milestone, or an unforgettable trip. Click{' '}
              <strong className="font-semibold text-slate-800 dark:text-white">Add Story</strong> to pick a topic and start writing your first chapter.
            </p>

            {/* StoryMate AI Companion Callout */}
            <div className="max-w-md mx-auto flex items-start gap-3 text-left p-3.5 rounded-2xl bg-gradient-to-r from-amber-50/90 via-orange-50/60 to-blue-50/60 dark:from-amber-950/30 dark:via-slate-800/70 dark:to-blue-950/30 border border-amber-200/80 dark:border-amber-800/50">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-xs shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-serif font-bold text-slate-800 dark:text-white">
                  StoryMate AI is right here to help
                </p>
                <p className="text-[11px] font-serif text-slate-600 dark:text-slate-300 leading-relaxed">
                  Not sure how to begin? Once you open the editor, <strong className="font-semibold text-amber-900 dark:text-amber-300">StoryMate AI</strong> can ask gentle questions, spark details, and help turn your thoughts into a beautifully written story.
                </p>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setTopicSearchQuery('');
                  setIsAddStoryModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:via-indigo-700 hover:to-blue-800 text-white text-xs sm:text-sm font-serif font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer active:scale-95"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Add Your First Story</span>
              </button>
            </div>
          </div>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="py-6 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
          <p className="text-xs font-serif text-slate-500 dark:text-slate-400">
            No stories match your current filter.
          </p>
        </div>
      ) : (
        <div
          className={`rounded-2xl border border-[#E8E2D7] dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 overflow-x-hidden shadow-2xs ${
            filteredAndSorted.length > INITIAL_VISIBLE_ROWS
              ? 'max-h-[540px] overflow-y-auto'
              : 'overflow-hidden'
          }`}
        >
          {/* Mobile Two-Line Story List (< sm) */}
          <div className="block sm:hidden">
            <div className="sticky top-0 z-10 grid grid-cols-[17%_1fr] items-center gap-x-2 px-3 py-2 bg-gradient-to-r from-[#F6F2EA] via-[#F3F5FA] to-[#EEF3FB] dark:from-slate-800 dark:via-slate-800/95 dark:to-slate-800 shadow-[0_1px_0_0_rgba(226,220,208,0.9)] dark:shadow-[0_1px_0_0_rgba(51,65,85,0.8)] text-[10px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300">
              <div>
                <button
                  type="button"
                  onClick={() => toggleSort('topic')}
                  className={`inline-flex items-center gap-0.5 font-bold transition-colors cursor-pointer ${
                    sortField === 'topic'
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Topic</span>
                  {renderSortIcon('topic')}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleSort('title')}
                  className={`inline-flex items-center gap-0.5 font-bold transition-colors cursor-pointer ${
                    sortField === 'title'
                      ? 'text-blue-700 dark:text-blue-400'
                      : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Title</span>
                  {renderSortIcon('title')}
                </button>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleSort('date')}
                    className={`inline-flex items-center gap-0.5 font-bold transition-colors cursor-pointer ${
                      sortField === 'date'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>Date</span>
                    {renderSortIcon('date')}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSort('views')}
                    className={`inline-flex items-center gap-0.5 font-bold transition-colors cursor-pointer ${
                      sortField === 'views'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>Views</span>
                    {renderSortIcon('views')}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className={`inline-flex items-center gap-0.5 font-bold transition-colors cursor-pointer ${
                      sortField === 'status'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>St</span>
                    {renderSortIcon('status')}
                  </button>
                </div>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredAndSorted.map((item) => (
                <div
                  key={`mobile_${item.story.mbrStoryId}`}
                  onClick={() => handleOpenStory(item.navSection, item.story.mbrStoryId)}
                  className="group grid grid-cols-[17%_1fr] gap-x-2 px-3 py-2.5 odd:bg-white/80 even:bg-[#F8F5EE]/75 dark:odd:bg-slate-900/40 dark:even:bg-slate-800/40 hover:bg-blue-50/60 dark:hover:bg-blue-950/35 transition-colors cursor-pointer"
                >
                  {/* Column 1: Topic */}
                  <div className="min-w-0 pt-0.5">
                    <span
                      className="block text-[11px] font-semibold text-blue-700/85 dark:text-blue-400 truncate"
                      title={item.topicLabel}
                    >
                      {item.topicLabel}
                    </span>
                  </div>

                  {/* Column 2: Line 1 = Title, Line 2 = Date (aligned under Title) + Views + Status */}
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <span
                        className="font-serif font-semibold text-xs text-slate-800 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate min-w-0"
                        title={item.title}
                      >
                        {item.title}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-500 transition-colors shrink-0" />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      <span>{formatShortDate(item.effectiveDate)}</span>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300"
                          title={`${item.views} view${item.views === 1 ? '' : 's'}`}
                        >
                          <Eye className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{item.views.toLocaleString()}</span>
                        </span>

                        {item.isPublished ? (
                          <span
                            title="Published"
                            aria-label="Published"
                            className="inline-flex items-center justify-center text-emerald-600 dark:text-emerald-400"
                          >
                            <Globe className="w-3.5 h-3.5 shrink-0" />
                          </span>
                        ) : (
                          <span
                            title="Draft"
                            aria-label="Draft"
                            className="inline-flex items-center justify-center text-amber-600 dark:text-amber-400"
                          >
                            <FileEdit className="w-3.5 h-3.5 shrink-0" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Desktop 5-Column Table (>= sm) */}
          <table className="hidden sm:table w-full table-fixed text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-gradient-to-r from-[#F6F2EA] via-[#F3F5FA] to-[#EEF3FB] dark:from-slate-800 dark:via-slate-800/95 dark:to-slate-800 shadow-[0_1px_0_0_rgba(226,220,208,0.9)] dark:shadow-[0_1px_0_0_rgba(51,65,85,0.8)]">
              <tr className="text-[10px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <th className="py-2.5 pl-3 pr-1.5 font-bold w-[22%] sm:w-[21%]">
                  <button
                    type="button"
                    onClick={() => toggleSort('topic')}
                    className={`inline-flex items-center gap-0.5 transition-colors cursor-pointer ${
                      sortField === 'topic'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>Topic</span>
                    {renderSortIcon('topic')}
                  </button>
                </th>
                <th className="py-2.5 px-1.5 font-bold">
                  <button
                    type="button"
                    onClick={() => toggleSort('title')}
                    className={`inline-flex items-center gap-0.5 transition-colors cursor-pointer ${
                      sortField === 'title'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>Title</span>
                    {renderSortIcon('title')}
                  </button>
                </th>
                <th className="py-2.5 px-1.5 font-bold text-right whitespace-nowrap w-[48px] sm:w-[56px]">
                  <button
                    type="button"
                    onClick={() => toggleSort('views')}
                    className={`inline-flex items-center gap-0.5 transition-colors cursor-pointer ml-auto ${
                      sortField === 'views'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>Views</span>
                    {renderSortIcon('views')}
                  </button>
                </th>
                <th className="py-2.5 px-1.5 font-bold hidden sm:table-cell whitespace-nowrap w-[66px]">
                  <button
                    type="button"
                    onClick={() => toggleSort('date')}
                    className={`inline-flex items-center gap-0.5 transition-colors cursor-pointer ${
                      sortField === 'date'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span>Date</span>
                    {renderSortIcon('date')}
                  </button>
                </th>
                <th className="py-2.5 pl-1.5 pr-3 font-bold text-right whitespace-nowrap w-[48px] sm:w-[60px]">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className={`inline-flex items-center gap-0.5 transition-colors cursor-pointer ml-auto ${
                      sortField === 'status'
                        ? 'text-blue-700 dark:text-blue-400'
                        : 'hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="hidden sm:inline">Status</span>
                    <span className="sm:hidden">St</span>
                    {renderSortIcon('status')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {filteredAndSorted.map((item) => (
                <tr
                  key={item.story.mbrStoryId}
                  onClick={() => handleOpenStory(item.navSection, item.story.mbrStoryId)}
                  className="group odd:bg-white/80 even:bg-[#F8F5EE]/75 dark:odd:bg-slate-900/40 dark:even:bg-slate-800/40 hover:bg-blue-50/60 dark:hover:bg-blue-950/35 transition-colors cursor-pointer"
                >
                  <td className="py-2 pl-3 pr-1.5 align-middle">
                    <span className="block truncate text-slate-600 dark:text-slate-300 text-[11px] font-medium" title={item.topicLabel}>
                      {item.topicLabel}
                    </span>
                  </td>
                  <td className="py-2 px-1.5 align-middle">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="font-serif font-semibold text-slate-800 dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate" title={item.title}>
                        {item.title}
                      </span>
                      {item.hasPhoto && (
                        <ImageIcon
                          className="w-3 h-3 text-slate-400 shrink-0 hidden md:inline"
                          aria-label="Has photo"
                        />
                      )}
                      {item.hasAudio && (
                        <Mic
                          className="w-3 h-3 text-slate-400 shrink-0 hidden md:inline"
                          aria-label="Has audio narration"
                        />
                      )}
                    </div>
                    <span className="block sm:hidden text-[10px] text-slate-400 mt-0.5 font-mono">
                      {formatShortDate(item.effectiveDate)}
                    </span>
                  </td>
                  <td className="py-2 px-1.5 align-middle text-right whitespace-nowrap text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                    <span className="inline-flex items-center justify-end gap-0.5" title={`${item.views} view${item.views === 1 ? '' : 's'}`}>
                      <Eye className="w-2.5 h-2.5 text-slate-400 shrink-0 hidden md:inline" />
                      <span>{item.views.toLocaleString()}</span>
                    </span>
                  </td>
                  <td className="py-2 px-1.5 align-middle hidden sm:table-cell whitespace-nowrap text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    {formatShortDate(item.effectiveDate)}
                  </td>
                  <td className="py-2 pl-1.5 pr-3 align-middle text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      {item.isPublished ? (
                        <span title="Published" aria-label="Published" className="inline-flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                        </span>
                      ) : (
                        <span title="Draft" aria-label="Draft" className="inline-flex items-center justify-center text-amber-600 dark:text-amber-400">
                          <FileEdit className="w-3.5 h-3.5 shrink-0" />
                        </span>
                      )}
                      <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-blue-500 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminComponentTag name="AuthorAllStoriesPanel" />

      {/* Add Story -> Select a Topic Dialog (styled like Story Index) */}
      {isAddStoryModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose a Topic for Your New Story"
            onClick={() => setIsAddStoryModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md max-h-[85vh] bg-[#FDFCFB] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Styled BackStory Header */}
              <div className="px-4 py-2.5 bg-gradient-to-r from-[#0F1B35] via-[#133B5C] to-[#13547A] text-white flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-white/15 border border-white/20 text-amber-200 flex items-center justify-center shadow-xs shrink-0">
                    <BookOpen className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif text-sm font-bold text-white leading-tight">
                      Choose a Topic
                    </h3>
                    <p className="text-[11px] text-sky-100/85 leading-tight">
                      Select a topic below to start writing a new story
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddStoryModalOpen(false)}
                  aria-label="Close dialog"
                  className="p-1 rounded-lg text-sky-100/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Topic Filter Input */}
              <div className="px-4 py-1.5 bg-white dark:bg-slate-900/90 border-b border-[#EFECE7] dark:border-slate-800 shrink-0">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={topicSearchQuery}
                    onChange={(e) => setTopicSearchQuery(e.target.value)}
                    placeholder="Search topics..."
                    autoFocus
                    className="w-full pl-8 pr-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-400"
                  />
                </div>
              </div>

              {/* Categorized Topics Index List (No Stories Column) */}
              <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-2 space-y-1.5">
                {groupedTopicSections.length === 0 ? (
                  <p className="py-5 text-center text-xs font-serif text-slate-400">
                    No topics match &ldquo;{topicSearchQuery}&rdquo;.
                  </p>
                ) : (
                  groupedTopicSections.map((section) => {
                    const isCatOpen = topicSearchQuery.trim()
                      ? true
                      : (openCategories[section.catCode] ?? true);
                    return (
                      <div key={section.catCode} className="space-y-0">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenCategories((prev) => ({
                              ...prev,
                              [section.catCode]: !(prev[section.catCode] ?? true),
                            }))
                          }
                          className="w-full flex items-center justify-between py-0.5 px-1.5 rounded-md text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-tight">
                              {section.catLabel}
                            </span>
                          </div>
                          <ChevronDown
                            className={`w-3 h-3 text-slate-400 transition-transform ${
                              isCatOpen ? '' : '-rotate-90'
                            }`}
                          />
                        </button>

                        {isCatOpen && (
                          <div className="pl-2 border-l-2 border-[#EFECE7] dark:border-slate-800 ml-2 mt-0.5">
                            {section.items.map((topic) => {
                              const label = topic.topicFullName || topic.topicName;
                              return (
                                <button
                                  key={topic.topicId}
                                  type="button"
                                  onClick={() => handleSelectTopicForNewStory(topic)}
                                  className="w-full flex items-center justify-between gap-2 px-2 py-1 rounded-md text-left text-xs font-serif font-medium leading-tight text-slate-700 dark:text-slate-200 hover:bg-blue-50/90 dark:hover:bg-blue-950/40 hover:text-blue-700 dark:hover:text-blue-300 border border-transparent hover:border-blue-200/70 dark:hover:border-blue-800/60 transition-all cursor-pointer group"
                                >
                                  <span className="truncate">{label}</span>
                                  <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all shrink-0" />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="px-4 py-2.5 border-t border-[#EFECE7] dark:border-slate-800 bg-gradient-to-r from-[#FFFDF7] via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900/90 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-2xl bg-gradient-to-r from-amber-50/90 via-indigo-50/70 to-blue-50/80 dark:from-amber-950/30 dark:via-indigo-950/40 dark:to-blue-950/30 border border-amber-200/80 dark:border-indigo-800/60 shadow-2xs">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse shrink-0" />
                  <span className="text-[11px] font-serif font-semibold text-slate-700 dark:text-slate-200">
                    Need story ideas?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddStoryModalOpen(false);
                      setTopicSearchQuery('');
                      setIsSparkModalOpen(true);
                    }}
                    className="group inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 via-indigo-600 to-blue-600 hover:from-amber-500 hover:via-indigo-500 hover:to-blue-500 text-white text-[11px] font-sans font-bold shadow-sm shadow-indigo-500/25 hover:shadow-md hover:shadow-indigo-500/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-95 transition-all cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-200 group-hover:rotate-12 transition-transform shrink-0" />
                    <span>Story Spark</span>
                    <ChevronRight className="w-3 h-3 text-white/90 group-hover:translate-x-0.5 transition-transform shrink-0" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddStoryModalOpen(false)}
                  className="px-4 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <AdminComponentTag name="AddStoryTopicModal" />
            </div>
          </div>,
          document.body
        )}

      {/* Story Spark Question Modal (launched from AddStoryTopicModal footer) */}
      <SparkQuestionModal
        isOpen={isSparkModalOpen}
        onClose={() => setIsSparkModalOpen(false)}
        onSelectQuestion={handleSelectSparkIdea}
      />
    </div>
  );
}

export default React.memo(AuthorAllStoriesPanel);
