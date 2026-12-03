/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  BookOpen, 
  ChevronDown, 
  User, 
  Users, 
  HeartHandshake, 
  Home, 
  Plane, 
  GraduationCap, 
  Briefcase, 
  Medal, 
  Trophy, 
  Palette, 
  HeartPulse, 
  Sparkles, 
  Film, 
  Music, 
  Newspaper, 
  Laptop, 
  PartyPopper,
  Compass,
  Globe,
  NotebookPen,
  Coffee
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { taskApi, Topic, Cd, MbrStory } from '@/src/services/api';

export interface StoryTopic {
  id: string;
  label: string;
  topicId?: string;
  chIntentId?: string | null;
  topicCategoryCd?: string | null;
  topicSortOrder?: number | null;
  isLocked?: boolean;
}

export type StorySection = StoryTopic;

export interface MbrStoryIndexPanelProps {
  memberId?: string;
  viewerMbrId?: string | null;
  lockedPanelIds?: string[];
  activeSection?: string;
  activeTopic?: string;
  setActiveSection?: (topicId: string) => void;
  setActiveTopic?: (topicId: string) => void;
  onSelectTopic?: (topic: StoryTopic, rawTopic?: Topic) => void;
  topics?: StoryTopic[];
  sections?: StoryTopic[];
  lockedTopicIds?: string[];
  onEditStories?: () => void;
  onEditBiography?: () => void;
  showEditControls?: boolean;
  isStoryPage?: boolean;
}

export type SbStoryIndexPanelProps = MbrStoryIndexPanelProps;
export type mbrStoryIndexPanelProps = MbrStoryIndexPanelProps;

const DEFAULT_CATEGORIES: Partial<Cd>[] = [
  { cdTag: 'topicCategoryCd', cdValue: 'PPL', cdLabel: 'People and Relationships', cdSortOrder: 1 },
  { cdTag: 'topicCategoryCd', cdValue: 'PP', cdLabel: 'Places, Path, & Journeys', cdSortOrder: 2 },
  { cdTag: 'topicCategoryCd', cdValue: 'MB', cdLabel: 'Milestones & Beliefs', cdSortOrder: 3 },
  { cdTag: 'topicCategoryCd', cdValue: 'CAR', cdLabel: 'Growth, Career & Education', cdSortOrder: 4 },
  { cdTag: 'topicCategoryCd', cdValue: 'EL', cdLabel: 'Daily Life & Leisure', cdSortOrder: 5 },
  { cdTag: 'topicCategoryCd', cdValue: 'CME', cdLabel: 'Culture, Media & the Era', cdSortOrder: 6 },
  { cdTag: 'topicCategoryCd', cdValue: 'LSM', cdLabel: 'Life Stages & Milestones', cdSortOrder: 7 },
  { cdTag: 'topicCategoryCd', cdValue: 'OTHER', cdLabel: 'Other', cdSortOrder: 8 }
];

