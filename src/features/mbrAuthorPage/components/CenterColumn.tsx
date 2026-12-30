import React, { useState, useEffect, lazy, Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import AuthorTopicHeaderPanel from './AuthorTopicHeaderPanel';
import AuthorAllStoriesPanel from './AuthorAllStoriesPanel';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { taskApi, Topic, matchTopicByName, DEFAULT_TOPIC_LOOKUP } from '@/src/services/api';

// Lazy-load topic subordinate panels, StoryEditorPanel (7k LOC), StoryMate, and Spark cards on demand
const StoryMatePanel = lazy(() => import('./StoryMatePanel'));
const StoryEditorPanel = lazy(() => import('./StoryEditorPanel'));
const StorySparkCard = lazy(() => import('./StorySparkCard'));
const StorySparkQuestionCard = lazy(() => import('./StorySparkQuestionCard'));
const MbrProfilePanel = lazy(() => import('@/src/components/mbrProfilePanel'));
const MbrStoryFamilyPanel = lazy(() => import('@/src/components/mbrStoryFamilyPanel'));
const MbrStoryResidencePanel = lazy(() => import('@/src/components/mbrStoryResidencePanel'));
const MbrStoryActivityPanel = lazy(() => import('@/src/components/mbrStoryActivityPanel'));
const MbrStoryAchievementPanel = lazy(() => import('@/src/components/mbrStoryAchievementPanel'));
const MbrStoryEducationPanel = lazy(() => import('@/src/components/mbrStoryEducationPanel'));
const MbrStoryEmploymentPanel = lazy(() => import('@/src/components/mbrStoryEmploymentPanel'));
const MbrStoryRelationshipsPanel = lazy(() => import('@/src/components/mbrStoryRelationshipsPanel'));
const MbrStoryTripsPanel = lazy(() => import('@/src/components/mbrStoryTripsPanel'));
const MbrStoryHealthPanel = lazy(() => import('@/src/components/mbrStoryHealthPanel'));
const MbrStorySpecialEventsPanel = lazy(() => import('@/src/components/mbrStorySpecialEventsPanel'));

const PanelFallback = () => (
  <div className="bg-white dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl p-8 flex items-center justify-center">
    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
  </div>
);

interface CenterColumnProps {
  isSandbox: boolean;
  activeSection: string;
  activeContent: string[];
  onClickBack: () => void;
  onSaveActiveContent: (newContent: string[]) => void;
  onClickAuthorProfile?: () => void;
  hideDesktopHeader?: boolean;
}

const TOPIC_DETAILS: Record<string, { topicId: string; topicTitle: string; componentName: string; chIntentId?: string }> = {
  family: { topicId: DEFAULT_TOPIC_LOOKUP.family.topicId, topicTitle: 'Family', componentName: 'sbMbrStryFamly', chIntentId: DEFAULT_TOPIC_LOOKUP.family.chIntentId },
  relationships: { topicId: DEFAULT_TOPIC_LOOKUP.relationships.topicId, topicTitle: 'Relationships', componentName: 'sbMbrStryRelationships', chIntentId: DEFAULT_TOPIC_LOOKUP.relationships.chIntentId },
  relationship: { topicId: DEFAULT_TOPIC_LOOKUP.relationships.topicId, topicTitle: 'Relationships', componentName: 'sbMbrStryRelationships', chIntentId: DEFAULT_TOPIC_LOOKUP.relationships.chIntentId },
  residencies: { topicId: DEFAULT_TOPIC_LOOKUP.residencies.topicId, topicTitle: 'Residencies', componentName: 'sbMbrStryResidence', chIntentId: DEFAULT_TOPIC_LOOKUP.residencies.chIntentId },
  residence: { topicId: DEFAULT_TOPIC_LOOKUP.residencies.topicId, topicTitle: 'Residencies', componentName: 'sbMbrStryResidence', chIntentId: DEFAULT_TOPIC_LOOKUP.residencies.chIntentId },
  trips: { topicId: DEFAULT_TOPIC_LOOKUP.trips.topicId, topicTitle: 'Trips and Vacations', componentName: 'sbMbrStryTrips', chIntentId: DEFAULT_TOPIC_LOOKUP.trips.chIntentId },
  vacations: { topicId: DEFAULT_TOPIC_LOOKUP.vacations.topicId, topicTitle: 'Trips and Vacations', componentName: 'sbMbrStryTrips', chIntentId: DEFAULT_TOPIC_LOOKUP.vacations.chIntentId },
  'trips and vacations': { topicId: DEFAULT_TOPIC_LOOKUP['trips and vacations'].topicId, topicTitle: 'Trips and Vacations', componentName: 'sbMbrStryTrips', chIntentId: DEFAULT_TOPIC_LOOKUP['trips and vacations'].chIntentId },
  'trips & vacations': { topicId: DEFAULT_TOPIC_LOOKUP['trips & vacations'].topicId, topicTitle: 'Trips and Vacations', componentName: 'sbMbrStryTrips', chIntentId: DEFAULT_TOPIC_LOOKUP['trips & vacations'].chIntentId },
  health: { topicId: DEFAULT_TOPIC_LOOKUP.health.topicId, topicTitle: 'Health', componentName: 'sbMbrStryHealth', chIntentId: DEFAULT_TOPIC_LOOKUP.health.chIntentId },
  wellness: { topicId: DEFAULT_TOPIC_LOOKUP.wellness.topicId, topicTitle: 'Health', componentName: 'sbMbrStryHealth', chIntentId: DEFAULT_TOPIC_LOOKUP.wellness.chIntentId },
  'health and wellness': { topicId: DEFAULT_TOPIC_LOOKUP['health and wellness'].topicId, topicTitle: 'Health', componentName: 'sbMbrStryHealth', chIntentId: DEFAULT_TOPIC_LOOKUP['health and wellness'].chIntentId },
  'health & wellness': { topicId: DEFAULT_TOPIC_LOOKUP['health & wellness'].topicId, topicTitle: 'Health', componentName: 'sbMbrStryHealth', chIntentId: DEFAULT_TOPIC_LOOKUP['health & wellness'].chIntentId },
  'special events': { topicId: DEFAULT_TOPIC_LOOKUP['special events'].topicId, topicTitle: 'Special Events', componentName: 'sbMbrStrySpecialEvents', chIntentId: DEFAULT_TOPIC_LOOKUP['special events'].chIntentId },
  event: { topicId: DEFAULT_TOPIC_LOOKUP.event.topicId, topicTitle: 'Event', componentName: 'sbMbrStoryEvent', chIntentId: DEFAULT_TOPIC_LOOKUP.event.chIntentId },
  events: { topicId: DEFAULT_TOPIC_LOOKUP.events.topicId, topicTitle: 'Event', componentName: 'sbMbrStoryEvent', chIntentId: DEFAULT_TOPIC_LOOKUP.events.chIntentId },
  journal: { topicId: DEFAULT_TOPIC_LOOKUP.journal.topicId, topicTitle: 'Journal', componentName: 'sbMbrStoryJournal', chIntentId: DEFAULT_TOPIC_LOOKUP.journal.chIntentId },
  journals: { topicId: DEFAULT_TOPIC_LOOKUP.journals.topicId, topicTitle: 'Journal', componentName: 'sbMbrStoryJournal', chIntentId: DEFAULT_TOPIC_LOOKUP.journals.chIntentId },
  'general living': { topicId: DEFAULT_TOPIC_LOOKUP['general living'].topicId, topicTitle: 'General Living', componentName: 'sbMbrStoryGeneralLiving', chIntentId: DEFAULT_TOPIC_LOOKUP['general living'].chIntentId },
  generalliving: { topicId: DEFAULT_TOPIC_LOOKUP.generalliving.topicId, topicTitle: 'General Living', componentName: 'sbMbrStoryGeneralLiving', chIntentId: DEFAULT_TOPIC_LOOKUP.generalliving.chIntentId },
  'special event': { topicId: DEFAULT_TOPIC_LOOKUP['special event'].topicId, topicTitle: 'Special Events', componentName: 'sbMbrStrySpecialEvents', chIntentId: DEFAULT_TOPIC_LOOKUP['special event'].chIntentId },
  specialevents: { topicId: DEFAULT_TOPIC_LOOKUP.specialevents.topicId, topicTitle: 'Special Events', componentName: 'sbMbrStrySpecialEvents', chIntentId: DEFAULT_TOPIC_LOOKUP.specialevents.chIntentId },
  'special-events': { topicId: DEFAULT_TOPIC_LOOKUP['special-events'].topicId, topicTitle: 'Special Events', componentName: 'sbMbrStrySpecialEvents', chIntentId: DEFAULT_TOPIC_LOOKUP['special-events'].chIntentId },
  milestones: { topicId: DEFAULT_TOPIC_LOOKUP.milestones.topicId, topicTitle: 'Special Events', componentName: 'sbMbrStrySpecialEvents', chIntentId: DEFAULT_TOPIC_LOOKUP.milestones.chIntentId },
  celebrations: { topicId: DEFAULT_TOPIC_LOOKUP.celebrations.topicId, topicTitle: 'Special Events', componentName: 'sbMbrStrySpecialEvents', chIntentId: DEFAULT_TOPIC_LOOKUP.celebrations.chIntentId },
  hobbies: { topicId: DEFAULT_TOPIC_LOOKUP.activities.topicId, topicTitle: 'Activities and Hobbies', componentName: 'sbMbrStryActivity', chIntentId: DEFAULT_TOPIC_LOOKUP.activities.chIntentId },
  activities: { topicId: DEFAULT_TOPIC_LOOKUP.activities.topicId, topicTitle: 'Activities and Hobbies', componentName: 'sbMbrStryActivity', chIntentId: DEFAULT_TOPIC_LOOKUP.activities.chIntentId },
  activity: { topicId: DEFAULT_TOPIC_LOOKUP.activities.topicId, topicTitle: 'Activities and Hobbies', componentName: 'sbMbrStryActivity', chIntentId: DEFAULT_TOPIC_LOOKUP.activities.chIntentId },
  achievements: { topicId: DEFAULT_TOPIC_LOOKUP.achievements.topicId, topicTitle: 'Achievements', componentName: 'sbMbrStryAchievement', chIntentId: DEFAULT_TOPIC_LOOKUP.achievements.chIntentId },
  achievement: { topicId: DEFAULT_TOPIC_LOOKUP.achievements.topicId, topicTitle: 'Achievements', componentName: 'sbMbrStryAchievement', chIntentId: DEFAULT_TOPIC_LOOKUP.achievements.chIntentId },
  education: { topicId: DEFAULT_TOPIC_LOOKUP.education.topicId, topicTitle: 'Education and Training', componentName: 'sbMbrStryEducation', chIntentId: DEFAULT_TOPIC_LOOKUP.education.chIntentId },
  employment: { topicId: DEFAULT_TOPIC_LOOKUP.employment.topicId, topicTitle: 'Employment and Career', componentName: 'sbMbrStryEmployment', chIntentId: DEFAULT_TOPIC_LOOKUP.employment.chIntentId },
  'fads and trends': { topicId: '6635482f-24c8-4fdd-83d0-c5f86e22442f', topicTitle: 'Fads and Trends', componentName: 'sbMbrStryFadsAndTrends', chIntentId: DEFAULT_TOPIC_LOOKUP['fads and trends']?.chIntentId },
  'fads & trends': { topicId: '6635482f-24c8-4fdd-83d0-c5f86e22442f', topicTitle: 'Fads and Trends', componentName: 'sbMbrStryFadsAndTrends', chIntentId: DEFAULT_TOPIC_LOOKUP['fads & trends']?.chIntentId },
  fads: { topicId: '6635482f-24c8-4fdd-83d0-c5f86e22442f', topicTitle: 'Fads and Trends', componentName: 'sbMbrStryFadsAndTrends', chIntentId: DEFAULT_TOPIC_LOOKUP.fads?.chIntentId },
  trends: { topicId: '6635482f-24c8-4fdd-83d0-c5f86e22442f', topicTitle: 'Fads and Trends', componentName: 'sbMbrStryFadsAndTrends', chIntentId: DEFAULT_TOPIC_LOOKUP.trends?.chIntentId },
  'movies and tv': { topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e', topicTitle: 'Movies and TV', componentName: 'sbMbrStryMoviesAndTv', chIntentId: DEFAULT_TOPIC_LOOKUP['movies and tv']?.chIntentId },
  'movies & tv': { topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e', topicTitle: 'Movies and TV', componentName: 'sbMbrStryMoviesAndTv', chIntentId: DEFAULT_TOPIC_LOOKUP['movies & tv']?.chIntentId },
  movies: { topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e', topicTitle: 'Movies and TV', componentName: 'sbMbrStryMoviesAndTv', chIntentId: DEFAULT_TOPIC_LOOKUP.movies?.chIntentId },
  tv: { topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e', topicTitle: 'Movies and TV', componentName: 'sbMbrStryMoviesAndTv', chIntentId: DEFAULT_TOPIC_LOOKUP.tv?.chIntentId },
  television: { topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e', topicTitle: 'Movies and TV', componentName: 'sbMbrStryMoviesAndTv', chIntentId: DEFAULT_TOPIC_LOOKUP.television?.chIntentId },
  'movies and television': { topicId: '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e', topicTitle: 'Movies and TV', componentName: 'sbMbrStryMoviesAndTv', chIntentId: DEFAULT_TOPIC_LOOKUP['movies and television']?.chIntentId },
  music: { topicId: 'b24de4f6-9029-4665-94bf-f42630baee61', topicTitle: 'Music', componentName: 'sbMbrStryMusic', chIntentId: DEFAULT_TOPIC_LOOKUP.music?.chIntentId },
  songs: { topicId: 'b24de4f6-9029-4665-94bf-f42630baee61', topicTitle: 'Music', componentName: 'sbMbrStryMusic', chIntentId: DEFAULT_TOPIC_LOOKUP.songs?.chIntentId },
  'news of the times': { topicId: '99e16767-c945-47f9-8e5e-21c309cceac3', topicTitle: 'News of the Times', componentName: 'sbMbrStryNewsOfTheTimes', chIntentId: DEFAULT_TOPIC_LOOKUP['news of the times']?.chIntentId },
  'news of times': { topicId: '99e16767-c945-47f9-8e5e-21c309cceac3', topicTitle: 'News of the Times', componentName: 'sbMbrStryNewsOfTheTimes', chIntentId: DEFAULT_TOPIC_LOOKUP['news of times']?.chIntentId },
  news: { topicId: '99e16767-c945-47f9-8e5e-21c309cceac3', topicTitle: 'News of the Times', componentName: 'sbMbrStryNewsOfTheTimes', chIntentId: DEFAULT_TOPIC_LOOKUP.news?.chIntentId },
  'pop culture': { topicId: '40b046fa-cfae-4821-b3b8-17fda934a61a', topicTitle: 'Pop Culture', componentName: 'sbMbrStryPopCulture', chIntentId: DEFAULT_TOPIC_LOOKUP['pop culture']?.chIntentId },
  popculture: { topicId: '40b046fa-cfae-4821-b3b8-17fda934a61a', topicTitle: 'Pop Culture', componentName: 'sbMbrStryPopCulture', chIntentId: DEFAULT_TOPIC_LOOKUP.popculture?.chIntentId },
  'pop-culture': { topicId: '40b046fa-cfae-4821-b3b8-17fda934a61a', topicTitle: 'Pop Culture', componentName: 'sbMbrStryPopCulture', chIntentId: DEFAULT_TOPIC_LOOKUP['pop culture']?.chIntentId },
  sports: { topicId: 'eeecb988-25d8-45d4-9304-e040aa14a326', topicTitle: 'Sports', componentName: 'sbMbrStrySports', chIntentId: DEFAULT_TOPIC_LOOKUP.sports?.chIntentId },
  sport: { topicId: 'eeecb988-25d8-45d4-9304-e040aa14a326', topicTitle: 'Sports', componentName: 'sbMbrStrySports', chIntentId: DEFAULT_TOPIC_LOOKUP.sport?.chIntentId },
  athletics: { topicId: 'eeecb988-25d8-45d4-9304-e040aa14a326', topicTitle: 'Sports', componentName: 'sbMbrStrySports', chIntentId: DEFAULT_TOPIC_LOOKUP.athletics?.chIntentId },
  technology: { topicId: '74e60a94-dd9e-4148-a084-86d41ed9998a', topicTitle: 'Technology', componentName: 'sbMbrStryTechnology', chIntentId: DEFAULT_TOPIC_LOOKUP.technology?.chIntentId },
  tech: { topicId: '74e60a94-dd9e-4148-a084-86d41ed9998a', topicTitle: 'Technology', componentName: 'sbMbrStryTechnology', chIntentId: DEFAULT_TOPIC_LOOKUP.tech?.chIntentId },
  computers: { topicId: '74e60a94-dd9e-4148-a084-86d41ed9998a', topicTitle: 'Technology', componentName: 'sbMbrStryTechnology', chIntentId: DEFAULT_TOPIC_LOOKUP.computers?.chIntentId },
  inventions: { topicId: '74e60a94-dd9e-4148-a084-86d41ed9998a', topicTitle: 'Technology', componentName: 'sbMbrStryTechnology', chIntentId: DEFAULT_TOPIC_LOOKUP.inventions?.chIntentId },
  childhood: { topicId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28', topicTitle: 'Childhood', componentName: 'sbMbrStryChildhood', chIntentId: DEFAULT_TOPIC_LOOKUP.childhood?.chIntentId },
  childhoood: { topicId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28', topicTitle: 'Childhood', componentName: 'sbMbrStryChildhood', chIntentId: DEFAULT_TOPIC_LOOKUP.childhoood?.chIntentId },
  youth: { topicId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28', topicTitle: 'Childhood', componentName: 'sbMbrStryChildhood', chIntentId: DEFAULT_TOPIC_LOOKUP.youth?.chIntentId },
  'early years': { topicId: 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28', topicTitle: 'Childhood', componentName: 'sbMbrStryChildhood', chIntentId: DEFAULT_TOPIC_LOOKUP['early years']?.chIntentId },
  'life reflections': { topicId: '4cd7ccff-0617-445c-ae72-173daa059500', topicTitle: 'Life Reflections', componentName: 'sbMbrStryLifeReflections', chIntentId: DEFAULT_TOPIC_LOOKUP['life reflections']?.chIntentId },
  'life reflection': { topicId: '4cd7ccff-0617-445c-ae72-173daa059500', topicTitle: 'Life Reflections', componentName: 'sbMbrStryLifeReflections', chIntentId: DEFAULT_TOPIC_LOOKUP['life reflection']?.chIntentId },
  reflections: { topicId: '4cd7ccff-0617-445c-ae72-173daa059500', topicTitle: 'Life Reflections', componentName: 'sbMbrStryLifeReflections', chIntentId: DEFAULT_TOPIC_LOOKUP.reflections?.chIntentId },
  reflection: { topicId: '4cd7ccff-0617-445c-ae72-173daa059500', topicTitle: 'Life Reflections', componentName: 'sbMbrStryLifeReflections', chIntentId: DEFAULT_TOPIC_LOOKUP.reflection?.chIntentId },
  other: { topicId: DEFAULT_TOPIC_LOOKUP.other.topicId, topicTitle: 'Other', componentName: 'sbMbrStryCustom', chIntentId: DEFAULT_TOPIC_LOOKUP.other.chIntentId },
  custom: { topicId: DEFAULT_TOPIC_LOOKUP.custom.topicId, topicTitle: 'Other', componentName: 'sbMbrStryCustom', chIntentId: DEFAULT_TOPIC_LOOKUP.custom.chIntentId },
  profile: { topicId: DEFAULT_TOPIC_LOOKUP.profile.topicId, topicTitle: 'Profile', componentName: 'SbMbrProfile', chIntentId: DEFAULT_TOPIC_LOOKUP.profile.chIntentId },
  sparks: { topicId: 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e', topicTitle: 'Sparks', componentName: 'mbrStorySpark', chIntentId: undefined },
  'question spark': { topicId: 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e', topicTitle: 'Sparks', componentName: 'mbrStorySpark', chIntentId: undefined },
  'question sparks': { topicId: 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e', topicTitle: 'Sparks', componentName: 'mbrStorySpark', chIntentId: undefined },
  spark: { topicId: 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e', topicTitle: 'Sparks', componentName: 'mbrStorySpark', chIntentId: undefined },
};

export default function CenterColumn({
  isSandbox,
  activeSection,
  activeContent,
  onClickBack,
  onSaveActiveContent,
  onClickAuthorProfile,
  hideDesktopHeader = false
}: CenterColumnProps) {
  const [dbTopics, setDbTopics] = useState<Topic[]>([]);
  const [showStoryMate, setShowStoryMate] = useState(false);
  const [isStoryEditing, setIsStoryEditing] = useState(false);
  const [subordinateId, setSubordinateId] = useState<string | null>(null);
  const [subordinateName, setSubordinateName] = useState<string | undefined>(undefined);

  // Load topics from topic table
  useEffect(() => {
    let isMounted = true;
    const fetchTopics = async () => {
      try {
        const fetched = await taskApi.getTopics();
        if (Array.isArray(fetched) && fetched.length > 0 && isMounted) {
          setDbTopics(fetched);
        }
      } catch (err) {
        console.warn("Could not load topics in CenterColumn:", err);
      }
    };
    fetchTopics();
    return () => { isMounted = false; };
  }, []);

  // StoryMate panel configuration
  const [storyMateConfig, setStoryMateConfig] = useState<{
    componentName?: string;
    topicId?: string;
    topicTitle?: string;
    activeStoryId?: string;
    mbrStoryThreadID?: string;
    chIntentId?: string;
    storyTitle?: string;
    storyContent?: string;
    topicCustomName?: string;
    topicCustomTopicDesc?: string;
    topicCustomId?: string;
    subordinateId?: string;
  } | null>(null);

  // Reset subordinate filter and StoryMate state whenever active section changes
  useEffect(() => {
    setShowStoryMate(false);
    setIsStoryEditing(false);
    setStoryMateConfig(null);
    setSubordinateId(null);
    setSubordinateName(undefined);
  }, [activeSection]);

  const rawSec = (activeSection || '').trim().toLowerCase();
  const isInfoCardOnly = rawSec.startsWith('infocard:');
  const sec = isInfoCardOnly ? rawSec.slice('infocard:'.length) : rawSec;
  const effectiveSectionForTopic = isInfoCardOnly ? sec : activeSection;
  const matchedTopic = sec ? matchTopicByName(effectiveSectionForTopic, dbTopics) : undefined;

  const fallbackInfo = TOPIC_DETAILS[sec] || {
    topicId: sec,
    topicTitle: activeSection || 'Section',
    componentName: `sbMbrStry${activeSection}`,
    chIntentId: undefined
  };

  const currentTopicId = matchedTopic?.topicId || fallbackInfo.topicId;
  const currentChIntentId = matchedTopic?.chIntentId || fallbackInfo.chIntentId;
  const currentTopicTitle = matchedTopic?.topicFullName || matchedTopic?.topicName || fallbackInfo.topicTitle;
  const currentComponentName = fallbackInfo.componentName;

  const isStandardTopic = [
    'family', 'relationships', 'relationship', 'residencies',
    'trips', 'vacations', 'trips and vacations', 'trips & vacations',
    'health', 'wellness', 'health and wellness', 'health & wellness',
    'special events', 'special event', 'specialevents', 'special-events', 'milestones', 'celebrations',
    'event', 'events',
    'journal', 'journals',
    'general living', 'generalliving', 'general_living',
    'hobbies', 'activities', 'achievements', 'education', 'employment',
    'fads and trends', 'fads & trends', 'fads', 'trends',
    'movies and tv', 'movies & tv', 'movies', 'tv', 'television', 'movies and television',
    'music', 'songs',
    'news of the times', 'news of times', 'news',
    'pop culture', 'popculture', 'pop-culture',
    'sports', 'sport', 'athletics',
    'technology', 'tech', 'computers', 'inventions',
    'childhood', 'childhoood', 'youth', 'early years',
    'life reflections', 'life reflection', 'reflections', 'reflection',
    'sparks', 'question spark', 'spark', 'question sparks',
    'other', 'custom'
  ].includes(sec) || currentTopicId === '5d8f6cc7-0db2-4df5-af9b-be55758faca7' || currentTopicId === 'a7c2e940-6b31-4f82-9d15-2e8a4c71b001' || currentTopicId === 'd0f51c73-9e64-4cb5-8048-51bd7fa4e004' || currentTopicId === 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e' || currentTopicId === '5cd2052b-28fc-434f-9ce4-4358ff944576' || currentTopicId === '273184ab-e09d-49ef-b416-3fc3ba0a8161' || currentTopicId === '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff' || currentTopicId === '6635482f-24c8-4fdd-83d0-c5f86e22442f' || currentTopicId === '04ab0c6a-a9ab-4637-ab8d-a7bf06e2937e' || currentTopicId === 'b24de4f6-9029-4665-94bf-f42630baee61' || currentTopicId === '99e16767-c945-47f9-8e5e-21c309cceac3' || currentTopicId === '40b046fa-cfae-4821-b3b8-17fda934a61a' || currentTopicId === 'eeecb988-25d8-45d4-9304-e040aa14a326' || currentTopicId === '74e60a94-dd9e-4148-a084-86d41ed9998a' || currentTopicId === 'd38d5f71-bbb1-4b84-bcc6-63ed19ce7c28' || currentTopicId === '4cd7ccff-0617-445c-ae72-173daa059500';

  useEffect(() => {
    const handleOpen = (e: any) => {
      const detail = e?.detail || {};
      const secKey = sec || (activeSection || '').toLowerCase();
      const resolvedFallback = DEFAULT_TOPIC_LOOKUP[secKey]?.chIntentId || TOPIC_DETAILS[secKey]?.chIntentId;
      const effectiveIntent = detail.chIntentId || currentChIntentId || resolvedFallback;
      const effectiveTopicId = detail.topicId || currentTopicId || DEFAULT_TOPIC_LOOKUP[secKey]?.topicId;
      const effectiveCompName = detail.componentName || currentComponentName || TOPIC_DETAILS[secKey]?.componentName;
      const effectiveTitle = detail.topicTitle || currentTopicTitle || TOPIC_DETAILS[secKey]?.topicTitle;

      setStoryMateConfig({
        componentName: effectiveCompName,
        topicId: effectiveTopicId,
        topicTitle: effectiveTitle,
        activeStoryId: detail.activeStoryId,
        mbrStoryThreadID: detail.mbrStoryThreadID,
        chIntentId: effectiveIntent,
        storyTitle: detail.storyTitle,
        storyContent: detail.storyContent,
        topicCustomName: detail.topicCustomName || detail.mbrCustomTopicName,
        topicCustomTopicDesc: detail.topicCustomTopicDesc || detail.topicCustomDesc || detail.mbrCustomTopicDesc || detail.topicCustomTipicDesc,
        topicCustomId: detail.topicCustomId || detail.mbrCustomTopicId || detail.subordinateId,
        subordinateId: detail.subordinateId || detail.mbrStorySubordinateId,
      });
      setIsStoryEditing(true);
      setShowStoryMate(true);
      setTimeout(() => {
        const el = document.getElementById('story-mate-panel');
        if (el) {
          const headerOffset = 96;
          const top = el.getBoundingClientRect().top + window.scrollY - headerOffset;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      }, 120);
    };
    const handleCloseStoryMate = () => {
      setShowStoryMate(false);
      setStoryMateConfig(null);
    };
    const handleEditModeChanged = (e: any) => {
      const editing = Boolean(e?.detail?.isEditing);
      setIsStoryEditing(editing);
      if (!editing) {
        setShowStoryMate(false);
        setStoryMateConfig(null);
      }
    };
    window.addEventListener('open-story-mate', handleOpen);
    window.addEventListener('close-story-mate', handleCloseStoryMate);
    window.addEventListener('story-editor-edit-mode-changed', handleEditModeChanged);
    const handleSyncStoryMateContent = (e: any) => {
      const nextContent = e?.detail?.content;
      if (typeof nextContent === 'string') {
        setStoryMateConfig((prev) => (prev ? { ...prev, storyContent: nextContent } : prev));
      }
    };
    window.addEventListener('update-story-editor-content', handleSyncStoryMateContent);
    window.addEventListener('story-editor-content-changed', handleSyncStoryMateContent);
    return () => {
      window.removeEventListener('open-story-mate', handleOpen);
      window.removeEventListener('close-story-mate', handleCloseStoryMate);
      window.removeEventListener('story-editor-edit-mode-changed', handleEditModeChanged);
      window.removeEventListener('update-story-editor-content', handleSyncStoryMateContent);
      window.removeEventListener('story-editor-content-changed', handleSyncStoryMateContent);
    };
  }, [activeSection, sec, currentTopicId, currentChIntentId, currentTopicTitle, currentComponentName]);

  useEffect(() => {
    const handleOpenEditor = (e: any) => {
      const detail = e.detail || {};
      if (detail.subordinateId || detail.mbrStorySubordinateId) {
        setSubordinateId(detail.subordinateId || detail.mbrStorySubordinateId);
      } else {
        setSubordinateId(null);
      }
      if (detail.subordinateName) {
        setSubordinateName(detail.subordinateName);
      } else {
        setSubordinateName(undefined);
      }
      setTimeout(() => {
        const el = document.getElementById('story-editor-panel');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    };

    window.addEventListener('open-story-editor', handleOpenEditor);
    window.addEventListener('open-topic-stories', handleOpenEditor);
    return () => {
      window.removeEventListener('open-story-editor', handleOpenEditor);
      window.removeEventListener('open-topic-stories', handleOpenEditor);
    };
  }, [activeSection]);

  return (
    <div className="gap-3 lg:gap-6 flex flex-col relative">
      {/* --- TOPIC HEADER PANEL (Hidden on desktop when lifted to top row alongside AuthorPageHeaderPanel) --- */}
      <AuthorTopicHeaderPanel
        activeSection={effectiveSectionForTopic}
        currentTopicId={currentTopicId}
        className={hideDesktopHeader ? 'lg:hidden !mb-0' : '!mb-0'}
      />

      {/* --- BACK TO AUTHOR HOME BUTTON (Shown whenever a story topic or InfoCard is displayed) --- */}
      {Boolean(sec) && (
        <div className="flex items-center -mt-2">
          <button
            type="button"
            onClick={() => {
              try {
                sessionStorage.removeItem('sb_author_active_section');
              } catch {}
              window.dispatchEvent(
                new CustomEvent('author-navigate-section', {
                  detail: { section: '' },
                })
              );
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#EFECE4] to-[#E9EFF8] hover:from-blue-100/90 hover:to-indigo-100/90 dark:from-slate-800 dark:to-slate-800/90 dark:hover:from-blue-950/60 dark:hover:to-indigo-950/60 text-slate-800 dark:text-slate-100 hover:text-blue-800 dark:hover:text-blue-200 border border-[#D8D0C2] dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 text-xs font-serif font-semibold shadow-2xs transition-all cursor-pointer active:scale-95"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Back to Author Home</span>
          </button>
        </div>
      )}

      {/* --- DEFAULT AUTHOR VIEW: COMPACT MEMBER STORIES LIST (when no topic is chosen yet) --- */}
      {!sec && (
        <AuthorAllStoriesPanel isSandbox={isSandbox} dbTopics={dbTopics} />
      )}

      {/* --- TOPIC SUBORDINATE PANELS (InfoCard Index items only render when opened from InfoCard Index) --- */}
      <Suspense fallback={<PanelFallback />}>
      {isInfoCardOnly && sec === 'profile' && (
        <MbrProfilePanel
          isSandbox={isSandbox}
          showConnectButton={false}
          showReadStoryButton={false}
          onClickAuthorProfile={onClickAuthorProfile}
        />
      )}

      {isInfoCardOnly && sec === 'family' && (
        <MbrStoryFamilyPanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {isInfoCardOnly && (sec === 'relationships' || sec === 'relationship') && (
        <MbrStoryRelationshipsPanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {isInfoCardOnly && (sec === 'residencies' || sec === 'residence') && (
        <MbrStoryResidencePanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {isInfoCardOnly && (sec === 'trips' || sec === 'vacations' || sec === 'trips and vacations' || sec === 'trips & vacations' || currentTopicId === '5cd2052b-28fc-434f-9ce4-4358ff944576') && (
        <MbrStoryTripsPanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {isInfoCardOnly && (sec === 'health' || sec === 'wellness' || sec === 'health and wellness' || sec === 'health & wellness' || currentTopicId === '273184ab-e09d-49ef-b416-3fc3ba0a8161') && (
        <MbrStoryHealthPanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {(sec === 'special events' || sec === 'special event' || sec === 'specialevents' || sec === 'special-events' || sec === 'milestones' || sec === 'celebrations' || currentTopicId === '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff') && (
        <MbrStorySpecialEventsPanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {isInfoCardOnly && (sec === 'hobbies' || sec === 'activities' || sec === 'activity') && (
        <MbrStoryActivityPanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {(sec === 'achievements' || sec === 'achievement') && (
        <MbrStoryAchievementPanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {isInfoCardOnly && sec === 'education' && (
        <MbrStoryEducationPanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {isInfoCardOnly && sec === 'employment' && (
        <MbrStoryEmploymentPanel
          topicId={currentTopicId}
          chIntentId={currentChIntentId}
          isSandbox={isSandbox}
        />
      )}

      {/* --- STORY SPARK CARD & STORY EDITOR PANEL (Automatically shown for topic, hidden in InfoCard-only view) --- */}
      {isStandardTopic && !isInfoCardOnly && (
        <div className="flex flex-col gap-3">
          <div data-coach-mark="author-story-spark-card">
            {sec === 'sparks' ||
            sec === 'question spark' ||
            sec === 'spark' ||
            sec === 'question sparks' ||
            (currentTopicTitle || '').toLowerCase() === 'sparks' ||
            (currentTopicTitle || '').toLowerCase() === 'question spark' ||
            (currentTopicTitle || '').toLowerCase() === 'spark' ||
            currentTopicId === 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e' ? (
              <StorySparkQuestionCard
                topicId={currentTopicId}
                topicTitle={currentTopicTitle}
                isSandbox={isSandbox}
                onSelectIdea={(ideaQuestion, spark) => {
                  window.dispatchEvent(
                    new CustomEvent('start-story-from-spark-idea', {
                      detail: {
                        ideaQuestion,
                        spark,
                        topicId: currentTopicId,
                        topicTitle: currentTopicTitle
                      }
                    })
                  );
                }}
              />
            ) : (
              <StorySparkCard
                topicId={currentTopicId}
                topicTitle={currentTopicTitle}
                isSandbox={isSandbox}
                onSelectIdea={(ideaQuestion, spark) => {
                  window.dispatchEvent(
                    new CustomEvent('start-story-from-spark-idea', {
                      detail: {
                        ideaQuestion,
                        spark,
                        topicId: currentTopicId,
                        topicTitle: currentTopicTitle
                      }
                    })
                  );
                }}
              />
            )}
          </div>

          <div id="story-editor-panel" data-coach-mark="author-story-editor">
            <StoryEditorPanel
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              topicTitle={currentTopicTitle}
              componentName={currentComponentName}
              subordinateId={subordinateId || undefined}
              subordinateName={subordinateName}
              isSandbox={isSandbox}
              onEditingChange={(editing) => {
                setIsStoryEditing(editing);
                if (!editing) {
                  setShowStoryMate(false);
                  setStoryMateConfig(null);
                }
              }}
              onClose={() => {
                setSubordinateId(null);
                setSubordinateName(undefined);
              }}
            />
          </div>
        </div>
      )}

      {/* --- STORY MATE PANEL (Only visible when story is in edit mode) --- */}
      {showStoryMate && isStoryEditing && (
        <StoryMatePanel
          key={`${storyMateConfig?.chIntentId || currentChIntentId}_${storyMateConfig?.activeStoryId || 'new'}_${storyMateConfig?.componentName || currentComponentName}`}
          memberName="Eleanor"
          componentName={storyMateConfig?.componentName || currentComponentName}
          topicId={storyMateConfig?.topicId || currentTopicId}
          storyTitle={storyMateConfig?.storyTitle}
          storyContent={storyMateConfig?.storyContent}
          mbrStoryThreadID={storyMateConfig?.mbrStoryThreadID}
          chIntentId={storyMateConfig?.chIntentId || currentChIntentId}
          topicCustomName={storyMateConfig?.topicCustomName}
          topicCustomTopicDesc={storyMateConfig?.topicCustomTopicDesc}
          topicCustomId={storyMateConfig?.topicCustomId}
          subordinateId={storyMateConfig?.subordinateId}
          onClose={() => {
            setShowStoryMate(false);
            setStoryMateConfig(null);
          }}
        />
      )}
      </Suspense>

      <AdminComponentTag name="CenterColumn" />
    </div>
  );
}