const DEFAULT_TOPICS_LIST: Topic[] = [
  { topicId: 'b54e7b10-8725-494b-902e-4b9fff8f3c23', topicName: 'Profile', topicFullName: 'Profile', topicCategoryCd: 'PPL', topicSortOrder: 1 },
  { topicId: 'a01cfe18-ad54-495b-9636-4b0d5c0aa3c2', topicName: 'Family', topicFullName: 'Family', topicCategoryCd: 'PPL', topicSortOrder: 2 },
  { topicId: '172dc3fc-ce2d-463b-ad9f-976f893cce5e', topicName: 'Relationships', topicFullName: 'Relationships', topicCategoryCd: 'PPL', topicSortOrder: 3 },
  { topicId: '0c56cf6a-64d7-4174-abb0-0a049a40dcd5', topicName: 'Residencies', topicFullName: 'Residencies', topicCategoryCd: 'PP', topicSortOrder: 1 },
  { topicId: '5cd2052b-28fc-434f-9ce4-4358ff944576', topicName: 'Trips and Vacations', topicFullName: 'Trips and Vacations', topicCategoryCd: 'PP', topicSortOrder: 2 },
  { topicId: '196bc8c6-2b8b-4d80-9cc6-1498d37b67a6', topicName: 'Education', topicFullName: 'Education and Training', topicCategoryCd: 'CAR', topicSortOrder: 1 },
  { topicId: '272a39fd-9b43-4fee-9c26-dccf1d8edd1e', topicName: 'Employment', topicFullName: 'Employment and Career', topicCategoryCd: 'CAR', topicSortOrder: 2 },
  { topicId: 'df0744af-1f72-4c4a-b141-05cfdbd2863d', topicName: 'Activities', topicFullName: 'Activities and Hobbies', topicCategoryCd: 'EL', topicSortOrder: 1 },
  { topicId: '273184ab-e09d-49ef-b416-3fc3ba0a8161', topicName: 'Health', topicFullName: 'Health', topicCategoryCd: 'EL', topicSortOrder: 2 },
  { topicId: '95af15b6-ccd4-4487-8151-aef0ad82b6e8', topicName: 'Achievements', topicFullName: 'Achievements', topicCategoryCd: 'LSM', topicSortOrder: 1 },
  { topicId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28', topicName: 'Childhood', topicFullName: 'Childhood', topicCategoryCd: 'LSM', topicSortOrder: 2 },
  { topicId: '4cd7ccff-0617-445c-ae72-173daa059500', topicName: 'Life Reflections', topicFullName: 'Life Reflections', topicCategoryCd: 'LSM', topicSortOrder: 3 },
  { topicId: '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff', topicName: 'Special Events', topicFullName: 'Special Events', topicCategoryCd: 'LSM', topicSortOrder: 4 },
  { topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e', topicName: 'Movies and TV', topicFullName: 'Movies and TV', topicCategoryCd: 'CME', topicSortOrder: 1 },
  { topicId: 'b24de4f6-9029-4665-94bf-f42630baee61', topicName: 'Music', topicFullName: 'Music', topicCategoryCd: 'CME', topicSortOrder: 2 },
  { topicId: 'eeecb988-25d8-45d4-9304-e040aa14a326', topicName: 'Sports', topicFullName: 'Sports', topicCategoryCd: 'CME', topicSortOrder: 3 },
  { topicId: '74e60a94-dd9e-4148-a084-86d41ed9998a', topicName: 'Technology', topicFullName: 'Technology', topicCategoryCd: 'CME', topicSortOrder: 4 },
  { topicId: '40b046fa-cfae-4821-b3b8-17fda934a61a', topicName: 'Pop Culture', topicFullName: 'Pop Culture', topicCategoryCd: 'CME', topicSortOrder: 5 },
  { topicId: '6635482f-24c8-4fdd-83d0-c5f86e22442f', topicName: 'Fads and Trends', topicFullName: 'Fads and Trends', topicCategoryCd: 'CME', topicSortOrder: 6 },
  { topicId: '99e16767-c945-47f9-8e5e-21c309cceac3', topicName: 'News of the Times', topicFullName: 'News of the Times', topicCategoryCd: 'CME', topicSortOrder: 7 },
  { topicId: 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e', topicName: 'Sparks', topicFullName: 'Question Spark', topicCategoryCd: 'OTHER', topicSortOrder: 8 },
  { topicId: 'f3bc73b4-d4db-4390-ad3b-6aa07af70e4e', topicName: 'Other', topicFullName: 'Other', topicCategoryCd: 'OTHER', topicSortOrder: 99 }
];

const TOPICS_WITH_CARDS = new Set([
  'profile',
  'family',
  'relationships',
  'relationship',
  'residencies',
  'residence',
  'trips and vacations',
  'trips & vacations',
  'trips',
  'vacations',
  'education',
  'education and training',
  'education & training',
  'employment',
  'employment and career',
  'employment & career',
  'activities',
  'hobbies',
  'activity',
  'activities and hobbies',
  'activities & hobbies',
  'health',
  'wellness',
  'health and wellness',
  'health & wellness',
  'achievements',
  'achievement',
  'special events',
  'special event',
  'specialevents',
  'special-events',
  'celebrations'
]);

const hasTopicCard = (topic: Topic): boolean => {
  const normName = (topic.topicName || '').trim().toLowerCase();
  const normFullName = (topic.topicFullName || '').trim().toLowerCase();
  return TOPICS_WITH_CARDS.has(normName) || TOPICS_WITH_CARDS.has(normFullName);
};

// Session-level caches for static reference data
let cachedTopics: Topic[] | null = null;
let cachedTopicsPromise: Promise<Topic[]> | null = null;
let cachedCategories: Partial<Cd>[] | null = null;
let cachedCategoriesPromise: Promise<Partial<Cd>[]> | null = null;
let cachedPublicGrpId: string | null = null;
let cachedPublicGrpPromise: Promise<string> | null = null;

function getCachedTopics(): Promise<Topic[]> {
  if (cachedTopics) return Promise.resolve(cachedTopics);
  if (!cachedTopicsPromise) {
    cachedTopicsPromise = taskApi
      .getTopics()
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          cachedTopics = res;
          return res;
        }
        return DEFAULT_TOPICS_LIST;
      })
      .catch(() => {
        cachedTopicsPromise = null;
        return DEFAULT_TOPICS_LIST;
      });
  }
  return cachedTopicsPromise;
}

function getCachedCategories(): Promise<Partial<Cd>[]> {
  if (cachedCategories) return Promise.resolve(cachedCategories);
  if (!cachedCategoriesPromise) {
    cachedCategoriesPromise = taskApi
      .getCds('topicCategoryCd')
      .then((res) => {
        if (Array.isArray(res) && res.length > 0) {
          cachedCategories = res;
          return res;
        }
        return DEFAULT_CATEGORIES;
      })
      .catch(() => {
        cachedCategoriesPromise = null;
        return DEFAULT_CATEGORIES;
      });
  }
  return cachedCategoriesPromise;
}

function getCachedPublicGroupId(): Promise<string> {
  if (cachedPublicGrpId) return Promise.resolve(cachedPublicGrpId);
  if (!cachedPublicGrpPromise) {
    cachedPublicGrpPromise = taskApi
      .getGroupsGlobal()
      .then((globals) => {
        const pub = (globals || []).find((g) => g.grpName?.toLowerCase() === 'public');
        const id = pub?.grpId || '13efcbad-d840-44ad-9b50-d6d2218e5cac';
        cachedPublicGrpId = id;
        return id;
      })
      .catch(() => {
        cachedPublicGrpPromise = null;
        return '13efcbad-d840-44ad-9b50-d6d2218e5cac';
      });
  }
  return cachedPublicGrpPromise;
}

function buildInitialOpenCategories(cats: Partial<Cd>[]): Record<string, boolean> {
  const initialOpen: Record<string, boolean> = {};
  cats.forEach((c) => {
    if (c.cdValue) initialOpen[c.cdValue] = true;
  });
  initialOpen['OTHER'] = true;
  return initialOpen;
}

function getTopicIconDetails(name: string = '', fullName: string = '') {
  const norm = `${name} ${fullName}`.toLowerCase();
  
  if (norm.includes('profile') || norm.includes('bio') || norm.includes('about')) {
    return { icon: User, colorClass: 'text-purple-600 dark:text-purple-400' };
  }
  if (norm.includes('family') || norm.includes('famly')) {
    return { icon: Users, colorClass: 'text-indigo-600 dark:text-indigo-400' };
  }
  if (norm.includes('friend') || norm.includes('relation') || norm.includes('marri') || norm.includes('parent')) {
    return { icon: HeartHandshake, colorClass: 'text-rose-500 dark:text-rose-400' };
  }
  if (norm.includes('residen') || norm.includes('home') || norm.includes('house') || norm.includes('living')) {
    return { icon: Home, colorClass: 'text-amber-600 dark:text-amber-500' };
  }
  if (norm.includes('trip') || norm.includes('vacation') || norm.includes('travel') || norm.includes('adventure')) {
    return { icon: Plane, colorClass: 'text-sky-500 dark:text-sky-400' };
  }
  if (norm.includes('educat') || norm.includes('train') || norm.includes('school') || norm.includes('college')) {
    return { icon: GraduationCap, colorClass: 'text-slate-700 dark:text-slate-300' };
  }
  if (norm.includes('employ') || norm.includes('career') || norm.includes('work') || norm.includes('job')) {
    return { icon: Briefcase, colorClass: 'text-amber-800 dark:text-amber-600' };
  }
  if (norm.includes('militar') || norm.includes('service') || norm.includes('veteran')) {
    return { icon: Medal, colorClass: 'text-orange-600 dark:text-orange-400' };
  }
  if (norm.includes('achieve') || norm.includes('award') || norm.includes('trophy') || norm.includes('honor')) {
    return { icon: Trophy, colorClass: 'text-amber-500 dark:text-amber-400' };
  }
  if (norm.includes('activ') || norm.includes('hobbi') || norm.includes('hobby') || norm.includes('craft')) {
    return { icon: Palette, colorClass: 'text-emerald-600 dark:text-emerald-400' };
  }
  if (norm.includes('health') || norm.includes('wellness') || norm.includes('medical')) {
    return { icon: HeartPulse, colorClass: 'text-rose-500 dark:text-rose-400' };
  }
  if (norm.includes('event') || norm.includes('celebrat') || norm.includes('party') || norm.includes('holiday')) {
    return { icon: PartyPopper, colorClass: 'text-fuchsia-500 dark:text-fuchsia-400' };
  }
  if (norm.includes('journal') || norm.includes('diary')) {
    return { icon: NotebookPen, colorClass: 'text-rose-500 dark:text-rose-400' };
  }
  if (norm.includes('general living') || norm.includes('generalliving') || norm.includes('everyday')) {
    return { icon: Coffee, colorClass: 'text-emerald-600 dark:text-emerald-400' };
  }
  if (norm.includes('movie') || norm.includes('film') || norm.includes('tv') || norm.includes('show')) {
    return { icon: Film, colorClass: 'text-red-500 dark:text-red-400' };
  }
  if (norm.includes('music') || norm.includes('song') || norm.includes('concert')) {
    return { icon: Music, colorClass: 'text-rose-500 dark:text-rose-400' };
  }
  if (norm.includes('news') || norm.includes('era') || norm.includes('history')) {
    return { icon: Newspaper, colorClass: 'text-slate-600 dark:text-slate-400' };
  }
  if (norm.includes('tech') || norm.includes('computer') || norm.includes('digital')) {
    return { icon: Laptop, colorClass: 'text-cyan-600 dark:text-cyan-400' };
  }
  if (norm.includes('reflect') || norm.includes('philosoph') || norm.includes('belief') || norm.includes('spiritual')) {
    return { icon: Compass, colorClass: 'text-violet-600 dark:text-violet-400' };
  }
  return { icon: Sparkles, colorClass: 'text-amber-500 dark:text-amber-400' };
}

function matchStoryToTopic(s: MbrStory, topic: Topic): boolean {
  const normTopicName = (topic.topicName || '').trim().toLowerCase();
  const normTopicFullName = (topic.topicFullName || '').trim().toLowerCase();
  const topicId = topic.topicId;

  // Direct UUID match
  if (topicId && s.topicId && s.topicId === topicId) {
    return true;
  }

  const storyTypeCd = (s.mbrStoryTypeCd || '').trim().toLowerCase();
  const storyTopicName = (s.mbrStoryTopicName || '').trim().toLowerCase();

  if (normTopicName === 'profile') {
    return storyTypeCd === 'profile' || storyTopicName === 'profile';
  }
  if (normTopicName === 'family') {
    return storyTypeCd === 'sbmbrstryfamly' || storyTypeCd === 'family' || storyTypeCd === 'sbmbrstryfamilymember' || storyTopicName === 'family';
  }
  if (normTopicName === 'relationships') {
    return storyTypeCd === 'sbmbrstryrelationships' || storyTypeCd === 'sbmbrstryrelationship' || storyTypeCd === 'relationships' || storyTypeCd === 'relationship' || storyTopicName === 'relationships' || storyTopicName === 'relationship';
  }
  if (normTopicName === 'residencies' || normTopicName === 'residence') {
    return storyTypeCd === 'sbmbrstryresidence' || storyTypeCd === 'residencies' || storyTypeCd === 'residence' || storyTopicName === 'residencies' || storyTopicName === 'residence';
  }
  if (normTopicName === 'trips and vacations' || normTopicName === 'trips' || normTopicName === 'vacations' || normTopicName === 'trips & vacations') {
    return storyTypeCd === 'sbmbrstrytrips' || storyTypeCd === 'trips' || storyTypeCd === 'vacations' || storyTopicName.includes('trip') || storyTopicName.includes('vacation');
  }
  if (normTopicName === 'education') {
    return storyTypeCd === 'sbmbrstryeducation' || storyTypeCd === 'education' || storyTopicName.includes('education');
  }
  if (normTopicName === 'employment') {
    return storyTypeCd === 'sbmbrstryemployment' || storyTypeCd === 'employment' || storyTopicName.includes('employment') || storyTopicName.includes('career');
  }
  if (normTopicName === 'activities' || normTopicName === 'hobbies') {
    return storyTypeCd === 'sbmbrstryactivity' || storyTypeCd === 'activities' || storyTypeCd === 'hobbies' || storyTypeCd === 'activity' || storyTopicName.includes('activit') || storyTopicName.includes('hobb');
  }
  if (normTopicName === 'health') {
    return storyTypeCd === 'sbmbrstryhealth' || storyTypeCd === 'health' || storyTopicName.includes('health') || storyTopicName.includes('wellness');
  }
  if (normTopicName === 'achievements') {
    return storyTypeCd === 'sbmbrstryachievement' || storyTypeCd === 'achievements' || storyTypeCd === 'achievement' || storyTopicName.includes('achievement');
  }
  if (normTopicName === 'special events') {
    return storyTypeCd === 'sbmbrstryspecialevents' || storyTypeCd === 'special events' || storyTypeCd === 'special event' || storyTopicName.includes('special event') || storyTopicName.includes('celebrat');
  }
  if (normTopicName === 'fads and trends' || normTopicName === 'fads & trends' || normTopicName === 'fads') {
    return storyTypeCd === 'sbmbrstryfadsandtrends' || storyTopicName.includes('fad') || storyTopicName.includes('trend');
  }
  if (normTopicName === 'movies and tv' || normTopicName === 'movies & tv' || normTopicName === 'movies' || normTopicName === 'tv') {
    return storyTypeCd === 'sbmbrstrymoviesandtv' || storyTopicName.includes('movie') || storyTopicName.includes('tv') || storyTopicName.includes('television');
  }
  if (normTopicName === 'music') {
    return storyTypeCd === 'sbmbrstrymusic' || storyTopicName.includes('music') || storyTopicName.includes('song');
  }
  if (normTopicName === 'news of the times' || normTopicName === 'news') {
    return storyTypeCd === 'sbmbrstrynewsofthetimes' || storyTopicName.includes('news');
  }
  if (normTopicName === 'pop culture') {
    return storyTypeCd === 'sbmbrstrypopculture' || storyTopicName.includes('pop culture');
  }
  if (normTopicName === 'sports') {
    return storyTypeCd === 'sbmbrstrysports' || storyTopicName.includes('sport') || storyTopicName.includes('athletic');
  }
  if (normTopicName === 'technology') {
    return storyTypeCd === 'sbmbrstrytechnology' || storyTopicName.includes('technology') || storyTopicName.includes('tech');
  }
  if (normTopicName === 'childhood') {
    return storyTypeCd === 'sbmbrstrychildhood' || storyTopicName.includes('childhood') || storyTopicName.includes('early years');
  }
  if (normTopicName === 'life reflections') {
    return storyTypeCd === 'sbmbrstrylifereflections' || storyTopicName.includes('reflection') || storyTopicName.includes('life reflection');
  }
  if (normTopicName === 'other' || normTopicName === 'custom') {
    return storyTypeCd === 'sbmbrstrycustom' || storyTypeCd === 'other' || storyTypeCd === 'custom' || storyTypeCd === 'sbmbrstryother' || Boolean(s.mbrCustomTopicId);
  }

  if (storyTopicName && (storyTopicName === normTopicName || storyTopicName === normTopicFullName)) {
    return true;
  }
  if (storyTypeCd && (storyTypeCd === normTopicName || storyTypeCd === `sbmbrstry${normTopicName.replace(/\s+/g, '')}`)) {
    return true;
  }

  return false;
}

const isUuid = (id?: string | null): boolean => {
  if (!id || typeof id !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
};

export default function MbrStoryIndexPanel({
  memberId,
  viewerMbrId,
  lockedPanelIds = [],
  activeSection,
  activeTopic,
  setActiveSection,
  setActiveTopic,
  onSelectTopic,
  lockedTopicIds = [],
  showEditControls = true,
  isStoryPage = false
}: MbrStoryIndexPanelProps) {
  const [dbTopics, setDbTopics] = useState<Topic[]>(() => cachedTopics || DEFAULT_TOPICS_LIST);
  const [categories, setCategories] = useState<Partial<Cd>[]>(() => cachedCategories || DEFAULT_CATEGORIES);
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>(() =>
    buildInitialOpenCategories(cachedCategories || DEFAULT_CATEGORIES)
  );
  const [stories, setStories] = useState<MbrStory[]>([]);

  const fetchStories = useCallback(async () => {
    try {
      let resolvedMbrId = memberId;
      if (!resolvedMbrId || resolvedMbrId === 'm1' || !isUuid(resolvedMbrId)) {
        if (!isStoryPage && showEditControls) {
          const currentMbr = sessionStorage.getItem('sb_current_mbr');
          if (currentMbr) {
            try {
              const parsed = JSON.parse(currentMbr);
              if (parsed.mbrId && isUuid(parsed.mbrId)) resolvedMbrId = parsed.mbrId;
            } catch {}
          }
        }
      }
      if (!resolvedMbrId || !isUuid(resolvedMbrId)) {
        if (!isStoryPage && showEditControls) {
          const storedMbr = sessionStorage.getItem('mbr');
          if (storedMbr) {
            try {
              const parsed = JSON.parse(storedMbr);
              if (parsed.mbrId && isUuid(parsed.mbrId)) resolvedMbrId = parsed.mbrId;
            } catch {}
          }
        }
      }
      if (!resolvedMbrId || !isUuid(resolvedMbrId)) {
        if (!isStoryPage && showEditControls) {
          const userStr = sessionStorage.getItem('user');
          if (userStr) {
            try {
              const u = JSON.parse(userStr);
              if (u.mbrId && isUuid(u.mbrId)) resolvedMbrId = u.mbrId;
              else {
                const profile = await taskApi.getMemberByUserId(u.user_id || u.id).catch(() => null);
                if (profile?.mbrId) resolvedMbrId = profile.mbrId;
              }
            } catch {}
          }
        }
      }
      if (!resolvedMbrId || !isUuid(resolvedMbrId)) {
        if (!isStoryPage && showEditControls) {
          const sandboxMbr = sessionStorage.getItem('sandbox_mbr');
          if (sandboxMbr) {
            try {
              const parsed = JSON.parse(sandboxMbr);
              if (parsed.mbrId && isUuid(parsed.mbrId)) resolvedMbrId = parsed.mbrId;
            } catch {}
          }
        }
      }
      if (!resolvedMbrId || !isUuid(resolvedMbrId)) {
        setStories([]);
        return;
      }

      const fetched = await taskApi.getStories(resolvedMbrId).catch(() => []);
      let allStories = Array.isArray(fetched) ? fetched : [];

      if (!isStoryPage) {
        const sandboxKey = `sb_sandbox_stories_${resolvedMbrId}`;
        const sandboxStr = sessionStorage.getItem(sandboxKey) || sessionStorage.getItem('sb_sandbox_stories');
        if (sandboxStr) {
          try {
            const sandboxStories = JSON.parse(sandboxStr);
            if (Array.isArray(sandboxStories)) {
              const map = new Map<string, MbrStory>();
              allStories.forEach(s => { if (s.mbrStoryId) map.set(s.mbrStoryId, s); });
              sandboxStories.forEach(s => { if (s.mbrStoryId) map.set(s.mbrStoryId, s); });
              allStories = Array.from(map.values());
            }
          } catch {}
        }
        setStories(allStories);
        return;
      }

      // When viewing a member's story page (isStoryPage = true):
      // Reflect the published stories the logged-in user has permission to view
      let effectiveViewerId = viewerMbrId || null;
      if (!effectiveViewerId) {
        const storedMbr = sessionStorage.getItem('sb_current_mbr');
        if (storedMbr) {
          try {
            const parsed = JSON.parse(storedMbr);
            if (parsed.mbrId) effectiveViewerId = parsed.mbrId;
          } catch {}
        }
      }
      if (!effectiveViewerId) {
        const userStr = sessionStorage.getItem('user');
        if (userStr) {
          try {
            const u = JSON.parse(userStr);
            if (u.mbr_id) effectiveViewerId = u.mbr_id;
            else if (u.mbrId) effectiveViewerId = u.mbrId;
            else if (u.user_id || u.id) {
              const profile = await taskApi.getMemberByUserId(u.user_id || u.id).catch(() => null);
              if (profile?.mbrId) effectiveViewerId = profile.mbrId;
            }
          } catch {}
        }
      }

      const candidateList = allStories.filter(s => (s.mbrStoryPublishStatusCd || '').trim().toLowerCase() === 'published');

      // Short-circuit: if viewer is author themselves OR there are no published stories, no extra permission queries needed
      if (
        candidateList.length === 0 ||
        (effectiveViewerId && resolvedMbrId && effectiveViewerId.toLowerCase() === resolvedMbrId.toLowerCase())
      ) {
        setStories(candidateList);
        return;
      }

      try {
        const resolveAssignedGroup = async (): Promise<string | null> => {
          if (!effectiveViewerId || !resolvedMbrId) return null;
          const [authorConns, viewerConns] = await Promise.all([
            taskApi.getMemberConnections({ mbrId: resolvedMbrId, connectedMbrId: effectiveViewerId }).catch(() => []),
            taskApi.getMemberConnections({ mbrId: effectiveViewerId, connectedMbrId: resolvedMbrId }).catch(() => [])
          ]);
          const primaryConn = authorConns[0] || viewerConns[0];
          if (!primaryConn?.mbrConnectionId) return null;
          const connGrps = await taskApi.getMemberConnectionGrps({ connectionId: primaryConn.mbrConnectionId }).catch(() => []);
          return connGrps && connGrps.length > 0 ? connGrps[0].grpId : null;
        };

        const [assignedGrpId, publicGrpId, allStoryPrivs, allStoryConnPrivs] = await Promise.all([
          resolveAssignedGroup(),
          getCachedPublicGroupId(),
          taskApi.getMemberStoryGroupPrivs({ mbrId: resolvedMbrId, limit: 1000 }).catch(() => []),
          effectiveViewerId
            ? taskApi.getMemberStoryConnectionPrivs({ mbrId: resolvedMbrId, mbrConnectionMbrId: effectiveViewerId, limit: 1000 }).catch(() => [])
            : Promise.resolve([])
        ]);

        const privsByStoryId = new Map<string, any[]>();
        for (const sp of (allStoryPrivs || [])) {
          if (sp.mbrStoryId) {
            const list = privsByStoryId.get(sp.mbrStoryId) || [];
            list.push(sp);
            privsByStoryId.set(sp.mbrStoryId, list);
          }
        }

        const connPrivsByStoryId = new Map<string, any[]>();
        for (const cp of (allStoryConnPrivs || [])) {
          if (cp.mbrStoryId) {
            const list = connPrivsByStoryId.get(cp.mbrStoryId) || [];
            list.push(cp);
            connPrivsByStoryId.set(cp.mbrStoryId, list);
          }
        }

        const isPrivAllow = (val?: string) => {
          if (!val) return false;
          const upper = val.toUpperCase().trim();
          return upper === 'READ' || upper === 'WRITE' || upper === 'VIEW' || upper.includes('VIEW') || upper.includes('COMMENT') || upper === 'ALLOW';
        };

        const isPrivDeny = (val?: string) => {
          if (!val) return false;
          const upper = val.toUpperCase().trim();
          return upper === 'NONE' || upper === 'HIDE' || upper === 'DENY' || upper === 'RESTRICTED';
        };

        const permittedStories = candidateList.filter(story => {
          const sId = story.mbrStoryId;
          if (!sId) return false;

          const storyGrpPrivs = privsByStoryId.get(sId) || [];
          const storyConnPrivs = connPrivsByStoryId.get(sId) || [];

          if (storyGrpPrivs.length === 0 && storyConnPrivs.length === 0) {
            return false;
          }

          let grpAllow = false;
          let grpDeny = false;

          if (assignedGrpId) {
            const ap = storyGrpPrivs.find(p => p.grpId === assignedGrpId);
            if (ap) {
              if (isPrivAllow(ap.privValueCd)) grpAllow = true;
              else if (isPrivDeny(ap.privValueCd)) grpDeny = true;
            }
          }

          if (!grpAllow && !grpDeny && publicGrpId) {
            const pp = storyGrpPrivs.find(p => p.grpId === publicGrpId);
            if (pp) {
              if (isPrivAllow(pp.privValueCd)) grpAllow = true;
              else if (isPrivDeny(pp.privValueCd)) grpDeny = true;
            }
          }

          let memberAllow = false;
          let memberDeny = false;

          if (effectiveViewerId) {
            const cp = storyConnPrivs.find(p => p.mbrConnectionMbrId === effectiveViewerId);
            if (cp) {
              if (isPrivAllow(cp.privValueCd)) memberAllow = true;
              else if (isPrivDeny(cp.privValueCd)) memberDeny = true;
            }
          }

          if (grpDeny || memberDeny) return false;
          return grpAllow || memberAllow;
        });

        setStories(permittedStories);
      } catch (err) {
        console.warn("Could not evaluate story permissions for story index:", err);
        setStories([]);
      }
    } catch (err) {
      console.warn("Could not fetch stories in MbrStoryIndexPanel:", err);
    }
  }, [memberId, viewerMbrId, isStoryPage, showEditControls]);

  useEffect(() => {
    let isMounted = true;
    const fetchTopicsAndCategories = async () => {
      try {
        const [finalTopics, finalCds] = await Promise.all([
          getCachedTopics(),
          getCachedCategories()
        ]);

        if (isMounted) {
          setDbTopics(finalTopics);
          setCategories(finalCds);
          setOpenCategories(prev => {
            if (Object.keys(prev).length > 0) return prev;
            return buildInitialOpenCategories(finalCds);
          });
        }
      } catch (err) {
        console.warn("Could not load topics or categories in MbrStoryIndexPanel:", err);
      }
    };
    fetchTopicsAndCategories();
    fetchStories();

    const handleRefresh = (evt?: Event) => {
      const deletedId = (evt as CustomEvent<{ deletedStoryId?: string }> | undefined)?.detail?.deletedStoryId;
      if (deletedId) {
        setStories((prev) => prev.filter((s) => s.mbrStoryId !== deletedId));
      }
      fetchStories();
    };

    window.addEventListener('stats-updated', handleRefresh);
    window.addEventListener('update-story-editor-content', handleRefresh);
    window.addEventListener('refresh-stories', handleRefresh);
    window.addEventListener('user-switched', handleRefresh);

    return () => {
      isMounted = false;
      window.removeEventListener('stats-updated', handleRefresh);
      window.removeEventListener('update-story-editor-content', handleRefresh);
      window.removeEventListener('refresh-stories', handleRefresh);
      window.removeEventListener('user-switched', handleRefresh);
    };
  }, [fetchStories]);

  const currentActive = (activeTopic || activeSection || 'Profile').toLowerCase();

  // Sort categories according to cdSortOrder (memoized)
  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const orderA = a.cdSortOrder ?? 999;
      const orderB = b.cdSortOrder ?? 999;
      if (orderA !== orderB) return orderA - orderB;
      return (a.cdLabel || a.cdValue || '').localeCompare(b.cdLabel || b.cdValue || '');
    });
  }, [categories]);

  // Group and sort topics by category (memoized)
  const topicsByCategory = useMemo(() => {
    const map = new Map<string, Topic[]>();
    const knownCatCodes = new Set(sortedCategories.map(c => (c.cdValue || '').toUpperCase()));

    dbTopics.forEach(topic => {
      const catCode = (topic.topicCategoryCd || 'OTHER').toUpperCase();
      const targetKey = knownCatCodes.has(catCode) ? catCode : 'OTHER';
      const list = map.get(targetKey) || [];
      list.push(topic);
      map.set(targetKey, list);
    });

    map.forEach((list) => {
      list.sort((a, b) => {
        const ordA = a.topicSortOrder ?? 999;
        const ordB = b.topicSortOrder ?? 999;
        if (ordA !== ordB) return ordA - ordB;
        return (a.topicFullName || a.topicName || '').localeCompare(b.topicFullName || b.topicName || '');
      });
    });

    return map;
  }, [dbTopics, sortedCategories]);

  // Auto-expand category containing current active section if closed
  useEffect(() => {
    if (!currentActive) return;
    for (const [catCode, topicList] of topicsByCategory.entries()) {
      const match = topicList.some(t => 
        (t.topicName && t.topicName.toLowerCase() === currentActive) ||
        (t.topicFullName && t.topicFullName.toLowerCase() === currentActive) ||
        (t.topicId && t.topicId.toLowerCase() === currentActive)
      );
      if (match && !openCategories[catCode]) {
        setOpenCategories(prev => ({ ...prev, [catCode]: true }));
      }
    }
  }, [currentActive, topicsByCategory]);

  const toggleCategory = (catCode: string) => {
    setOpenCategories(prev => ({
      ...prev,
      [catCode]: !prev[catCode]
    }));
  };

  const handleSelectTopic = (rawTopic: Topic) => {
    const topicKey = rawTopic.topicName || rawTopic.topicFullName || rawTopic.topicId;
    const storyTopicItem: StoryTopic = {
      id: topicKey,
      label: rawTopic.topicFullName || rawTopic.topicName || topicKey,
      topicId: rawTopic.topicId,
      chIntentId: rawTopic.chIntentId,
      topicCategoryCd: rawTopic.topicCategoryCd,
      topicSortOrder: rawTopic.topicSortOrder
    };

    if (setActiveTopic) setActiveTopic(topicKey);
    if (setActiveSection) setActiveSection(topicKey);
    if (onSelectTopic) onSelectTopic(storyTopicItem, rawTopic);
  };

  const isStoryPageView = isStoryPage || showEditControls === false;

  // Pre-compute story counts for all topics in a single memoized pass
  const storyCountsByTopicKey = useMemo(() => {
    const countsMap = new Map<string, { total: number; published: number }>();
    const locks = (lockedPanelIds && lockedPanelIds.length > 0) ? lockedPanelIds : (lockedTopicIds || []);

    const checkLocked = (topic: Topic): boolean => {
      const normName = (topic.topicName || '').trim().toLowerCase();
      if (normName === 'profile') return false;
      if (!locks || locks.length === 0) return false;
      const normFullName = (topic.topicFullName || '').trim().toLowerCase();
      const topicId = (topic.topicId || '').trim().toLowerCase();
      return locks.some((lid) => {
        if (typeof lid !== 'string') return false;
        const lower = lid.trim().toLowerCase();
        return (
          lower === normName ||
          lower === normFullName ||
          (topicId && lower === topicId) ||
          (normName.includes(lower) && lower.length > 3) ||
          (normFullName.includes(lower) && lower.length > 3)
        );
      });
    };

    for (const topic of dbTopics) {
      const key = topic.topicId || topic.topicName || '';
      let total = 0;
      let publishedStories = 0;

      for (const s of stories) {
        if (matchStoryToTopic(s, topic)) {
          total += 1;
          if ((s.mbrStoryPublishStatusCd || '').trim().toLowerCase() === 'published') {
            publishedStories += 1;
          }
        }
      }

      if (isStoryPageView) {
        let count = publishedStories;
        if (hasTopicCard(topic) && !checkLocked(topic)) {
          count += 1;
        }
        countsMap.set(key, { total: count, published: count });
      } else {
        countsMap.set(key, { total, published: publishedStories });
      }
    }

    return countsMap;
  }, [dbTopics, stories, isStoryPageView, lockedPanelIds, lockedTopicIds]);

  return (
    <div className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-4 sm:p-5 shadow-[0_8px_20px_rgba(0,0,0,0.01)] flex flex-col gap-3 relative overflow-hidden group/panel select-none">
      {/* Top Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover/panel:opacity-100 transition-opacity" />

      {/* --- PANEL HEADER --- */}
      <div className="flex items-center gap-2 pb-2.5 border-b border-[#EFECE7]">
        <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
        <h3 className="font-serif text-sm font-bold text-slate-800 tracking-tight">
          Story Index
        </h3>
      </div>

      {/* --- CATEGORY ACCORDIONS --- */}
      <div className="flex flex-col gap-1">
        {sortedCategories.map((cat) => {
          const catCode = (cat.cdValue || '').toUpperCase();
          const topicsInCat = topicsByCategory.get(catCode) || [];
          if (topicsInCat.length === 0) return null;

          const isOpen = openCategories[catCode] ?? true;
          const categoryLabel = cat.cdLabel || cat.cdValue || 'Topics';

          return (
            <div key={catCode} className="flex flex-col">
              {/* Category Accordion Header */}
              <button
                type="button"
                onClick={() => toggleCategory(catCode)}
                className="w-full flex items-center justify-between py-1.5 px-2 rounded-xl text-left hover:bg-slate-100/70 transition-colors group cursor-pointer"
                aria-expanded={isOpen}
              >
                <span className="font-serif font-bold text-xs text-slate-800 group-hover:text-slate-950 transition-colors">
                  {categoryLabel}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${
                    isOpen ? 'rotate-180' : 'rotate-0'
                  }`}
                />
              </button>

              {/* Collapsible Topics List */}
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.18, ease: 'easeInOut' }}
                    className="overflow-hidden pl-1 pr-0.5 space-y-0.5 mt-0.5 mb-1.5"
                  >
                    {topicsInCat.map((topic) => {
                      const topicName = topic.topicName || '';
                      const topicFullName = topic.topicFullName || topicName;
                      const isActive = 
                        currentActive === topicName.toLowerCase() ||
                        currentActive === topicFullName.toLowerCase() ||
                        (topic.topicId && currentActive === topic.topicId.toLowerCase()) ||
                        (currentActive === 'profile' && topicName.toLowerCase() === 'profile') ||
                        (currentActive === 'family' && topicName.toLowerCase() === 'family') ||
                        (currentActive === 'residencies' && topicName.toLowerCase() === 'residencies') ||
                        ((currentActive === 'hobbies' || currentActive === 'activities') && topicName.toLowerCase() === 'activities');

                      const { icon: IconComponent, colorClass } = getTopicIconDetails(topicName, topicFullName);
                      const counts = storyCountsByTopicKey.get(topic.topicId || topicName) || { total: 0, published: 0 };
                      const { total: totalCount, published: publishedCount } = counts;

                      return (
                        <button
                          key={topic.topicId || topicName}
                          type="button"
                          onClick={() => handleSelectTopic(topic)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left text-xs font-serif transition-all duration-150 cursor-pointer ${
                            isActive
                              ? 'text-slate-950 font-bold bg-slate-200/90 ring-1 ring-slate-300/80 shadow-xs'
                              : 'text-slate-650 hover:text-slate-850 hover:bg-slate-100/70'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1 pr-1.5">
                            <IconComponent className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />
                            <span className="truncate">{topicFullName}</span>
                          </div>
                          {isStoryPageView ? (
                            publishedCount > 0 && (
                              <div className={`flex items-center gap-0.5 text-[10px] sm:text-[10.5px] font-mono font-medium shrink-0 select-none ${
                                isActive ? 'text-slate-700 font-semibold' : 'text-slate-500'
                              }`}>
                                <span>{publishedCount}</span>
                                <Globe className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600 shrink-0 inline-block ml-0.5" />
                              </div>
                            )
                          ) : (
                            totalCount > 0 && (
                              <div className={`flex items-center gap-0.5 text-[10px] sm:text-[10.5px] font-mono font-medium shrink-0 select-none ${
                                isActive ? 'text-slate-700 font-semibold' : 'text-slate-500'
                              }`}>
                                <span>{publishedCount}</span>
                                <Globe className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-emerald-600 shrink-0 inline-block mx-0.5" />
                                <span>/ {totalCount}</span>
                              </div>
                            )
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <AdminComponentTag name="mbrStoryIndexPanel" />
    </div>
  );
}

export { MbrStoryIndexPanel, MbrStoryIndexPanel as mbrStoryIndexPanel, MbrStoryIndexPanel as SbStoryIndexPanel };
