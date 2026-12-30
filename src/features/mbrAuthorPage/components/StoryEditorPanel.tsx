/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Edit3, Save, Plus, Trash2, X, Loader2, CheckCircle2, AlertCircle, FileText, AlertTriangle, ShieldAlert, Globe, Sparkles, MoreVertical, Layers, Check, Images, Mic, Printer, ArrowLeft, ArrowUpDown, ArrowUp, ArrowDown, Layout, Newspaper, Camera, Image as ImageIcon, Upload, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Crop, Pin, Mail, Bell } from 'lucide-react';
import { taskApi, mbrStoryActivityApi, mbrStoryStatApi, MbrStory, Topic, matchTopicByName, DEFAULT_TOPIC_LOOKUP, TopicCustom, MbrMedia, chatApi, mbrAiUsageLogApi, TopicSpark, storySparkAiApi, resolveMediaUrl, mediaApi, MEDIA_API_BASE_URL, isAudioMedia, eventApi, sysConfigApi, parseHeaderPhotoStyle, formatHeaderPhotoStyle, HEADER_PHOTO_DEFAULTS, DEFAULT_HEADER_PHOTO_BG } from '@/src/services/api';
import { FALLBACK_PERSONAS, WriterPersona } from '@/src/features/mbrPreferencesPage/types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import StoryAudioPlayer from '@/src/components/StoryAudioPlayer';
import { playUiSound } from '@/src/services/soundService';
import { useMemberCredits } from '@/src/services/creditBalanceService';

// Lazy-load heavy editor modals & StoryMate ChatBot so jsPDF, html2canvas, AI Photo/Voice Studios, Crop, and Privacy chunks load only on demand
const StoryMateChatbotDrawer = lazy(() => import('./StoryMateChatbotDrawer'));
const MbrPhotoGalleryPanel = lazy(() => import('@/src/components/mbrPhotoGalleryPanel'));
const AiVoiceModal = lazy(() => import('@/src/components/AiVoiceModal'));
const NoVoiceCreditsModal = lazy(() => import('@/src/components/NoVoiceCreditsModal'));
const NoImageCreditsModal = lazy(() => import('@/src/components/NoImageCreditsModal'));
const StoryPdfPrintModal = lazy(() => import('./StoryPdfPrintModal'));
const StoryPhotoCropModal = lazy(() => import('./StoryPhotoCropModal'));
const AiPhotoGeneratorModal = lazy(() => import('@/src/components/AiPhotoGeneratorModal'));
const MbrStoryPrivacyModal = lazy(() => import('@/src/components/mbrStoryPrivacyModal'));
const SparkQuestionModal = lazy(() => import('./SparkQuestionModal'));
const ExhaustedCreditsModal = lazy(() => import('@/src/components/ExhaustedCreditsModal'));
const ShareStoryEmailModal = lazy(() => import('./ShareStoryEmailModal'));
const NotifyConnectionModal = lazy(() => import('./NotifyConnectionModal'));

interface StoryEditorPanelProps {
  topicTitle?: string;
  topicId?: string;
  chIntentId?: string;
  componentName?: string;
  subordinateId?: string;
  subordinateName?: string;
  memberId?: string;
  viewerMbrId?: string | null;
  readOnly?: boolean;
  isSandbox?: boolean;
  onClose: () => void;
  onEditingChange?: (isEditing: boolean) => void;
}

const componentNameMap: Record<string, string> = {
  family: 'sbMbrStryFamly',
  relationships: 'sbMbrStryRelationships',
  relationship: 'sbMbrStryRelationships',
  residencies: 'sbMbrStryResidence',
  residence: 'sbMbrStryResidence',
  trips: 'sbMbrStryTrips',
  vacations: 'sbMbrStryTrips',
  'trips and vacations': 'sbMbrStryTrips',
  'trips & vacations': 'sbMbrStryTrips',
  health: 'sbMbrStryHealth',
  wellness: 'sbMbrStryHealth',
  'health and wellness': 'sbMbrStryHealth',
  'health & wellness': 'sbMbrStryHealth',
  'special events': 'sbMbrStrySpecialEvents',
  'special event': 'sbMbrStrySpecialEvents',
  specialevents: 'sbMbrStrySpecialEvents',
  'special-events': 'sbMbrStrySpecialEvents',
  milestones: 'sbMbrStrySpecialEvents',
  celebrations: 'sbMbrStrySpecialEvents',
  event: 'sbMbrStoryEvent',
  events: 'sbMbrStoryEvent',
  journal: 'sbMbrStoryJournal',
  journals: 'sbMbrStoryJournal',
  'general living': 'sbMbrStoryGeneralLiving',
  generalliving: 'sbMbrStoryGeneralLiving',
  hobbies: 'sbMbrStryActivity',
  activities: 'sbMbrStryActivity',
  activity: 'sbMbrStryActivity',
  achievements: 'sbMbrStryAchievement',
  achievement: 'sbMbrStryAchievement',
  education: 'sbMbrStryEducation',
  employment: 'sbMbrStryEmployment',
  'fads and trends': 'sbMbrStryFadsAndTrends',
  'fads & trends': 'sbMbrStryFadsAndTrends',
  fads: 'sbMbrStryFadsAndTrends',
  trends: 'sbMbrStryFadsAndTrends',
  'movies and tv': 'sbMbrStryMoviesAndTv',
  'movies & tv': 'sbMbrStryMoviesAndTv',
  movies: 'sbMbrStryMoviesAndTv',
  tv: 'sbMbrStryMoviesAndTv',
  television: 'sbMbrStryMoviesAndTv',
  'movies and television': 'sbMbrStryMoviesAndTv',
  music: 'sbMbrStryMusic',
  songs: 'sbMbrStryMusic',
  'news of the times': 'sbMbrStryNewsOfTheTimes',
  'news of times': 'sbMbrStryNewsOfTheTimes',
  news: 'sbMbrStryNewsOfTheTimes',
  'pop culture': 'sbMbrStryPopCulture',
  popculture: 'sbMbrStryPopCulture',
  'pop-culture': 'sbMbrStryPopCulture',
  sports: 'sbMbrStrySports',
  sport: 'sbMbrStrySports',
  athletics: 'sbMbrStrySports',
  technology: 'sbMbrStryTechnology',
  tech: 'sbMbrStryTechnology',
  computers: 'sbMbrStryTechnology',
  inventions: 'sbMbrStryTechnology',
  childhood: 'sbMbrStryChildhood',
  childhoood: 'sbMbrStryChildhood',
  youth: 'sbMbrStryChildhood',
  'early years': 'sbMbrStryChildhood',
  'life reflections': 'sbMbrStryLifeReflections',
  'life reflection': 'sbMbrStryLifeReflections',
  reflections: 'sbMbrStryLifeReflections',
  reflection: 'sbMbrStryLifeReflections',
  other: 'sbMbrStryCustom',
  custom: 'sbMbrStryCustom',
  profile: 'SbMbrProfile',
  sparks: 'mbrStorySpark',
  'question spark': 'mbrStorySpark',
  'question sparks': 'mbrStorySpark',
  spark: 'mbrStorySpark',
};

const DEFAULT_STORIES: Record<string, Partial<MbrStory>[]> = {
  'special events': [
    {
      mbrStoryId: 'st_event_1',
      mbrStoryTitle: 'A Night to Remember: Celebrating 50 Golden Years',
      mbrStoryContent: 'Looking out across the ballroom filled with our children, grandchildren, and friends who traveled hundreds of miles to celebrate our golden anniversary with us, I was overwhelmed with gratitude. Five decades of shared laughter, quiet morning coffee, and weathered storms culminating in an unforgettable night of love and celebration.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'special event': [
    {
      mbrStoryId: 'st_event_1',
      mbrStoryTitle: 'A Night to Remember: Celebrating 50 Golden Years',
      mbrStoryContent: 'Looking out across the ballroom filled with our children, grandchildren, and friends who traveled hundreds of miles to celebrate our golden anniversary with us, I was overwhelmed with gratitude. Five decades of shared laughter, quiet morning coffee, and weathered storms culminating in an unforgettable night of love and celebration.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  sparks: [
    {
      mbrStoryId: 'st_spark_1',
      mbrStoryTitle: 'The Advice I Never Forgot',
      mbrStoryContent: 'It was late autumn when my father sat me down on the porch steps. The leaves were swirling across the yard in the brisk October wind. He gave me a simple piece of advice that would stay with me through every major crossroad of my life: never let fear make a decision that belongs to faith.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'question spark': [
    {
      mbrStoryId: 'st_spark_1',
      mbrStoryTitle: 'The Advice I Never Forgot',
      mbrStoryContent: 'It was late autumn when my father sat me down on the porch steps. The leaves were swirling across the yard in the brisk October wind. He gave me a simple piece of advice that would stay with me through every major crossroad of my life: never let fear make a decision that belongs to faith.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  relationships: [
    {
      mbrStoryId: 'st_rel_1',
      mbrStoryTitle: 'Lifelong Friends and Cherished Mentors',
      mbrStoryContent: 'Looking back across the decades, it is the bonds of friendship and guidance from wise mentors that truly shaped my journey. From late-night study sessions in university dorms to shared travels and quiet conversations, each connection brought laughter, wisdom, and strength.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  relationship: [
    {
      mbrStoryId: 'st_rel_1',
      mbrStoryTitle: 'Lifelong Friends and Cherished Mentors',
      mbrStoryContent: 'Looking back across the decades, it is the bonds of friendship and guidance from wise mentors that truly shaped my journey. From late-night study sessions in university dorms to shared travels and quiet conversations, each connection brought laughter, wisdom, and strength.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  family: [
    {
      mbrStoryId: 'st_fam_1',
      mbrStoryTitle: 'Sunday Mornings at Harold’s Dock',
      mbrStoryContent: 'Every Sunday after morning services, the family would gather near the harbor. Harold would untie the wooden skiff and take us out past the breakwater to watch the fog roll off the headlands. Those silent mornings taught me more about patience and presence than any classroom ever could.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  residencies: [
    {
      mbrStoryId: 'st_res_1',
      mbrStoryTitle: 'The Old Cedar House by the Tide',
      mbrStoryContent: 'Our home in Coos Bay sat perched on stilts above the salt marsh. High tide meant the water tapped softly against the floorboards below our beds, whispering secrets of distant ocean currents.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  achievements: [
    {
      mbrStoryId: 'st_ach_1',
      mbrStoryTitle: 'Writing Whispers of the Coast',
      mbrStoryContent: 'Receiving the Pulitzer Prize in Biography was never something I anticipated when I sat down at my kitchen table in Sellwood. I simply wanted to record the voices of workers and elders whose stories were slipping away with the tide.',
      mbrStoryPublishStatusCd: 'Published'
    }
  ],
  education: [
    {
      mbrStoryId: 'st_edu_1',
      mbrStoryTitle: 'First Day at Lincoln Elementary',
      mbrStoryContent: 'Stepping into classroom 2B as a young teacher was nerve-wracking. Thirty pairs of bright eyes looked up at me expecting guidance. I decided that day to build a classroom rooted in curiosity and kindness.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  employment: [
    {
      mbrStoryId: 'st_emp_1',
      mbrStoryTitle: 'Thirty Years of Red Ink and Fresh Chalk',
      mbrStoryContent: 'Teaching literature wasn’t just a career; it was a daily invitation to help young minds discover empathy through stories. Watching a hesitant reader suddenly unlock a book remains the greatest reward of my working life.',
      mbrStoryPublishStatusCd: 'Published'
    }
  ],
  hobbies: [
    {
      mbrStoryId: 'st_act_1',
      mbrStoryTitle: 'Plein Air Painting in the Willamette Valley',
      mbrStoryContent: 'When I retired from teaching, I picked up watercolor brushes. Capturing the shifting light on Oregon hops fields became my weekend sanctuary and a new way of observing nature.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  activities: [
    {
      mbrStoryId: 'st_act_1',
      mbrStoryTitle: 'Plein Air Painting in the Willamette Valley',
      mbrStoryContent: 'When I retired from teaching, I picked up watercolor brushes. Capturing the shifting light on Oregon hops fields became my weekend sanctuary and a new way of observing nature.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  activity: [
    {
      mbrStoryId: 'st_act_1',
      mbrStoryTitle: 'Plein Air Painting in the Willamette Valley',
      mbrStoryContent: 'When I retired from teaching, I picked up watercolor brushes. Capturing the shifting light on Oregon hops fields became my weekend sanctuary and a new way of observing nature.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'fads and trends': [
    {
      mbrStoryId: 'st_fad_1',
      mbrStoryTitle: 'Bell Bottoms, Roller Discos, and Pet Rocks',
      mbrStoryContent: 'Every generation has its unforgettable crazes. I will never forget the weekend everyone on our block got obsessed with pet rocks, or the neon roller skating nights under mirror balls that defined that unforgettable summer.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  fads: [
    {
      mbrStoryId: 'st_fad_1',
      mbrStoryTitle: 'Bell Bottoms, Roller Discos, and Pet Rocks',
      mbrStoryContent: 'Every generation has its unforgettable crazes. I will never forget the weekend everyone on our block got obsessed with pet rocks, or the neon roller skating nights under mirror balls that defined that unforgettable summer.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'movies and tv': [
    {
      mbrStoryId: 'st_mov_1',
      mbrStoryTitle: 'Friday Nights at the Sellwood Cinema',
      mbrStoryContent: 'Growing up, nothing matched the excitement of walking to the neighborhood theater with a bag of hot buttered popcorn. The stories projected onto the silver screen transported us to distant galaxies and timeless adventures.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  movies: [
    {
      mbrStoryId: 'st_mov_1',
      mbrStoryTitle: 'Friday Nights at the Sellwood Cinema',
      mbrStoryContent: 'Growing up, nothing matched the excitement of walking to the neighborhood theater with a bag of hot buttered popcorn. The stories projected onto the silver screen transported us to distant galaxies and timeless adventures.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  music: [
    {
      mbrStoryId: 'st_mus_1',
      mbrStoryTitle: 'Acoustic Guitar by the Campfire',
      mbrStoryContent: 'Music was always the heartbeat of our family gatherings. Learning to play my first chords on an old mahogany acoustic guitar opened a doorway to writing songs that captured the seasons and spirits of the Pacific Northwest.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  songs: [
    {
      mbrStoryId: 'st_mus_1',
      mbrStoryTitle: 'Acoustic Guitar by the Campfire',
      mbrStoryContent: 'Music was always the heartbeat of our family gatherings. Learning to play my first chords on an old mahogany acoustic guitar opened a doorway to writing songs that captured the seasons and spirits of the Pacific Northwest.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'news of the times': [
    {
      mbrStoryId: 'st_nws_1',
      mbrStoryTitle: 'Watching the Moon Landing on a Black-and-White Zenith',
      mbrStoryContent: 'On July 20, 1969, the entire neighborhood gathered in our living room around our grainy black-and-white Zenith television. When Neil Armstrong stepped onto the lunar surface, the entire room erupted in cheers and tears of wonder.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'news of times': [
    {
      mbrStoryId: 'st_nws_1',
      mbrStoryTitle: 'Watching the Moon Landing on a Black-and-White Zenith',
      mbrStoryContent: 'On July 20, 1969, the entire neighborhood gathered in our living room around our grainy black-and-white Zenith television. When Neil Armstrong stepped onto the lunar surface, the entire room erupted in cheers and tears of wonder.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  news: [
    {
      mbrStoryId: 'st_nws_1',
      mbrStoryTitle: 'Watching the Moon Landing on a Black-and-White Zenith',
      mbrStoryContent: 'On July 20, 1969, the entire neighborhood gathered in our living room around our grainy black-and-white Zenith television. When Neil Armstrong stepped onto the lunar surface, the entire room erupted in cheers and tears of wonder.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'pop culture': [
    {
      mbrStoryId: 'st_pop_1',
      mbrStoryTitle: 'Saturday Morning Cartoons and Cereal Boxes',
      mbrStoryContent: 'Waking up at dawn on Saturdays in our pajamas, pouring a giant bowl of sugary cereal, and watching classic animated shows on our console TV was a sacred childhood ritual that defined an entire era.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  popculture: [
    {
      mbrStoryId: 'st_pop_1',
      mbrStoryTitle: 'Saturday Morning Cartoons and Cereal Boxes',
      mbrStoryContent: 'Waking up at dawn on Saturdays in our pajamas, pouring a giant bowl of sugary cereal, and watching classic animated shows on our console TV was a sacred childhood ritual that defined an entire era.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'pop-culture': [
    {
      mbrStoryId: 'st_pop_1',
      mbrStoryTitle: 'Saturday Morning Cartoons and Cereal Boxes',
      mbrStoryContent: 'Waking up at dawn on Saturdays in our pajamas, pouring a giant bowl of sugary cereal, and watching classic animated shows on our console TV was a sacred childhood ritual that defined an entire era.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  sports: [
    {
      mbrStoryId: 'st_spt_1',
      mbrStoryTitle: 'Under the Friday Night Lights',
      mbrStoryContent: 'The crisp autumn air, the roar of the hometown crowd, and the blinding glow of stadium lights created memories etched permanently in my mind. Playing alongside teammates taught me unity, resilience, and true sportsmanship.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  sport: [
    {
      mbrStoryId: 'st_spt_1',
      mbrStoryTitle: 'Under the Friday Night Lights',
      mbrStoryContent: 'The crisp autumn air, the roar of the hometown crowd, and the blinding glow of stadium lights created memories etched permanently in my mind. Playing alongside teammates taught me unity, resilience, and true sportsmanship.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  athletics: [
    {
      mbrStoryId: 'st_spt_1',
      mbrStoryTitle: 'Under the Friday Night Lights',
      mbrStoryContent: 'The crisp autumn air, the roar of the hometown crowd, and the blinding glow of stadium lights created memories etched permanently in my mind. Playing alongside teammates taught me unity, resilience, and true sportsmanship.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  technology: [
    {
      mbrStoryId: 'st_tch_1',
      mbrStoryTitle: 'The Hum of the First Dial-Up Modem',
      mbrStoryContent: 'I will never forget the screech and whistle of our first 56k dial-up modem connecting to the World Wide Web. Watching lines of text and low-res photos slowly load line-by-line felt like opening a magical window into the future.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  tech: [
    {
      mbrStoryId: 'st_tch_1',
      mbrStoryTitle: 'The Hum of the First Dial-Up Modem',
      mbrStoryContent: 'I will never forget the screech and whistle of our first 56k dial-up modem connecting to the World Wide Web. Watching lines of text and low-res photos slowly load line-by-line felt like opening a magical window into the future.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  computers: [
    {
      mbrStoryId: 'st_tch_1',
      mbrStoryTitle: 'The Hum of the First Dial-Up Modem',
      mbrStoryContent: 'I will never forget the screech and whistle of our first 56k dial-up modem connecting to the World Wide Web. Watching lines of text and low-res photos slowly load line-by-line felt like opening a magical window into the future.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  inventions: [
    {
      mbrStoryId: 'st_tch_1',
      mbrStoryTitle: 'The Hum of the First Dial-Up Modem',
      mbrStoryContent: 'I will never forget the screech and whistle of our first 56k dial-up modem connecting to the World Wide Web. Watching lines of text and low-res photos slowly load line-by-line felt like opening a magical window into the future.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  childhood: [
    {
      mbrStoryId: 'st_chd_1',
      mbrStoryTitle: 'Tree Forts and Endless Summer Evenings',
      mbrStoryContent: 'We spent whole summers building forts out of driftwood and salvage boards behind the neighborhood orchard. When the streetlights finally flickered on, we would race our bicycles home with windblown hair and scraped knees.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  childhoood: [
    {
      mbrStoryId: 'st_chd_1',
      mbrStoryTitle: 'Tree Forts and Endless Summer Evenings',
      mbrStoryContent: 'We spent whole summers building forts out of driftwood and salvage boards behind the neighborhood orchard. When the streetlights finally flickered on, we would race our bicycles home with windblown hair and scraped knees.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  youth: [
    {
      mbrStoryId: 'st_chd_1',
      mbrStoryTitle: 'Tree Forts and Endless Summer Evenings',
      mbrStoryContent: 'We spent whole summers building forts out of driftwood and salvage boards behind the neighborhood orchard. When the streetlights finally flickered on, we would race our bicycles home with windblown hair and scraped knees.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'early years': [
    {
      mbrStoryId: 'st_chd_1',
      mbrStoryTitle: 'Tree Forts and Endless Summer Evenings',
      mbrStoryContent: 'We spent whole summers building forts out of driftwood and salvage boards behind the neighborhood orchard. When the streetlights finally flickered on, we would race our bicycles home with windblown hair and scraped knees.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'life reflections': [
    {
      mbrStoryId: 'st_ref_1',
      mbrStoryTitle: 'Gleaning Wisdom from the Quiet Seasons',
      mbrStoryContent: 'Looking back across life’s winding road, the most profound milestones were rarely the loud victories, but the quiet moments of patience, perseverance, and forgiveness that anchored my soul through changing seasons.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  'life reflection': [
    {
      mbrStoryId: 'st_ref_1',
      mbrStoryTitle: 'Gleaning Wisdom from the Quiet Seasons',
      mbrStoryContent: 'Looking back across life’s winding road, the most profound milestones were rarely the loud victories, but the quiet moments of patience, perseverance, and forgiveness that anchored my soul through changing seasons.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  reflections: [
    {
      mbrStoryId: 'st_ref_1',
      mbrStoryTitle: 'Gleaning Wisdom from the Quiet Seasons',
      mbrStoryContent: 'Looking back across life’s winding road, the most profound milestones were rarely the loud victories, but the quiet moments of patience, perseverance, and forgiveness that anchored my soul through changing seasons.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  reflection: [
    {
      mbrStoryId: 'st_ref_1',
      mbrStoryTitle: 'Gleaning Wisdom from the Quiet Seasons',
      mbrStoryContent: 'Looking back across life’s winding road, the most profound milestones were rarely the loud victories, but the quiet moments of patience, perseverance, and forgiveness that anchored my soul through changing seasons.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ],
  other: [
    {
      mbrStoryId: 'st_cst_1',
      mbrStoryTitle: 'Coast Highway Sunset Reflections',
      mbrStoryContent: 'Driving south with the windows down, the Pacific breeze brought the scent of salt spray and pine needles. Custom adventures like this remind me of how vast and wonderful the world is.',
      mbrStoryPublishStatusCd: 'Draft'
    }
  ]
};

const formatPublishedDate = (dateStr?: string | null) => {
  if (!dateStr) return '—';
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
      const mm = String(month).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      const yyyy = String(year);
      return `${mm}/${dd}/${yyyy}`;
    }
  }
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const yyyy = String(d.getFullYear());
      return `${mm}/${dd}/${yyyy}`;
    }
  } catch {}
  return dateStr;
};

const isUuid = (val?: string | null): boolean => {
  if (!val || typeof val !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
};

export function convertTriviaToFirstPerson(rawText: string): string {
  if (!rawText || typeof rawText !== 'string') return '';

  let text = rawText
    // Remove typical "Did you know?" / trivia intros
    .replace(/^Did you know(?:\s+that|\s+about)?\s*[:?,-]?\s*/i, '')
    .replace(/^(?:Personal Trivia|Story Spark|Fact|Memory Snapshot):\s*/i, '')
    .trim();

  // Sentence starters / conjunction clauses
  text = text
    .replace(/\bWhen you were\b/gi, 'When I was')
    .replace(/\bAs you were\b/gi, 'As I was')
    .replace(/\bIf you were\b/gi, 'If I was')
    .replace(/\bSince you were\b/gi, 'Since I was')
    .replace(/\bWhile you were\b/gi, 'While I was')
    .replace(/\bWhen you had\b/gi, 'When I had')
    .replace(/\bWhen you did\b/gi, 'When I did')
    .replace(/\bWhen you lived\b/gi, 'When I lived')
    .replace(/\bWhen you worked\b/gi, 'When I worked')
    .replace(/\bWhen you visited\b/gi, 'When I visited')
    .replace(/\bWhen you traveled\b/gi, 'When I traveled')
    .replace(/\bWhen you joined\b/gi, 'When I joined');

  // Pronoun conversions with boundary handling
  text = text
    .replace(/\bYou were\b/g, 'I was')
    .replace(/\byou were\b/g, 'I was')
    .replace(/\bYou are\b/g, 'I am')
    .replace(/\byou are\b/g, 'I am')
    .replace(/\bYou're\b/g, "I'm")
    .replace(/\byou're\b/g, "I'm")
    .replace(/\bYou have\b/g, 'I have')
    .replace(/\byou have\b/g, 'I have')
    .replace(/\bYou've\b/g, "I've")
    .replace(/\byou've\b/g, "I've")
    .replace(/\bYou had\b/g, 'I had')
    .replace(/\byou had\b/g, 'I had')
    .replace(/\bYou will\b/g, 'I will')
    .replace(/\byou will\b/g, 'I will')
    .replace(/\bYou'll\b/g, "I'll")
    .replace(/\byou'll\b/g, "I'll")
    .replace(/\bYou would\b/g, 'I would')
    .replace(/\byou would\b/g, 'I would')
    .replace(/\bYou'd\b/g, "I'd")
    .replace(/\byou'd\b/g, "I'd");

  // Possessives
  text = text
    .replace(/\bYour\b/g, 'My')
    .replace(/\byour\b/g, 'my')
    .replace(/\bYours\b/g, 'Mine')
    .replace(/\byours\b/g, 'mine')
    .replace(/\bYourself\b/g, 'Myself')
    .replace(/\byourself\b/g, 'myself');

  // Prepositions / verbs followed by objective "you": "with you", "for you", "to you", etc. -> "with me", "for me", "to me"
  text = text
    .replace(/\b(to|with|for|about|at|by|from|in|into|on|upon|around|near|beside|behind|between|among|reminded|taught|gave|inspired|connected|brought|welcomed|guided|awarded|offered|joined|helped|allowed|led|shaped)\s+you\b/gi, '$1 me');

  // Subject "You" at start of sentence, clauses, conjunctions
  text = text
    .replace(/(^|[.!?]\s+)You\b/g, '$1I')
    .replace(/\b([,;]\s+)you\b/g, '$1I')
    .replace(/\b(and|but|or|so|although|though|while|where|because|after|before|that|since|if)\s+you\b/gi, '$1 I');

  // General remaining "You" / "you" in subject positions
  text = text
    .replace(/\bYou\b/g, 'I')
    .replace(/\byou\b/g, 'I');

  // Fix capitalization after punctuation
  text = text.replace(/([.!?]\s+)([a-z])/g, (_, p1, p2) => p1 + p2.toUpperCase());

  return text;
}

const resolveCurrentMbrId = async (
  propMemberId?: string,
  stateResolvedMbrId?: string
): Promise<string> => {
  if (propMemberId && propMemberId !== 'm1' && isUuid(propMemberId)) return propMemberId;

  const storedMbr = sessionStorage.getItem('sb_current_mbr');
  if (storedMbr) {
    try {
      const parsed = JSON.parse(storedMbr);
      if (parsed.mbrId && isUuid(parsed.mbrId)) return parsed.mbrId;
    } catch {}
  }

  const legacyMbr = sessionStorage.getItem('mbr');
  if (legacyMbr) {
    try {
      const parsed = JSON.parse(legacyMbr);
      if (parsed.mbrId && isUuid(parsed.mbrId)) return parsed.mbrId;
    } catch {}
  }

  const userStr = sessionStorage.getItem('user');
  if (userStr) {
    try {
      const u = JSON.parse(userStr);
      const uid = u.user_id || u.id;
      if (uid) {
        const mbrProfile = await taskApi.getMemberByUserId(uid);
        if (mbrProfile && mbrProfile.mbrId && isUuid(mbrProfile.mbrId)) {
          return mbrProfile.mbrId;
        }
      }
    } catch (e) {
      console.warn("Could not retrieve member profile ID from user session:", e);
    }
  }

  if (stateResolvedMbrId && stateResolvedMbrId !== 'm1' && isUuid(stateResolvedMbrId)) {
    return stateResolvedMbrId;
  }

  return '9edb4311-a4bc-428a-8317-833f0f08fea1';
};

export type StoryLayoutType = 'default' | 'news_header';
export type HeaderPhotoStyle = 'banner' | 'split';

export const SAMPLE_HEADER_PHOTOS = [
  { url: '/carousel_life_book.jpg', label: 'Archival Memories & Photos' },
  { url: '/carousel_your_story.jpg', label: 'Vintage Writing Desk' },
  { url: '/carousel_shared_memories.jpg', label: 'Family Hearthside Gathering' },
  { url: '/carousel_shared_history.jpg', label: 'Kitchen Conversations' },
  { url: '/carousel_legacy_wisdom.jpg', label: 'Grandparent & Storybook' },
  { url: '/storybook_splash_collage.jpg', label: 'BackStory Life Collage' },
  { url: '/storybook_friends_connection.jpg', label: 'Friends & Connections' }
];

export function parseStoryLayout(rawContent: string, storyId?: string | null, storyObj?: Partial<MbrStory>): {
  layout: StoryLayoutType;
  photoUrl: string;
  caption: string;
  style: HeaderPhotoStyle;
  heightPx: number;
  bgColor: string;
  bodyContent: string;
} {
  let layout: StoryLayoutType = 'default';
  let photoUrl = '';
  let caption = '';
  let style: HeaderPhotoStyle = 'banner';
  let heightPx: number = HEADER_PHOTO_DEFAULTS.banner.default;
  let bgColor: string = DEFAULT_HEADER_PHOTO_BG;
  let bodyContent = rawContent || '';

  // Check database columns on storyObj first
  if (storyObj?.mbrStoryLayoutCd) {
    if (storyObj.mbrStoryLayoutCd === 'news_header' || storyObj.mbrStoryLayoutCd === 'default') {
      layout = storyObj.mbrStoryLayoutCd as StoryLayoutType;
    }
    if (storyObj.mbrStoryHeaderPhotoUrl) photoUrl = storyObj.mbrStoryHeaderPhotoUrl;
    if (storyObj.mbrStoryHeaderPhotoCaption) caption = storyObj.mbrStoryHeaderPhotoCaption;
    if (storyObj.mbrStoryHeaderPhotoStyleCd) {
      const parsedStyle = parseHeaderPhotoStyle(storyObj.mbrStoryHeaderPhotoStyleCd);
      style = parsedStyle.style;
      heightPx = parsedStyle.heightPx;
      bgColor = parsedStyle.bgColor;
    }
  }

  const match = bodyContent.match(/^<!--story-layout:([\s\S]*?)-->\s*/);
  if (match) {
    try {
      const meta = JSON.parse(match[1]);
      if (!storyObj?.mbrStoryLayoutCd && (meta.layout === 'news_header' || meta.layout === 'default')) layout = meta.layout;
      if (!storyObj?.mbrStoryHeaderPhotoUrl && (meta.headerPhotoUrl || meta.photoUrl)) photoUrl = meta.headerPhotoUrl || meta.photoUrl;
      if (!storyObj?.mbrStoryHeaderPhotoCaption && (meta.headerPhotoCaption || meta.caption)) caption = meta.headerPhotoCaption || meta.caption;
      if (!storyObj?.mbrStoryHeaderPhotoStyleCd && (meta.headerPhotoStyle || meta.style)) {
        const parsedMetaStyle = parseHeaderPhotoStyle(meta.headerPhotoStyle || meta.style);
        style = parsedMetaStyle.style;
        heightPx = parsedMetaStyle.heightPx;
        bgColor = parsedMetaStyle.bgColor;
      }
      bodyContent = bodyContent.slice(match[0].length);
    } catch {}
  } else if (storyId && !storyObj?.mbrStoryLayoutCd) {
    const savedLayout = sessionStorage.getItem(`story_layout_${storyId}`);
    if (savedLayout === 'news_header' || savedLayout === 'default') layout = savedLayout;
    const savedPhoto = sessionStorage.getItem(`story_header_photo_${storyId}`);
    if (savedPhoto) photoUrl = savedPhoto;
    const savedCaption = sessionStorage.getItem(`story_header_caption_${storyId}`);
    if (savedCaption) caption = savedCaption;
    const savedStyle = sessionStorage.getItem(`story_header_style_${storyId}`);
    if (savedStyle) {
      const parsedSaved = parseHeaderPhotoStyle(savedStyle);
      style = parsedSaved.style;
      heightPx = parsedSaved.heightPx;
      bgColor = parsedSaved.bgColor;
    }
  }

  return { layout, photoUrl, caption, style, heightPx, bgColor, bodyContent };
}

export default function StoryEditorPanel({
  topicTitle = 'Section',
  topicId = 'general',
  chIntentId,
  componentName,
  subordinateId,
  subordinateName,
  memberId,
  viewerMbrId: propViewerMbrId,
  readOnly = false,
  isSandbox = true,
  onClose,
  onEditingChange
}: StoryEditorPanelProps) {
  const [dbTopics, setDbTopics] = useState<Topic[]>([]);

  useEffect(() => {
    let isMounted = true;
    const fetchTopics = async () => {
      try {
        const fetched = await taskApi.getTopics();
        if (Array.isArray(fetched) && fetched.length > 0 && isMounted) {
          setDbTopics(fetched);
        }
      } catch (err) {
        console.warn("Could not load topics in StoryEditorPanel:", err);
      }
    };
    fetchTopics();
    return () => { isMounted = false; };
  }, []);

  // Resolve topicId (UUID) and chIntentId (UUID) from topic table / lookups
  const matchedTopic = matchTopicByName(topicTitle || topicId, dbTopics);
  const matchedOther = matchTopicByName('Other', dbTopics) || DEFAULT_TOPIC_LOOKUP['other'];
  const resolvedTopicId = (topicId && topicId.includes('-') && topicId.length >= 30)
    ? topicId
    : (matchedTopic?.topicId || DEFAULT_TOPIC_LOOKUP[topicId?.toLowerCase()]?.topicId || matchedOther?.topicId);
  const resolvedChIntentId = chIntentId || matchedTopic?.chIntentId || DEFAULT_TOPIC_LOOKUP[topicId?.toLowerCase()]?.chIntentId || matchedOther?.chIntentId;

  const [stories, setStories] = useState<Partial<MbrStory>[]>([]);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const activeStory = useMemo(() => stories.find((s) => s.mbrStoryId === activeStoryId), [stories, activeStoryId]);
  const [isEditing, setIsEditing] = useState(false);

  // Notify parent and listeners whenever edit mode changes; hide StoryMate when exiting edit mode
  useEffect(() => {
    onEditingChange?.(isEditing);
    window.dispatchEvent(new CustomEvent('story-editor-edit-mode-changed', {
      detail: { isEditing }
    }));
    if (!isEditing) {
      window.dispatchEvent(new CustomEvent('close-story-mate'));
    }
  }, [isEditing]);
  
  // Form state
  const [title, setTitle] = useState('');
  const [titleSub, setTitleSub] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('Draft');

  // Unsaved story edit prompt state & refs
  const [hasUnsavedStoryEdits, setHasUnsavedStoryEdits] = useState(false);
  const [showUnsavedSavePrompt, setShowUnsavedSavePrompt] = useState(false);
  const [savePromptSource, setSavePromptSource] = useState<'edit' | 'storymate'>('edit');
  const storyTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastSavedContentRef = useRef<string>('');
  const isStoryBoxFocusedRef = useRef<boolean>(false);

  // Story Layout & Header Photo state
  const [storyLayout, setStoryLayout] = useState<StoryLayoutType>('default');
  const [isLayoutSectionCollapsed, setIsLayoutSectionCollapsed] = useState<boolean>(true);
  const [headerPhotoUrl, setHeaderPhotoUrl] = useState<string>('');
  const [headerPhotoCaption, setHeaderPhotoCaption] = useState<string>('');
  const [headerPhotoStyle, setHeaderPhotoStyle] = useState<HeaderPhotoStyle>('banner');
  const [headerPhotoHeight, setHeaderPhotoHeight] = useState<number>(HEADER_PHOTO_DEFAULTS.banner.default);
  const [headerPhotoBgColor, setHeaderPhotoBgColor] = useState<string>(DEFAULT_HEADER_PHOTO_BG);
  const [isResizingPhoto, setIsResizingPhoto] = useState<boolean>(false);
  const [showPhotoCropModal, setShowPhotoCropModal] = useState<boolean>(false);
  const [cropSourceUrl, setCropSourceUrl] = useState<string>('');
  const [savingCroppedPhoto, setSavingCroppedPhoto] = useState<boolean>(false);
  const [showPhotoSelectorModal, setShowPhotoSelectorModal] = useState<boolean>(false);
  const [showAiPhotoModal, setShowAiPhotoModal] = useState<boolean>(false);
  const [showAiPhotoUnavailableModal, setShowAiPhotoUnavailableModal] = useState<boolean>(false);
  const [showNoImageCreditsModal, setShowNoImageCreditsModal] = useState<boolean>(false);

  const handleOpenAiPhotoGeneration = async () => {
    try {
      if (isSandbox) {
        const sbVal = sessionStorage.getItem('sandbox_sys_config_FEATURE_AI_PHOTO_GENERATION');
        if (sbVal !== null && ['false', '0', 'no', 'off'].includes(sbVal.trim().toLowerCase())) {
          playUiSound('WARNING_ALERT');
          setShowAiPhotoUnavailableModal(true);
          return;
        }
      } else {
        const cfg = await sysConfigApi.getSysConfigByTag('FEATURE_AI_PHOTO_GENERATION');
        const val = String(cfg?.configValue ?? 'true').trim().toLowerCase();
        const isEnabled = val === 'true' || val === '1' || val === 'yes' || val === 'on' || val === 't';
        if (!isEnabled) {
          playUiSound('WARNING_ALERT');
          setShowAiPhotoUnavailableModal(true);
          return;
        }
      }
    } catch (err) {
      console.warn('Could not check FEATURE_AI_PHOTO_GENERATION property:', err);
    }

    // Check member's AI Image Credit balance (mbrAcct -> mbrAcctImageCreditBalance)
    let imageCreditBalance = 0;
    try {
      if (isSandbox) {
        const savedAcctStr = resolvedMbrId ? sessionStorage.getItem(`sandbox_mbr_acct_${resolvedMbrId}`) : null;
        if (savedAcctStr) {
          const parsedAcct = JSON.parse(savedAcctStr);
          imageCreditBalance = Number(parsedAcct?.mbrAcctImageCreditBalance ?? 0);
        }
      } else if (resolvedMbrId) {
        const acct = await taskApi.getMemberAccount(resolvedMbrId);
        imageCreditBalance = Number(acct?.mbrAcctImageCreditBalance ?? 0);
      }
    } catch (err) {
      console.warn('Could not check mbrAcctImageCreditBalance:', err);
      imageCreditBalance = 0;
    }

    if (imageCreditBalance <= 0) {
      logStoryEditorEvent(
        'STORY_AI_IMAGE_NO_CREDITS',
        `Member clicked AI Photo Generation with 0 image credits for '${title || activeStoryId || topicTitle}'`,
        { imageCreditBalance }
      );
      setShowNoImageCreditsModal(true);
      return;
    }

    setShowAiPhotoModal(true);
  };
  const [availableStoryPhotos, setAvailableStoryPhotos] = useState<MbrMedia[]>([]);
  const [uploadingHeaderPhoto, setUploadingHeaderPhoto] = useState<boolean>(false);
  const headerPhotoInputRef = useRef<HTMLInputElement | null>(null);

  // Photos associated with this specific story via the photo gallery
  const storyGalleryPhotos = useMemo(() => {
    if (!activeStoryId) return [];
    return availableStoryPhotos.filter((m) => m.mbrMediaSubordinateId === activeStoryId);
  }, [availableStoryPhotos, activeStoryId]);

  // Active photo and index for Photo Layout carousel
  const displayPhotoUrl = headerPhotoUrl || storyGalleryPhotos[0]?.mbrMediaUrl || storyGalleryPhotos[0]?.mbrMediaPath || '';
  const currentPhotoIdx = useMemo(() => {
    if (storyGalleryPhotos.length === 0) return 0;
    const idx = storyGalleryPhotos.findIndex((p) => (p.mbrMediaUrl || p.mbrMediaPath) === displayPhotoUrl);
    return idx >= 0 ? idx : 0;
  }, [storyGalleryPhotos, displayPhotoUrl]);

  const currentPhotoObj = storyGalleryPhotos[currentPhotoIdx];
  const displayCaption = headerPhotoCaption || currentPhotoObj?.mbrMediaDesc || '';

  const handlePrevPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (storyGalleryPhotos.length <= 1) return;
    const nextIdx = currentPhotoIdx > 0 ? currentPhotoIdx - 1 : storyGalleryPhotos.length - 1;
    const nextPhoto = storyGalleryPhotos[nextIdx];
    const nextUrl = nextPhoto?.mbrMediaUrl || nextPhoto?.mbrMediaPath || '';
    if (nextUrl) {
      setHeaderPhotoUrl(nextUrl);
      if (nextPhoto.mbrMediaDesc) {
        setHeaderPhotoCaption(nextPhoto.mbrMediaDesc);
      }
      if (activeStoryId) {
        sessionStorage.setItem(`story_header_photo_${activeStoryId}`, nextUrl);
        if (nextPhoto.mbrMediaDesc) {
          sessionStorage.setItem(`story_header_caption_${activeStoryId}`, nextPhoto.mbrMediaDesc);
        }
      }
    }
  };

  const handleNextPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (storyGalleryPhotos.length <= 1) return;
    const nextIdx = (currentPhotoIdx < storyGalleryPhotos.length - 1) ? currentPhotoIdx + 1 : 0;
    const nextPhoto = storyGalleryPhotos[nextIdx];
    const nextUrl = nextPhoto?.mbrMediaUrl || nextPhoto?.mbrMediaPath || '';
    if (nextUrl) {
      setHeaderPhotoUrl(nextUrl);
      if (nextPhoto.mbrMediaDesc) {
        setHeaderPhotoCaption(nextPhoto.mbrMediaDesc);
      }
      if (activeStoryId) {
        sessionStorage.setItem(`story_header_photo_${activeStoryId}`, nextUrl);
        if (nextPhoto.mbrMediaDesc) {
          sessionStorage.setItem(`story_header_caption_${activeStoryId}`, nextPhoto.mbrMediaDesc);
        }
      }
    }
  };

  const handleSelectCarouselIndex = (targetIdx: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (targetIdx < 0 || targetIdx >= storyGalleryPhotos.length) return;
    const nextPhoto = storyGalleryPhotos[targetIdx];
    const nextUrl = nextPhoto?.mbrMediaUrl || nextPhoto?.mbrMediaPath || '';
    if (nextUrl) {
      setHeaderPhotoUrl(nextUrl);
      if (nextPhoto.mbrMediaDesc) {
        setHeaderPhotoCaption(nextPhoto.mbrMediaDesc);
      }
      if (activeStoryId) {
        sessionStorage.setItem(`story_header_photo_${activeStoryId}`, nextUrl);
        if (nextPhoto.mbrMediaDesc) {
          sessionStorage.setItem(`story_header_caption_${activeStoryId}`, nextPhoto.mbrMediaDesc);
        }
      }
    }
  };

  const [removingHeaderPhoto, setRemovingHeaderPhoto] = useState(false);

  const handleRemoveCurrentHeaderPhoto = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (removingHeaderPhoto) return;

    const targetPhoto = storyGalleryPhotos.find(
      (p) => (p.mbrMediaUrl || p.mbrMediaPath) === displayPhotoUrl
    );

    if (!targetPhoto || !targetPhoto.mbrMediaId) {
      setHeaderPhotoUrl('');
      setHeaderPhotoCaption('');
      if (activeStoryId) {
        sessionStorage.removeItem(`story_header_photo_${activeStoryId}`);
        sessionStorage.removeItem(`story_header_caption_${activeStoryId}`);
      }
      return;
    }

    setRemovingHeaderPhoto(true);
    setError(null);
    try {
      if (isSandbox) {
        const saved = sessionStorage.getItem('sandbox_media');
        if (saved) {
          try {
            const parsed: MbrMedia[] = JSON.parse(saved);
            const filtered = parsed.filter((m) => m.mbrMediaId !== targetPhoto.mbrMediaId);
            sessionStorage.setItem('sandbox_media', JSON.stringify(filtered));
          } catch {}
        }
      } else {
        const rawPath = targetPhoto.mbrMediaPath || targetPhoto.mbrMediaUrl || '';
        const gcsPrefix = 'https://storage.googleapis.com/sb-media-01/';
        const readPrefix = '/media/read/';
        let objectName = '';
        if (rawPath.startsWith(gcsPrefix)) {
          objectName = rawPath.substring(gcsPrefix.length);
        } else if (rawPath.includes(readPrefix)) {
          objectName = rawPath.substring(rawPath.indexOf(readPrefix) + readPrefix.length);
        }
        if (objectName) {
          await mediaApi.deleteMedia(objectName).catch(() => {});
        }
        await taskApi.deleteMemberMedia(targetPhoto.mbrMediaId);
      }

      // Remove from local photo lists immediately
      setAvailableStoryPhotos((prev) =>
        prev.filter((p) => p.mbrMediaId !== targetPhoto.mbrMediaId)
      );

      const remaining = storyGalleryPhotos.filter(
        (p) => p.mbrMediaId !== targetPhoto.mbrMediaId
      );
      if (remaining.length > 0) {
        const nextPhoto = remaining[Math.min(currentPhotoIdx, remaining.length - 1)];
        const nextUrl = nextPhoto?.mbrMediaUrl || nextPhoto?.mbrMediaPath || '';
        setHeaderPhotoUrl(nextUrl);
        setHeaderPhotoCaption(nextPhoto?.mbrMediaDesc || '');
        if (activeStoryId) {
          sessionStorage.setItem(`story_header_photo_${activeStoryId}`, nextUrl);
          if (nextPhoto?.mbrMediaDesc) {
            sessionStorage.setItem(`story_header_caption_${activeStoryId}`, nextPhoto.mbrMediaDesc);
          } else {
            sessionStorage.removeItem(`story_header_caption_${activeStoryId}`);
          }
        }
      } else {
        setHeaderPhotoUrl('');
        setHeaderPhotoCaption('');
        if (activeStoryId) {
          sessionStorage.removeItem(`story_header_photo_${activeStoryId}`);
          sessionStorage.removeItem(`story_header_caption_${activeStoryId}`);
        }
      }

      loadStoryPhotoCounts();
      window.dispatchEvent(
        new CustomEvent('media-updated', {
          detail: { storyId: activeStoryId, mbrId: resolvedMbrId },
        })
      );
    } catch (err: any) {
      setError(`Failed to remove photo: ${err?.message || 'Unknown error'}`);
    } finally {
      setRemovingHeaderPhoto(false);
    }
  };

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Intercept any click outside the story edit form / StoryMate / open modals while there are unsaved story edits
  // so the app never navigates away before the user chooses whether to save or continue editing.
  useEffect(() => {
    if (!isEditing || readOnly || !hasUnsavedStoryEdits || showUnsavedSavePrompt || saving) {
      return;
    }

    const handleDocumentClickCapture = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Allow interacting with controls inside the story edit form (textarea, title, layout, AI Voice, StoryMate button, Save, Cancel)
      if (target.closest('[data-story-edit-form="true"]')) return;
      // Allow interacting with StoryMate AI panel & floating StoryMate AI ChatBot
      if (target.closest('#story-mate-panel, #story-mate-chatbot, [data-story-mate-chatbot="true"]')) return;
      // Allow interacting with any open modal / dialog or floating scroll-to-story hint buttons
      if (target.closest('[data-story-editor-modal="true"], [data-story-scroll-hint="true"], [role="dialog"], .fixed.inset-0')) return;

      // Intercept navigation / external clicks before they unmount or switch stories/topics
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') {
        e.stopImmediatePropagation();
      }

      setSavePromptSource('edit');
      setShowUnsavedSavePrompt(true);
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };

    document.addEventListener('click', handleDocumentClickCapture, true);
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      document.removeEventListener('click', handleDocumentClickCapture, true);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isEditing, readOnly, hasUnsavedStoryEdits, showUnsavedSavePrompt, saving]);
  const [deleting, setDeleting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showPostSavePublishModal, setShowPostSavePublishModal] = useState(false);
  const [showUnpublishModal, setShowUnpublishModal] = useState(false);
  const [showUnpublishEditModal, setShowUnpublishEditModal] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [titleValidationError, setTitleValidationError] = useState(false);
  const storyTitleInputRef = useRef<HTMLInputElement | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<string | undefined>(undefined);
  const [activeIntentId, setActiveIntentId] = useState<string | undefined>(undefined);
  const [storyStatsMap, setStoryStatsMap] = useState<Record<string, number>>({});
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [actionMenuPos, setActionMenuPos] = useState<{ top: number; right: number; openUp: boolean } | null>(null);
  const [showShareEmailModal, setShowShareEmailModal] = useState(false);
  const [showNotifyConnectionModal, setShowNotifyConnectionModal] = useState(false);

  // Column header sorting state for story list grid (default: newest Date first)
  const [sortColumn, setSortColumn] = useState<'topic' | 'story' | 'views' | 'date' | 'published'>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const handleSort = (column: 'topic' | 'story' | 'views' | 'date' | 'published') => {
    if (sortColumn === column) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection(column === 'views' || column === 'date' || column === 'published' ? 'desc' : 'asc');
    }
  };

  // Computed sorted stories list (pinned stories always float to the top)
  const sortedStories = useMemo(() => {
    if (!Array.isArray(stories)) return [];
    return [...stories].sort((a, b) => {
      const pinA = a.mbrStoryPinnedInd ? 1 : 0;
      const pinB = b.mbrStoryPinnedInd ? 1 : 0;
      if (pinA !== pinB) return pinB - pinA;

      if (sortColumn === 'topic') {
        const topicA = (a.mbrStoryTopicName || topicTitle || '').toLowerCase();
        const topicB = (b.mbrStoryTopicName || topicTitle || '').toLowerCase();
        const cmp = topicA.localeCompare(topicB);
        return sortDirection === 'asc' ? cmp : -cmp;
      } else if (sortColumn === 'story') {
        const titleA = (a.mbrStoryTitle || 'Untitled Story').toLowerCase();
        const titleB = (b.mbrStoryTitle || 'Untitled Story').toLowerCase();
        const cmp = titleA.localeCompare(titleB);
        return sortDirection === 'asc' ? cmp : -cmp;
      } else if (sortColumn === 'views') {
        const viewsA = (a.mbrStoryId && storyStatsMap[a.mbrStoryId] !== undefined) ? storyStatsMap[a.mbrStoryId] : 0;
        const viewsB = (b.mbrStoryId && storyStatsMap[b.mbrStoryId] !== undefined) ? storyStatsMap[b.mbrStoryId] : 0;
        const cmp = viewsA - viewsB;
        return sortDirection === 'asc' ? cmp : -cmp;
      } else if (sortColumn === 'date') {
        const getTime = (d?: string | null) => {
          if (!d) return 0;
          const t = new Date(d).getTime();
          return isNaN(t) ? 0 : t;
        };
        const dateA = getTime(a.mbrStoryPublishedDate || a.mbrStoryUpdatedAt || a.mbrStoryCreatedAt);
        const dateB = getTime(b.mbrStoryPublishedDate || b.mbrStoryUpdatedAt || b.mbrStoryCreatedAt);
        const cmp = dateA - dateB;
        return sortDirection === 'asc' ? cmp : -cmp;
      } else if (sortColumn === 'published') {
        const isPubA = (a.mbrStoryPublishStatusCd || '').trim().toLowerCase() === 'published' ? 1 : 0;
        const isPubB = (b.mbrStoryPublishStatusCd || '').trim().toLowerCase() === 'published' ? 1 : 0;
        const cmp = isPubA - isPubB;
        return sortDirection === 'asc' ? cmp : -cmp;
      }
      return 0;
    });
  }, [stories, sortColumn, sortDirection, topicTitle, storyStatsMap]);

  // Photo Gallery & Media Modal State for Stories
  const [showPhotoGalleryModal, setShowPhotoGalleryModal] = useState(false);
  const [showAiVoiceModal, setShowAiVoiceModal] = useState(false);
  const [showEditAiVoiceWarningModal, setShowEditAiVoiceWarningModal] = useState(false);
  const [checkingEditAiVoice, setCheckingEditAiVoice] = useState(false);
  const originalTitleBeforeEditRef = useRef<string>('');
  const [storyAudioRefreshKey, setStoryAudioRefreshKey] = useState(0);
  const [generatedStoryAudio, setGeneratedStoryAudio] = useState<MbrMedia | null | undefined>(undefined);
  const [showNoVoiceCreditsModal, setShowNoVoiceCreditsModal] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showStoryPrivacyModal, setShowStoryPrivacyModal] = useState(false);
  const [showChangeTopicModal, setShowChangeTopicModal] = useState(false);
  const [selectedNewTopicId, setSelectedNewTopicId] = useState<string>('');
  const [changingTopic, setChangingTopic] = useState(false);
  const [changeTopicError, setChangeTopicError] = useState<string | null>(null);

  const availableTopicOptions = useMemo(() => {
    const byId = new Map<string, {
      topicId: string;
      topicName: string;
      topicFullName: string;
      topicComponent: string;
      chIntentId?: string;
    }>();

    if (dbTopics.length > 0) {
      dbTopics.forEach((t) => {
        const nameLower = (t.topicName || '').toLowerCase().trim();
        if (!t.topicId || nameLower === 'profile') return;
        const label = t.topicFullName || t.topicName;
        const comp = t.topicComponent || componentNameMap[nameLower] || 'sbMbrStryCustom';
        byId.set(t.topicId, {
          topicId: t.topicId,
          topicName: t.topicName,
          topicFullName: label,
          topicComponent: comp,
          chIntentId: t.chIntentId,
        });
      });
    } else {
      Object.entries(DEFAULT_TOPIC_LOOKUP).forEach(([key, val]) => {
        if (!val?.topicId || key === 'profile' || byId.has(val.topicId)) return;
        const label = key.replace(/\b\w/g, (c) => c.toUpperCase());
        byId.set(val.topicId, {
          topicId: val.topicId,
          topicName: label,
          topicFullName: label,
          topicComponent: componentNameMap[key] || 'sbMbrStryCustom',
          chIntentId: val.chIntentId,
        });
      });
    }

    return Array.from(byId.values()).sort((a, b) =>
      a.topicFullName.localeCompare(b.topicFullName)
    );
  }, [dbTopics]);
  const [showExhaustedCreditsModal, setShowExhaustedCreditsModal] = useState(false);
  const [exhaustedActionAttempted, setExhaustedActionAttempted] = useState<string>('');
  const [storyPhotosCountMap, setStoryPhotosCountMap] = useState<Record<string, number>>({});
  const [resolvedMbrId, setResolvedMbrId] = useState<string>(() => {
    if (memberId && memberId !== 'm1' && isUuid(memberId)) return memberId;
    const currentMbr = sessionStorage.getItem('sb_current_mbr');
    if (currentMbr) {
      try {
        const m = JSON.parse(currentMbr);
        if (m.mbrId && isUuid(m.mbrId)) return m.mbrId;
      } catch {}
    }
    const storedMbr = sessionStorage.getItem('mbr');
    if (storedMbr) {
      try {
        const m = JSON.parse(storedMbr);
        if (m.mbrId && isUuid(m.mbrId)) return m.mbrId;
      } catch {}
    }
    const savedMbr = sessionStorage.getItem('sandbox_mbr');
    if (savedMbr) {
      try {
        const m = JSON.parse(savedMbr);
        if (m.mbrId && isUuid(m.mbrId)) return m.mbrId;
      } catch {}
    }
    return '9edb4311-a4bc-428a-8317-833f0f08fea1';
  });

  const { isExhausted: hasExhaustedCredits } = useMemberCredits(resolvedMbrId);

  const resolvedCategoryCd = useMemo(() => {
    const t = (topicId || topicTitle || '').toLowerCase();
    if (t.includes('activ') || t.includes('hobb')) return 'Activities';
    if (t.includes('fam')) return 'Family';
    if (t.includes('residen') || t.includes('home')) return 'Residencies';
    if (t.includes('achiev')) return 'Achievements';
    if (t.includes('edu') || t.includes('train')) return 'Education';
    if (t.includes('employ') || t.includes('career')) return 'Employment';
    if (t.includes('spark')) return 'Sparks';
    if (t.includes('cust') || t.includes('other')) return 'Custom';
    if (t.includes('prof') || t.includes('bio')) return 'Profile';
    return topicTitle || 'Story';
  }, [topicId, topicTitle]);

  const [authorName, setAuthorName] = useState<string>('BackStory Author');
  const [authorLocation, setAuthorLocation] = useState<string | undefined>(undefined);

  useEffect(() => {
    let isCancelled = false;
    const resolveAuthorInfo = async () => {
      try {
        const targetAuthorMbrId =
          activeStory?.mbrMbrId ||
          (activeStory as any)?.mbrId ||
          (memberId && memberId !== 'm1' ? memberId : null) ||
          resolvedMbrId;

        if (targetAuthorMbrId && isUuid(targetAuthorMbrId)) {
          const m = await taskApi.getMemberById(targetAuthorMbrId).catch(() => null);
          if (isCancelled) return;
          if (m) {
            const fullName = `${m.mbrFirstName || ''} ${m.mbrLastName || ''}`.trim();
            if (fullName) setAuthorName(fullName);
            setAuthorLocation(m.mbrLivesCityState || m.mbrFromCityState || undefined);
            return;
          }
        }

        const storedMbr =
          sessionStorage.getItem('sb_current_mbr') ||
          sessionStorage.getItem('mbr') ||
          sessionStorage.getItem('sandbox_mbr');
        if (storedMbr) {
          const m = JSON.parse(storedMbr);
          if (!targetAuthorMbrId || m.mbrId === targetAuthorMbrId) {
            const fullName = `${m.mbrFirstName || ''} ${m.mbrLastName || ''}`.trim();
            if (fullName && !isCancelled) setAuthorName(fullName);
            if ((m.mbrLivesCityState || m.mbrFromCityState) && !isCancelled) {
              setAuthorLocation(m.mbrLivesCityState || m.mbrFromCityState);
            }
          }
        }
        if (!memberId && !readOnly) {
          const userStr = sessionStorage.getItem('user');
          if (userStr) {
            const u = JSON.parse(userStr);
            if (u.user_id) {
              const m = await taskApi.getMemberByUserId(u.user_id).catch(() => null);
              if (isCancelled) return;
              if (m) {
                const fullName = `${m.mbrFirstName || ''} ${m.mbrLastName || ''}`.trim();
                if (fullName) setAuthorName(fullName);
                if (m.mbrLivesCityState || m.mbrFromCityState) {
                  setAuthorLocation(m.mbrLivesCityState || m.mbrFromCityState);
                }
              }
            }
          }
        }
      } catch (e) {
        console.warn('Could not resolve author info for story PDF:', e);
      }
    };
    resolveAuthorInfo();
    return () => {
      isCancelled = true;
    };
  }, [memberId, resolvedMbrId, activeStory?.mbrMbrId, readOnly]);

  const logStoryEditorEvent = (
    eventCd: string,
    eventDetail: string,
    extraTags?: Record<string, any>
  ) => {
    eventApi.logEvent({
      eventSiteCd: 'SB',
      eventActorId: resolvedMbrId || undefined,
      eventActorTypeCd: 'MBR',
      eventCd,
      eventDetail,
      eventTagValue: {
        mbrStoryId: activeStoryId || undefined,
        mbrStoryTitle: title || undefined,
        topicId: resolvedTopicId || topicId || undefined,
        topicTitle: topicTitle || undefined,
        isSandbox,
        ...(extraTags || {})
      }
    }).catch((err) => console.warn(`Failed to log ${eventCd} event:`, err));
  };

  const handleOpenPhotoGallery = (source: 'icon' | 'menu' = 'icon') => {
    logStoryEditorEvent(
      'STORY_PHOTO_GALLERY_OPEN',
      `Member opened Story Photos gallery for '${title || activeStoryId || topicTitle}'`,
      { source, photoCount: activePhotoCount }
    );
    setShowPhotoGalleryModal(true);
  };

  const handleOpenAiVoiceModal = async (source: 'icon' | 'menu' = 'icon') => {
    // Check member's Voice Credit balance before launching AI Voice Narration Studio
    let voiceCreditBalance = 0;
    try {
      if (isSandbox) {
        const savedAcctStr = sessionStorage.getItem(`sandbox_mbr_acct_${resolvedMbrId}`);
        if (savedAcctStr) {
          const parsedAcct = JSON.parse(savedAcctStr);
          voiceCreditBalance = Number(parsedAcct?.mbrAcctVoiceCreditBalance ?? 0);
        }
      } else if (resolvedMbrId) {
        const acct = await taskApi.getMemberAccount(resolvedMbrId);
        voiceCreditBalance = Number(acct?.mbrAcctVoiceCreditBalance ?? 0);
      }
    } catch (err) {
      console.warn('Could not check mbrAcctVoiceCreditBalance:', err);
      voiceCreditBalance = 0;
    }

    if (voiceCreditBalance <= 0) {
      logStoryEditorEvent(
        'STORY_AI_VOICE_NO_CREDITS',
        `Member attempted to open AI Voice Narration with ${voiceCreditBalance} voice credits for '${title || activeStoryId || topicTitle}'`,
        { source, voiceCreditBalance }
      );
      setShowNoVoiceCreditsModal(true);
      return;
    }

    logStoryEditorEvent(
      'STORY_AI_VOICE_OPEN',
      `Member opened AI Voice Narration modal for '${title || activeStoryId || topicTitle}'`,
      { source, voiceCreditBalance }
    );
    setShowAiVoiceModal(true);
  };

  const handlePrintToPdf = () => {
    if (hasExhaustedCredits) {
      setExhaustedActionAttempted('Printing story to PDF');
      setShowExhaustedCreditsModal(true);
      return;
    }

    const activeStory = stories.find((s) => s.mbrStoryId === activeStoryId);
    const effectiveTitle = title || activeStory?.mbrStoryTitle || '';
    const effectiveContent = content || activeStory?.mbrStoryText || '';

    if (!effectiveContent && !effectiveTitle) {
      setError('Please write some story content or enter a title before generating a PDF.');
      return;
    }
    logStoryEditorEvent(
      'STORY_PRINT_PDF_OPEN',
      `Member opened Print to PDF modal for '${effectiveTitle || activeStoryId || topicTitle}'`
    );
    setShowPdfModal(true);
  };

  const loadStoryPhotoCounts = async (targetMbrId?: string) => {
    const mbr = targetMbrId || resolvedMbrId;
    if (!mbr) return;
    try {
      const counts: Record<string, number> = {};
      if (isSandbox) {
        const savedMedia = sessionStorage.getItem('sandbox_media');
        if (savedMedia) {
          try {
            const list: MbrMedia[] = JSON.parse(savedMedia);
            if (Array.isArray(list)) {
              const photoOnlyList = list.filter((m) => !isAudioMedia(m));
              setAvailableStoryPhotos(photoOnlyList);
              photoOnlyList.forEach((m) => {
                if (m.mbrMediaSubordinateId) {
                  counts[m.mbrMediaSubordinateId] = (counts[m.mbrMediaSubordinateId] || 0) + 1;
                }
              });
            }
          } catch {}
        }
      } else {
        const list = await taskApi.getMemberMedia(mbr, { excludeAudio: true }).catch(() => []);
        if (Array.isArray(list)) {
          const photoOnlyList = list.filter((m) => !isAudioMedia(m));
          setAvailableStoryPhotos(photoOnlyList);
          photoOnlyList.forEach((m) => {
            if (m.mbrMediaSubordinateId) {
              counts[m.mbrMediaSubordinateId] = (counts[m.mbrMediaSubordinateId] || 0) + 1;
            }
          });
        }
      }
      setStoryPhotosCountMap(counts);
    } catch (e) {
      console.warn('Could not load story photo counts:', e);
    }
  };

  // Spark Question Selection Modal state (for Sparks / Question Spark topic)
  const [showSparkModal, setShowSparkModal] = useState(false);

  // Custom Topic Selection Modal state (for Other / Custom topics)
  const [customTopics, setCustomTopics] = useState<TopicCustom[]>([]);
  const [showCustomTopicModal, setShowCustomTopicModal] = useState(false);
  const [selectedCustomTopic, setSelectedCustomTopic] = useState<TopicCustom | null>(null);
  const [loadingCustomTopics, setLoadingCustomTopics] = useState(false);
  const [newCustomTopicName, setNewCustomTopicName] = useState('');
  const [newCustomTopicDesc, setNewCustomTopicDesc] = useState('');
  const [showInlineNewTopic, setShowInlineNewTopic] = useState(false);
  const [creatingCustomTopic, setCreatingCustomTopic] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicName, setEditTopicName] = useState('');
  const [editTopicDesc, setEditTopicDesc] = useState('');
  const [savingTopicEdit, setSavingTopicEdit] = useState(false);
  const [deletingTopicId, setDeletingTopicId] = useState<string | null>(null);
  const [topicModalError, setTopicModalError] = useState<string | null>(null);

  // Close mobile action menu when clicking outside, scrolling, or resizing
  useEffect(() => {
    if (!showActionMenu) return;
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as HTMLElement;
      if (!target.closest('.story-action-menu-container')) {
        setShowActionMenu(false);
        setActionMenuPos(null);
      }
    }
    function handleViewportChange() {
      setShowActionMenu(false);
      setActionMenuPos(null);
    }
    document.addEventListener('click', handleClickOutside);
    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [showActionMenu]);

  useEffect(() => {
    const handleContentUpdate = (e: any) => {
      const detail = e.detail || {};
      if (detail.content) {
        setContent(detail.content);
        if (detail.threadId) setActiveThreadId(detail.threadId);
        if (detail.intentId) setActiveIntentId(detail.intentId);
        if (!readOnly) {
          setIsEditing(true);
        }
        setStories((prev) => {
          if (prev.length === 0) {
            const newId = `temp_${Date.now()}`;
            const finalStoryTypeCd = (topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly')
              ? 'sbMbrStryFamly'
              : (componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom');
            const newStory: Partial<MbrStory> = {
              mbrStoryId: newId,
              mbrStoryTitle: title.trim(),
              mbrStoryContent: detail.content,
              mbrStoryPublishStatusCd: 'Draft',
              mbrStoryTypeCd: finalStoryTypeCd,
              mbrStorySubordinateId: subordinateId || undefined,
              mbrStoryTopicName: subordinateName || (topicTitle && topicTitle !== 'Section' ? topicTitle : 'Story'),
              topicId: resolvedTopicId,
              chIntentId: detail.intentId || resolvedChIntentId
            };
            setActiveStoryId(newId);
            return [newStory];
          }
          const targetId = activeStoryId || prev[0]?.mbrStoryId || null;
          if (!activeStoryId && targetId) {
            setActiveStoryId(targetId);
          }
          return prev.map((s) =>
            s.mbrStoryId === targetId ? { ...s, mbrStoryContent: detail.content } : s
          );
        });
        setSuccessMsg('Story rewritten and replaced by StoryMate AI!');
        if (!readOnly) {
          setHasUnsavedStoryEdits(true);
        }
        // If the story content window is scrolled above the viewport, show the floating scroll-up arrow hint
        setTimeout(() => {
          const targetEl = storyTextareaRef.current || storyContentRef.current;
          if (!targetEl) return;
          const rect = targetEl.getBoundingClientRect();
          if (rect.top < 72) {
            setShowScrollToStoryHint(false);
            setShowScrollUpToStoryHint(true);
          }
        }, 120);
      }
    };
    window.addEventListener('update-story-editor-content', handleContentUpdate);
    return () => window.removeEventListener('update-story-editor-content', handleContentUpdate);
  }, [activeStoryId, readOnly, topicId, topicTitle, componentName, subordinateId, subordinateName, resolvedTopicId, resolvedChIntentId, title]);

  const checkIsOtherOrCustom = () => {
    const tId = (topicId || '').toLowerCase();
    const tTitle = (topicTitle || '').toLowerCase();
    const cName = (componentName || '').toLowerCase();
    return (
      tId === 'other' ||
      tId === 'custom' ||
      tTitle === 'other' ||
      tTitle === 'custom' ||
      tTitle.includes('other') ||
      tTitle.includes('custom') ||
      cName === 'sbmbrstrycustom' ||
      cName === 'sbmbrstryother' ||
      resolvedTopicId === 'f3bc73b4-d4db-4390-ad3b-6aa07af70e4e' ||
      resolvedTopicId === DEFAULT_TOPIC_LOOKUP['other']?.topicId
    );
  };

  const pendingTriviaRef = useRef<any>(null);

  const refineStoryFromTriviaWithPersona = async (
    targetStoryId: string,
    rawTriviaContent: string,
    storyTitle: string,
    intentId: string
  ) => {
    if (!rawTriviaContent || !rawTriviaContent.trim()) return;

    try {
      // 1. Resolve member's active StoryMate Persona
      let currentMbrId = memberId || '9edb4311-a4bc-428a-8317-833f0f08fea1';
      let prefRecord: any = null;
      const savedPref = sessionStorage.getItem('sandbox_mbr_preferences') || sessionStorage.getItem('mbrPreferences');
      if (savedPref) {
        try { prefRecord = JSON.parse(savedPref); } catch {}
      }
      if (!prefRecord) {
        try {
          prefRecord = await taskApi.getMemberPreferences(currentMbrId);
        } catch {}
      }

      let activePersona: WriterPersona = FALLBACK_PERSONAS[0];
      try {
        const writers = await taskApi.getChWriters();
        if (Array.isArray(writers) && writers.length > 0) {
          const match = writers.find((w: any) => w.chWriterId === prefRecord?.chWriterId);
          if (match) activePersona = match;
        } else if (prefRecord?.chWriterId) {
          const match = FALLBACK_PERSONAS.find((w) => w.chWriterId === prefRecord.chWriterId);
          if (match) activePersona = match;
        }
      } catch {
        if (prefRecord?.chWriterId) {
          const match = FALLBACK_PERSONAS.find((w) => w.chWriterId === prefRecord.chWriterId);
          if (match) activePersona = match;
        }
      }

      const prompt = `[Task: Convert the following personal trivia spark into a rich, engaging memoir story draft in the FIRST-PERSON perspective ('I', 'my', 'we').
Writing Persona Style: ${activePersona.chWriterName} (${activePersona.chWriterDesc}).
Persona Voice Instruction: ${activePersona.chWriterPrompt}
Story Title: "${storyTitle}".

Source Trivia Spark:
"${rawTriviaContent}"

Output Rules:
- Write in authentic first-person narrative from the author's own memory ("I", "my", "we").
- Adopt the signature style, tone, and pacing of ${activePersona.chWriterName}.
- Output ONLY the polished story draft text.
- Do NOT wrap in quotation marks, do NOT include markdown code fences, and do NOT add conversational filler or intros.]`;

      const startTime = performance.now();
      const refineThreadId = `trivia-refine-${targetStoryId || Date.now()}`;
      const res = await chatApi.sendMessage(prompt, refineThreadId, authorName || 'Author');
      if (res && res.response) {
        let polished = res.response
          .replace(/^Here is (your|a) (story|draft|narrative|memoir|revised draft)[^:\n]*:\s*/i, '')
          .replace(/^"(.*)"$/s, '$1')
          .trim();

        if (polished) {
          setStories((prev) =>
            prev.map((s) =>
              s.mbrStoryId === targetStoryId ? { ...s, mbrStoryContent: polished } : s
            )
          );
          setContent((curr) => {
            return polished;
          });
          setSuccessMsg(`Drafted story in first person using ${activePersona.chWriterName} persona!`);

          // Record telemetry in mbrAiUsageLog
          try {
            const promptTokens = res.prompt_tokens || Math.max(1, Math.ceil(prompt.length / 4));
            const completionTokens = res.completion_tokens || Math.max(1, Math.ceil(polished.length / 4));
            const addedTokens = res.tokens_used || (promptTokens + completionTokens);
            const estCostUsd = Number(((promptTokens * 0.000000075) + (completionTokens * 0.00000030)).toFixed(6));
            const durationMs = Math.max(1, Math.round(performance.now() - startTime));

            let resolvedMbrIdForLog = currentMbrId;
            let resolvedUserIdForLog: string | null = null;
            try {
              const storedMbrStr =
                sessionStorage.getItem('sb_current_mbr') ||
                sessionStorage.getItem('mbr') ||
                sessionStorage.getItem('sandbox_mbr');
              if (storedMbrStr) {
                const parsedMbr = JSON.parse(storedMbrStr);
                if (parsedMbr?.mbrId) resolvedMbrIdForLog = parsedMbr.mbrId;
              }
              const storedUserStr = sessionStorage.getItem('user');
              if (storedUserStr) {
                const parsedUser = JSON.parse(storedUserStr);
                resolvedUserIdForLog = parsedUser?.user_id || parsedUser?.userId || null;
              }
            } catch {}

            let sid = sessionStorage.getItem('sb_session_id');
            if (!sid) {
              sid = 'sess_' + Math.random().toString(36).substring(2, 10) + '_' + Date.now();
              sessionStorage.setItem('sb_session_id', sid);
            }

            if (!isSandbox) {
              await mbrAiUsageLogApi.recordUsage({
                mbrId: resolvedMbrIdForLog,
                userId: resolvedUserIdForLog,
                sessionId: sid,
                promptTokens,
                completionTokens,
                totalTokens: addedTokens,
                latencyMs: durationMs,
                estimatedCostUsd: estCostUsd,
                modelName: 'gemini-2.5-flash',
                statusCode: 200,
                isSuccess: true,
                metadataJson: {
                  chIntentId: intentId,
                  personaName: activePersona.chWriterName,
                  callerComponent: 'StoryEditorPanel:applyTriviaStory'
                }
              });
            }
          } catch (telemErr) {
            console.warn("Could not log AI usage telemetry:", telemErr);
          }
        }
      }
    } catch (aiErr) {
      console.warn("Could not refine trivia draft with AI persona:", aiErr);
    }
  };

  const applyTriviaStory = (pendingTrivia: any, baseStories: Partial<MbrStory>[] = stories) => {
    const matchedOtherTopic = matchTopicByName('Other', dbTopics) || DEFAULT_TOPIC_LOOKUP['other'];
    const otherTopicId = isUuid(matchedOtherTopic?.topicId) ? matchedOtherTopic!.topicId : (DEFAULT_TOPIC_LOOKUP['other']?.topicId || 'f3bc73b4-d4db-4390-ad3b-6aa07af70e4e');
    const otherIntentId = isUuid(matchedOtherTopic?.chIntentId) ? matchedOtherTopic!.chIntentId : (DEFAULT_TOPIC_LOOKUP['other']?.chIntentId || 'c75f4efc-8a83-4084-89a4-e3ab49798d60');

    const derivedTopicName = (pendingTrivia.derivedTopicName || pendingTrivia.storyTitle || 'Personal Trivia').slice(0, 40);
    const derivedStoryTitle = (pendingTrivia.storyTitle || derivedTopicName).slice(0, 240);
    const rawContent = pendingTrivia.storyContent || pendingTrivia.promptSuggestion || '';
    
    // Immediate deterministic first-person conversion
    const immediateFirstPerson = convertTriviaToFirstPerson(rawContent);
    const newId = `temp_${Date.now()}`;
    const finalStoryTypeCd = 'sbMbrStryCustom';

    const newStory: Partial<MbrStory> = {
      mbrStoryId: newId,
      mbrStoryTitle: derivedStoryTitle,
      mbrStoryContent: immediateFirstPerson,
      mbrStoryPublishStatusCd: 'Draft',
      mbrStoryTypeCd: finalStoryTypeCd,
      mbrStorySubordinateId: undefined,
      mbrStoryTopicName: derivedTopicName,
      topicId: otherTopicId,
      chIntentId: otherIntentId,
      mbrCustomTopicId: undefined
    };

    const nextStories = [newStory, ...baseStories.filter((s) => s.mbrStoryId !== newId)];
    setStories(nextStories);
    setActiveStoryId(newId);
    setTitle(derivedStoryTitle);
    setContent(immediateFirstPerson);
    setStoryLayout('default');
    setHeaderPhotoUrl('');
    setHeaderPhotoCaption('');
    setHeaderPhotoStyle('banner');
    setStatus('Draft');
    setActiveIntentId(otherIntentId);
    setIsEditing(true);
    setError(null);
    setSuccessMsg(`Initiated new story draft from Trivia: "${derivedTopicName}"`);

    try {
      sessionStorage.removeItem('sb_pending_new_story');
    } catch {}
    pendingTriviaRef.current = null;

    setTimeout(() => {
      const el = document.getElementById('story-editor-panel');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);

    // Asynchronously rewrite into full StoryMate persona first-person voice
    refineStoryFromTriviaWithPersona(newId, rawContent, derivedStoryTitle, otherIntentId);
  };

  useEffect(() => {
    const handleInitiateTriviaStory = (e?: any) => {
      let pendingData: any = null;
      if (e?.detail && (e.detail.derivedTopicName || e.detail.storyTitle || e.detail.storyContent)) {
        pendingData = e.detail;
      } else {
        try {
          const raw = sessionStorage.getItem('sb_pending_new_story');
          if (raw) pendingData = JSON.parse(raw);
        } catch {}
      }

      if (!pendingData) return;

      const isOtherOrCustom = checkIsOtherOrCustom();
      if (!isOtherOrCustom) {
        pendingTriviaRef.current = pendingData;
        return;
      }

      if (loading) {
        pendingTriviaRef.current = pendingData;
      } else {
        applyTriviaStory(pendingData);
      }
    };

    window.addEventListener('initiate-trivia-story', handleInitiateTriviaStory);

    try {
      const raw = sessionStorage.getItem('sb_pending_new_story');
      if (raw) {
        pendingTriviaRef.current = JSON.parse(raw);
      }
    } catch {}

    return () => window.removeEventListener('initiate-trivia-story', handleInitiateTriviaStory);
  }, [topicId, topicTitle, componentName, resolvedTopicId, resolvedChIntentId, loading, stories]);

  const loadRequestIdRef = useRef<number>(0);

  const consumePendingCreateNewFlag = (): boolean => {
    try {
      const raw = sessionStorage.getItem('sb_pending_create_new_story');
      if (!raw) return false;
      if (raw === '1') return true;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.ts === 'number' && Date.now() - parsed.ts < 15_000) {
        return true;
      }
      sessionStorage.removeItem('sb_pending_create_new_story');
      return false;
    } catch {
      return false;
    }
  };

  const clearPendingCreateNewFlagSoon = () => {
    setTimeout(() => {
      try {
        const raw = sessionStorage.getItem('sb_pending_create_new_story');
        if (!raw) return;
        if (raw === '1') {
          sessionStorage.removeItem('sb_pending_create_new_story');
          return;
        }
        const parsed = JSON.parse(raw);
        if (!parsed?.ts || Date.now() - parsed.ts >= 1200) {
          sessionStorage.removeItem('sb_pending_create_new_story');
        }
      } catch {}
    }, 1500);
  };

  useEffect(() => {
    loadStories();
  }, [topicId, resolvedTopicId, isSandbox, componentName, subordinateId, memberId, readOnly, propViewerMbrId]);

  const loadStories = async () => {
    const currentReqId = ++loadRequestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const finalStoryTypeCd = (topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly') ? 'sbMbrStryFamly' : (componentName || componentNameMap[topicId] || topicId);

      const isOtherOrCustom = checkIsOtherOrCustom();
      let pendingTrivia: any = pendingTriviaRef.current;
      if (!pendingTrivia) {
        try {
          const pendingRaw = sessionStorage.getItem('sb_pending_new_story');
          if (pendingRaw) {
            pendingTrivia = JSON.parse(pendingRaw);
          }
        } catch {}
      }

      if (isSandbox) {
        const key = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;
        const saved = sessionStorage.getItem(key);
        let list: Partial<MbrStory>[] = [];
        if (saved) {
          list = JSON.parse(saved);
        } else {
          list = (DEFAULT_STORIES[topicId] || [
            {
              mbrStoryId: `st_${topicId}_1`,
              mbrStoryTitle: subordinateName ? `Story of ${subordinateName}` : `${topicTitle} Memories & Reflections`,
              mbrStoryContent: `Write your story notes and reflections for ${subordinateName || topicTitle} here...`,
              mbrStoryPublishStatusCd: 'Draft'
            }
          ]).map(s => ({
            ...s,
            mbrStoryTopicName: s.mbrStoryTopicName || subordinateName || (topicTitle && topicTitle !== 'Section' ? topicTitle : undefined) || matchedTopic?.topicFullName || matchedTopic?.topicName || 'Story',
            mbrStoryTypeCd: finalStoryTypeCd,
            mbrStorySubordinateId: subordinateId || undefined,
            mbrStoryVersion: s.mbrStoryVersion || 1,
            topicId: resolvedTopicId,
            chIntentId: resolvedChIntentId
          }));
          sessionStorage.setItem(key, JSON.stringify(list));
        }

        if (currentReqId !== loadRequestIdRef.current) return;
        if (isOtherOrCustom && pendingTrivia) {
          applyTriviaStory(pendingTrivia, list);
        } else {
          const pendingCreateNew = consumePendingCreateNewFlag();

          setStories(list);
          if (pendingCreateNew && !readOnly) {
            clearPendingCreateNewFlagSoon();
            handleCreateNew();
            setTimeout(() => {
              document.getElementById('story-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
          } else if (list.length > 0) {
            let pendingOpenId: string | null = null;
            let pendingEditId: string | null = null;
            try {
              pendingOpenId = sessionStorage.getItem('sb_pending_open_story_id');
              pendingEditId = sessionStorage.getItem('sb_pending_edit_story_id');
            } catch {}
            const pendingOpenStory = pendingOpenId
              ? list.find((s) => s.mbrStoryId === pendingOpenId)
              : null;
            const pendingStory = pendingEditId
              ? list.find((s) => s.mbrStoryId === pendingEditId)
              : null;
            if (pendingOpenStory) {
              try {
                sessionStorage.removeItem('sb_pending_open_story_id');
              } catch {}
              selectStory(pendingOpenStory);
              setTimeout(() => {
                document.getElementById('story-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            } else if (pendingStory) {
              try {
                sessionStorage.removeItem('sb_pending_edit_story_id');
              } catch {}
              selectStory(pendingStory);
              setIsEditing(true);
              setSuccessMsg(`Moved story to ${topicTitle} — ready to continue editing.`);
              setTimeout(() => {
                document.getElementById('story-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            } else {
              selectStory(list[0]);
            }
          }
        }
        loadStoryPhotoCounts(resolvedMbrId);
      } else {
        // DB load
        let currentMbrId = memberId;
        if (!currentMbrId) {
          const storedMbr = sessionStorage.getItem('sb_current_mbr');
          if (storedMbr) {
            try {
              const parsed = JSON.parse(storedMbr);
              if (parsed.mbrId) currentMbrId = parsed.mbrId;
            } catch {}
          }
        }
        if (!currentMbrId) {
          const userStr = sessionStorage.getItem('user');
          if (userStr) {
            try {
              const u = JSON.parse(userStr);
              const mbrProfile = await taskApi.getMemberByUserId(u.user_id || u.id);
              if (mbrProfile && mbrProfile.mbrId) {
                currentMbrId = mbrProfile.mbrId;
              }
            } catch (e) {
              console.warn("Could not retrieve member profile ID from DB, falling back to default Eleanor Hartwell UUID:", e);
            }
          }
        }
        if (!currentMbrId) {
          currentMbrId = '9edb4311-a4bc-428a-8317-833f0f08fea1';
        }
        if (currentMbrId === 'm1') {
          currentMbrId = 'e20986fa-0fb9-4081-ae5d-35bc8f504df0';
        }
        setResolvedMbrId(currentMbrId);
        loadStoryPhotoCounts(currentMbrId);

        const dbStories = await taskApi.getStories(currentMbrId);
        const filtered = dbStories.filter((s) => {
          const isFamilyType = (s.mbrStoryTypeCd === 'sbMbrStryFamly' || s.mbrStoryTypeCd === 'Family' || s.mbrStoryTypeCd === 'sbMbrStryFamilyMember');
          const isRelationshipType = (s.mbrStoryTypeCd === 'sbMbrStryRelationships' || s.mbrStoryTypeCd === 'sbMbrStryRelationship' || s.mbrStoryTypeCd === 'Relationships' || s.mbrStoryTypeCd === 'Relationship');
          const isResidencyType = (s.mbrStoryTypeCd === 'sbMbrStryResidence' || s.mbrStoryTypeCd === 'Residencies' || s.mbrStoryTypeCd === 'Residence');
          const isAchievementType = (s.mbrStoryTypeCd === 'sbMbrStryAchievement' || s.mbrStoryTypeCd === 'Achievements' || s.mbrStoryTypeCd === 'Achievement');
          const isEducationType = (s.mbrStoryTypeCd === 'sbMbrStryEducation' || s.mbrStoryTypeCd === 'Education');
          const isActivityType = (s.mbrStoryTypeCd === 'sbMbrStryActivity' || s.mbrStoryTypeCd === 'Activities' || s.mbrStoryTypeCd === 'Activities and Hobbies' || s.mbrStoryTypeCd === 'Hobbies' || s.mbrStoryTypeCd === 'Activity');
          const isCustomType = (
            s.mbrStoryTypeCd === 'sbMbrStryCustom' ||
            s.mbrStoryTypeCd === 'Other' ||
            s.mbrStoryTypeCd === 'Custom' ||
            s.mbrStoryTypeCd === 'sbMbrStryOther' ||
            Boolean(s.mbrStoryTopicName && (topicId?.toLowerCase() === 'other' || topicId?.toLowerCase() === 'custom'))
          );
          const isSparkType = (
            s.mbrStoryTypeCd === 'mbrStorySpark' ||
            s.mbrStoryTypeCd === 'Sparks' ||
            s.mbrStoryTypeCd === 'Question Spark' ||
            s.mbrStoryTypeCd === 'sbMbrStrySpark' ||
            Boolean(s.mbrStoryTopicName && (topicId?.toLowerCase() === 'sparks' || topicId?.toLowerCase() === 'question spark'))
          );
          
          let matchesType = false;
          if (resolvedTopicId && s.topicId && s.topicId === resolvedTopicId) {
            matchesType = true;
          } else if (topicId?.toLowerCase() === 'family' || finalStoryTypeCd === 'sbMbrStryFamly') {
            matchesType = isFamilyType;
          } else if (topicId?.toLowerCase() === 'relationships' || topicId?.toLowerCase() === 'relationship' || finalStoryTypeCd === 'sbMbrStryRelationships') {
            matchesType = isRelationshipType;
          } else if (topicId?.toLowerCase() === 'residencies' || finalStoryTypeCd === 'sbMbrStryResidence') {
            matchesType = isResidencyType;
          } else if (topicId?.toLowerCase() === 'achievements' || finalStoryTypeCd === 'sbMbrStryAchievement') {
            matchesType = isAchievementType;
          } else if (topicId?.toLowerCase() === 'education' || finalStoryTypeCd === 'sbMbrStryEducation') {
            matchesType = isEducationType;
          } else if (topicId?.toLowerCase() === 'hobbies' || topicId?.toLowerCase() === 'activities' || finalStoryTypeCd === 'sbMbrStryActivity') {
            matchesType = isActivityType;
          } else if (topicId?.toLowerCase() === 'sparks' || topicId?.toLowerCase() === 'question spark' || finalStoryTypeCd === 'mbrStorySpark') {
            matchesType = isSparkType;
          } else if (topicId?.toLowerCase() === 'other' || topicId?.toLowerCase() === 'custom' || finalStoryTypeCd === 'sbMbrStryCustom') {
            matchesType = isCustomType;
          } else {
            matchesType = s.mbrStoryTypeCd === finalStoryTypeCd || s.mbrStoryTypeCd?.toLowerCase() === topicId?.toLowerCase();
          }
          if (!matchesType) return false;

          if (subordinateId) {
            return s.mbrStorySubordinateId === subordinateId || (subordinateName && s.mbrStoryTopicName === subordinateName);
          } else if (topicId?.toLowerCase() === 'family' || topicId?.toLowerCase() === 'relationships' || topicId?.toLowerCase() === 'relationship') {
            return !s.mbrStorySubordinateId;
          }
          return true;
        });

        let accessibleStories = filtered;
        if (readOnly) {
          // Viewer is reading stories authored by currentMbrId
          let candidateList = filtered.filter(s => (s.mbrStoryPublishStatusCd || '').toLowerCase() === 'published');

          try {
            // Fetch viewer's assigned group and global Public group
            let viewerMbrId: string | null = propViewerMbrId || null;
            if (!viewerMbrId) {
              const storedMbr = sessionStorage.getItem('sb_current_mbr');
              if (storedMbr) {
                try { viewerMbrId = JSON.parse(storedMbr).mbrId; } catch {}
              }
            }
            if (!viewerMbrId) {
              const userStr = sessionStorage.getItem('user');
              if (userStr) {
                try {
                  const u = JSON.parse(userStr);
                  const p = await taskApi.getMemberByUserId(u.user_id).catch(() => null);
                  if (p?.mbrId) viewerMbrId = p.mbrId;
                } catch {}
              }
            }

            // Connection assigned group
            let assignedGrpId: string | null = null;
            if (viewerMbrId && currentMbrId) {
              const authorConns = await taskApi.getMemberConnections({
                mbrId: currentMbrId,
                connectedMbrId: viewerMbrId
              }).catch(() => []);
              if (authorConns && authorConns.length > 0) {
                const connGrps = await taskApi.getMemberConnectionGrps({
                  connectionId: authorConns[0].mbrConnectionId
                }).catch(() => []);
                if (connGrps && connGrps.length > 0) {
                  assignedGrpId = connGrps[0].grpId;
                }
              }
            }

            // Public group
            let publicGrpId: string | null = null;
            const globals = await taskApi.getGroupsGlobal().catch(() => []);
            const pub = globals.find(g => g.grpName?.toLowerCase() === 'public');
            if (pub) publicGrpId = pub.grpId;
            if (!publicGrpId) publicGrpId = '13efcbad-d840-44ad-9b50-d6d2218e5cac';

            // Fetch both story group privs AND individual connection privs scoped to this author (avoiding global 100-row truncation)
            const [allStoryPrivs, allStoryConnPrivs] = await Promise.all([
              taskApi.getMemberStoryGroupPrivs({ mbrId: currentMbrId, limit: 1000 }).catch(() => []),
              viewerMbrId
                ? taskApi.getMemberStoryConnectionPrivs({ mbrId: currentMbrId, mbrConnectionMbrId: viewerMbrId, limit: 1000 }).catch(() => [])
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

            // Filter by story group privileges AND individual connection privileges:
            // "if you don't find privs for the member, assume no access.
            // It is super critical that we don't give access to member story and panels if not if group or member privs don't align."
            candidateList = candidateList.filter(story => {
              const sId = story.mbrStoryId;
              if (!sId) return false;

              const storyGrpPrivs = privsByStoryId.get(sId) || [];
              const storyConnPrivs = connPrivsByStoryId.get(sId) || [];

              // 1. If no privileges at all exist for this story: assume no access!
              if (storyGrpPrivs.length === 0 && storyConnPrivs.length === 0) {
                return false;
              }

              let grpAllow = false;
              let grpDeny = false;

              if (assignedGrpId) {
                const assignedPriv = storyGrpPrivs.find(p => p.grpId === assignedGrpId);
                if (assignedPriv) {
                  if (isPrivAllow(assignedPriv.privValueCd)) {
                    grpAllow = true;
                  } else if (isPrivDeny(assignedPriv.privValueCd)) {
                    grpDeny = true;
                  }
                }
              }

              if (!grpAllow && !grpDeny && publicGrpId) {
                const pubPriv = storyGrpPrivs.find(p => p.grpId === publicGrpId);
                if (pubPriv) {
                  if (isPrivAllow(pubPriv.privValueCd)) {
                    grpAllow = true;
                  } else if (isPrivDeny(pubPriv.privValueCd)) {
                    grpDeny = true;
                  }
                }
              }

              let memberAllow = false;
              let memberDeny = false;

              if (viewerMbrId) {
                const memberPriv = storyConnPrivs.find(p => p.mbrConnectionMbrId === viewerMbrId);
                if (memberPriv) {
                  if (isPrivAllow(memberPriv.privValueCd)) {
                    memberAllow = true;
                  } else if (isPrivDeny(memberPriv.privValueCd)) {
                    memberDeny = true;
                  }
                }
              }

              // Strict alignment:
              // - Must have at least one allow (group or member)
              // - Must have ZERO denials (neither group nor member can be denied)
              if (grpDeny || memberDeny) return false;
              return grpAllow || memberAllow;
            });
          } catch (e) {
            console.warn("Error evaluating story privileges in StoryEditorPanel:", e);
            candidateList = [];
          }
          accessibleStories = candidateList;
        }

        if (isOtherOrCustom && pendingTrivia) {
          applyTriviaStory(pendingTrivia, accessibleStories);
        } else if (accessibleStories.length > 0) {
          // Prefer pinned stories first, then highest version
          const sorted = [...accessibleStories].sort((a, b) => {
            const pinDiff = (b.mbrStoryPinnedInd ? 1 : 0) - (a.mbrStoryPinnedInd ? 1 : 0);
            if (pinDiff !== 0) return pinDiff;
            return (b.mbrStoryVersion || 0) - (a.mbrStoryVersion || 0);
          });
          setStories(sorted);

          // Load story view stats for this member
          try {
            const stats = await mbrStoryStatApi.getMemberStoryStatsByMbrId(currentMbrId);
            const map: Record<string, number> = {};
            if (Array.isArray(stats)) {
              stats.forEach((st) => {
                if (st.mbrStoryId) {
                  map[st.mbrStoryId] = st.mbrStoryStatViewedCnt || 0;
                }
              });
            }
            setStoryStatsMap(map);
          } catch (statErr) {
            console.warn("Could not retrieve story stats:", statErr);
          }

          if (currentReqId !== loadRequestIdRef.current) return;
          const pendingCreateNew = consumePendingCreateNewFlag();

          if (pendingCreateNew && !readOnly) {
            clearPendingCreateNewFlagSoon();
            handleCreateNew();
            setTimeout(() => {
              document.getElementById('story-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
          } else {
            let pendingOpenId: string | null = null;
            let pendingEditId: string | null = null;
            try {
              pendingOpenId = sessionStorage.getItem('sb_pending_open_story_id');
              pendingEditId = sessionStorage.getItem('sb_pending_edit_story_id');
            } catch {}
            const pendingOpenStory = pendingOpenId
              ? sorted.find((s) => s.mbrStoryId === pendingOpenId)
              : null;
            const pendingStory = pendingEditId
              ? sorted.find((s) => s.mbrStoryId === pendingEditId)
              : null;
            if (pendingOpenStory) {
              try {
                sessionStorage.removeItem('sb_pending_open_story_id');
              } catch {}
              selectStory(pendingOpenStory);
              setTimeout(() => {
                document.getElementById('story-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            } else if (pendingStory) {
              try {
                sessionStorage.removeItem('sb_pending_edit_story_id');
              } catch {}
              selectStory(pendingStory);
              setIsEditing(true);
              setSuccessMsg(`Moved story to ${topicTitle} — ready to continue editing.`);
              setTimeout(() => {
                document.getElementById('story-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 120);
            } else {
              const defaultStory = (readOnly ? sorted.find(s => (s.mbrStoryPublishStatusCd || '').toLowerCase() === 'published') : null) || sorted[0];
              selectStory(defaultStory);
            }
          }
        } else {
          if (currentReqId !== loadRequestIdRef.current) return;
          const pendingCreateNew = consumePendingCreateNewFlag();

          setStories([]);
          setStoryStatsMap({});
          if (pendingCreateNew && !readOnly) {
            clearPendingCreateNewFlagSoon();
            handleCreateNew();
            setTimeout(() => {
              document.getElementById('story-editor-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 150);
          } else {
            setActiveStoryId(null);
            setTitle('');
            setContent('');
            setStatus('Draft');
          }
        }
      }
    } catch (err: any) {
      setError(`Failed to load stories: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const recordedViewsRef = React.useRef<Set<string>>(new Set());
  const storyContentRef = useRef<HTMLDivElement | null>(null);
  const [showScrollToStoryHint, setShowScrollToStoryHint] = useState(false);
  const [showScrollUpToStoryHint, setShowScrollUpToStoryHint] = useState(false);

  useEffect(() => {
    if (!showScrollToStoryHint) return;
    const handleViewportChange = () => {
      const contentEl = storyContentRef.current;
      if (!contentEl) {
        setShowScrollToStoryHint(false);
        return;
      }
      const rect = contentEl.getBoundingClientRect();
      // Hide once the top of the story content is comfortably visible above the fold
      if (rect.top <= window.innerHeight - 160) {
        setShowScrollToStoryHint(false);
      }
    };
    window.addEventListener('scroll', handleViewportChange, { passive: true });
    window.addEventListener('resize', handleViewportChange, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleViewportChange);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [showScrollToStoryHint]);

  const handleScrollToStory = () => {
    setShowScrollToStoryHint(false);
    storyContentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (!showScrollUpToStoryHint) return;
    const handleViewportChange = () => {
      const targetEl = storyTextareaRef.current || storyContentRef.current;
      if (!targetEl) {
        setShowScrollUpToStoryHint(false);
        return;
      }
      const rect = targetEl.getBoundingClientRect();
      // Hide once the story content window is scrolled back into view
      if (rect.top >= 40 && rect.top <= window.innerHeight - 100) {
        setShowScrollUpToStoryHint(false);
      }
    };
    window.addEventListener('scroll', handleViewportChange, { passive: true });
    window.addEventListener('resize', handleViewportChange, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleViewportChange);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [showScrollUpToStoryHint]);

  const handleScrollUpToStory = () => {
    setShowScrollUpToStoryHint(false);
    const targetEl = storyTextareaRef.current || storyContentRef.current;
    targetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const selectStory = (story: Partial<MbrStory>, isUserClick = false) => {
    setActiveStoryId(story.mbrStoryId || null);
    if (isUserClick) {
      requestAnimationFrame(() => {
        const contentEl = storyContentRef.current;
        if (!contentEl) return;
        const rect = contentEl.getBoundingClientRect();
        if (rect.top >= window.innerHeight - 120) {
          setShowScrollToStoryHint(true);
        } else {
          setShowScrollToStoryHint(false);
        }
      });
    } else {
      setShowScrollToStoryHint(false);
    }
    setGeneratedStoryAudio(undefined);
    setTitle(story.mbrStoryTitle || '');
    setTitleSub(story.mbrStoryTitleSub || '');
    originalTitleBeforeEditRef.current = story.mbrStoryTitle || '';
    const parsed = parseStoryLayout(story.mbrStoryContent || '', story.mbrStoryId, story);
    setStoryLayout(parsed.layout);
    setHeaderPhotoUrl(parsed.photoUrl);
    setHeaderPhotoCaption(parsed.caption);
    setHeaderPhotoStyle(parsed.style);
    setHeaderPhotoHeight(parsed.heightPx);
    setHeaderPhotoBgColor(parsed.bgColor);
    setContent(parsed.bodyContent);
    lastSavedContentRef.current = parsed.bodyContent;
    setHasUnsavedStoryEdits(false);
    setShowUnsavedSavePrompt(false);
    setStatus(story.mbrStoryPublishStatusCd || 'Draft');
    setActiveThreadId(story.mbrStoryThreadID);
    setActiveIntentId(story.chIntentId || resolvedChIntentId);
    setIsEditing(false);
    setError(null);
    setSuccessMsg(null);

    // Record View Activity & STORY_READ event if viewing another member's story
    if (story.mbrStoryId && !story.mbrStoryId.startsWith('temp_')) {
      (async () => {
        try {
          let currentViewerMbrId: string | null = propViewerMbrId || null;
          if (!currentViewerMbrId) {
            const storedMbr = sessionStorage.getItem('sb_current_mbr');
            if (storedMbr) {
              try {
                const parsed = JSON.parse(storedMbr);
                if (parsed.mbrId) currentViewerMbrId = parsed.mbrId;
              } catch {}
            }
          }
          if (!currentViewerMbrId) {
            const userStr = sessionStorage.getItem('user');
            if (userStr) {
              try {
                const u = JSON.parse(userStr);
                const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
                if (mbrProfile && mbrProfile.mbrId) currentViewerMbrId = mbrProfile.mbrId;
              } catch {}
            }
          }

          const storyOwnerMbrId = story.mbrMbrId || (memberId === 'm1' ? 'e20986fa-0fb9-4081-ae5d-35bc8f504df0' : memberId);
          if (currentViewerMbrId && storyOwnerMbrId && currentViewerMbrId !== storyOwnerMbrId) {
            if (isUserClick) {
              eventApi.logEvent({
                eventSiteCd: 'SB',
                eventActorId: currentViewerMbrId,
                eventActorTypeCd: 'MBR',
                eventCd: 'STORY_READ',
                eventDetail: `Member read story '${story.mbrStoryTitle || 'Untitled Story'}' by ${authorName || storyOwnerMbrId}`,
                eventTagValue: {
                  mbrStoryId: story.mbrStoryId,
                  mbrStoryTitle: story.mbrStoryTitle || undefined,
                  authorMbrId: storyOwnerMbrId,
                  topicId: resolvedTopicId || topicId || undefined,
                  topicTitle: story.mbrStoryTopicName || topicTitle || undefined,
                  source: 'StoryEditorPanelGrid',
                  isSandbox,
                }
              }).catch((err) => console.warn('Could not log STORY_READ event:', err));
            }

            const viewKey = `${currentViewerMbrId}_${story.mbrStoryId}`;
            if (!recordedViewsRef.current.has(viewKey)) {
              recordedViewsRef.current.add(viewKey);
              if (!isSandbox) {
                await mbrStoryActivityApi.createStoryActivity({
                  mbrId: storyOwnerMbrId,
                  mbrStoryId: story.mbrStoryId,
                  actMbrId: currentViewerMbrId,
                  actTypeCd: 'VIEW',
                  actDate: new Date().toISOString()
                });
                setStoryStatsMap((prev) => ({
                  ...prev,
                  [story.mbrStoryId!] : (prev[story.mbrStoryId!] || 0) + 1
                }));
              }
            }
          }
        } catch (viewErr) {
          console.warn("Could not record story view activity:", viewErr);
        }
      })();
    }
  };

  const loadCustomTopics = async () => {
    setLoadingCustomTopics(true);
    setTopicModalError(null);
    try {
      let currentMbrId = memberId || '9edb4311-a4bc-428a-8317-833f0f08fea1';
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        try {
          const u = JSON.parse(userStr);
          const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
          if (mbrProfile && mbrProfile.mbrId) currentMbrId = mbrProfile.mbrId;
        } catch (e) {}
      }
      let list: TopicCustom[] = [];
      if (isSandbox) {
        const saved = sessionStorage.getItem('sandbox_custom_topics');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            list = Array.isArray(parsed) ? parsed : [];
          } catch {
            list = [];
          }
        }
      } else {
        try {
          const dbTopics = await taskApi.getCustomTopics(currentMbrId);
          list = Array.isArray(dbTopics) ? dbTopics : [];
        } catch (err) {
          console.warn("Could not load custom topics from DB:", err);
          list = [];
        }
      }
      setCustomTopics(list);
      if (list.length > 0) {
        if (subordinateId) {
          const match = list.find((t) => (t.topicCustomId || t.mbrCustomTopicId) === subordinateId);
          setSelectedCustomTopic(match || list[0]);
        } else if (!selectedCustomTopic || !list.some(t => (t.topicCustomId || t.mbrCustomTopicId) === (selectedCustomTopic.topicCustomId || selectedCustomTopic.mbrCustomTopicId))) {
          setSelectedCustomTopic(list[0]);
        }
      } else {
        setSelectedCustomTopic(null);
      }
      return list;
    } catch (err) {
      console.warn("Error loading custom topics in StoryEditorPanel:", err);
      return [];
    } finally {
      setLoadingCustomTopics(false);
    }
  };

  const handleAddNewStoryClick = async () => {
    if (hasExhaustedCredits) {
      setExhaustedActionAttempted('Creating a new story');
      setShowExhaustedCreditsModal(true);
      return;
    }

    logStoryEditorEvent(
      'STORY_NEW_OPEN',
      `Member started a new story in topic '${topicTitle}'`
    );

    const isSparkTopic =
      topicId?.toLowerCase() === 'sparks' ||
      topicId?.toLowerCase() === 'question spark' ||
      topicId?.toLowerCase() === 'spark' ||
      topicId?.toLowerCase() === 'question sparks' ||
      topicTitle?.toLowerCase() === 'sparks' ||
      topicTitle?.toLowerCase() === 'question spark' ||
      topicTitle?.toLowerCase() === 'spark' ||
      resolvedTopicId === 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e';

    if (isSparkTopic) {
      setShowSparkModal(true);
      return;
    }

    const isOtherOrCustom = topicId?.toLowerCase() === 'other' || topicId?.toLowerCase() === 'custom' || topicTitle?.toLowerCase() === 'other' || topicTitle?.toLowerCase() === 'custom';
    
    if (isOtherOrCustom) {
      const list = await loadCustomTopics();
      setShowInlineNewTopic(false);
      setNewCustomTopicName('');
      setNewCustomTopicDesc('');
      setEditingTopicId(null);
      setTopicModalError(null);
      setShowCustomTopicModal(true);
    } else {
      handleCreateNew();
    }
  };

  const handleSelectSparkQuestion = (question: string, spark?: TopicSpark) => {
    setShowSparkModal(false);

    const newId = `temp_${Date.now()}`;
    const finalStoryTypeCd = componentName || componentNameMap[topicId?.toLowerCase()] || 'mbrStorySpark';
    const sparkTopicId = resolvedTopicId || DEFAULT_TOPIC_LOOKUP['sparks']?.topicId || 'bee8fe90-e799-4b8a-a52b-cbf390f43d2e';

    const newStory: Partial<MbrStory> = {
      mbrStoryId: newId,
      mbrStoryTitle: question,
      mbrStoryContent: '',
      mbrStoryPublishStatusCd: 'Draft',
      mbrStoryTypeCd: finalStoryTypeCd,
      mbrStorySubordinateId: spark?.sparkId || undefined,
      mbrStoryTopicName: 'Question Spark',
      topicId: sparkTopicId,
      chIntentId: resolvedChIntentId || undefined,
    };

    setStories((prev) => [...prev, newStory]);
    setActiveStoryId(newId);
    setTitle(question);
    setContent('');
    lastSavedContentRef.current = '';
    setHasUnsavedStoryEdits(false);
    setStatus('Draft');
    setActiveIntentId(newStory.chIntentId);
    setIsEditing(true);
    setError(null);
    setSuccessMsg(`Draft started with Spark Title: "${question}"`);
  };

  const handleConfirmCustomTopicSelection = (topicToUse?: TopicCustom) => {
    if (hasExhaustedCredits) {
      setExhaustedActionAttempted('Creating a new story');
      setShowExhaustedCreditsModal(true);
      return;
    }
    const target = topicToUse || selectedCustomTopic;
    if (!target) return;
    const customTopicId = target.topicCustomId || target.mbrCustomTopicId || `ct_${Date.now()}`;
    const customTopicName = target.topicCustomName || target.mbrCustomTopicName || 'Custom Topic';
    const customIntentId = target.chIntentId || resolvedChIntentId || DEFAULT_TOPIC_LOOKUP['other'].chIntentId;

    const newId = `temp_${Date.now()}`;
    const finalStoryTypeCd = componentName || componentNameMap[topicId?.toLowerCase()] || 'sbMbrStryCustom';
    const newStory: Partial<MbrStory> = {
      mbrStoryId: newId,
      mbrStoryTitle: '',
      mbrStoryContent: '',
      mbrStoryPublishStatusCd: 'Draft',
      mbrStoryTypeCd: finalStoryTypeCd,
      mbrStorySubordinateId: customTopicId,
      mbrStoryTopicName: customTopicName,
      topicId: resolvedTopicId || DEFAULT_TOPIC_LOOKUP['other'].topicId,
      chIntentId: customIntentId,
      mbrCustomTopicId: customTopicId
    };
    setStories((prev) => [...prev, newStory]);
    setActiveStoryId(newId);
    setTitle('');
    setTitleValidationError(false);
    setTitleSub('');
    setContent('');
    lastSavedContentRef.current = '';
    setHasUnsavedStoryEdits(false);
    setStatus('Draft');
    setActiveIntentId(customIntentId);
    setIsEditing(true);
    setError(null);
    setSuccessMsg(null);
    setShowCustomTopicModal(false);
  };

  const handleCreateCustomTopicInline = async () => {
    if (hasExhaustedCredits) {
      setExhaustedActionAttempted('Creating a new story');
      setShowExhaustedCreditsModal(true);
      return;
    }

    const trimmedName = newCustomTopicName.trim();
    if (!trimmedName) return;
    if (trimmedName.length > 22) {
      setTopicModalError('Topic name cannot exceed 22 characters.');
      return;
    }
    setCreatingCustomTopic(true);
    setTopicModalError(null);
    try {
      let currentMbrId = memberId || '9edb4311-a4bc-428a-8317-833f0f08fea1';
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        try {
          const u = JSON.parse(userStr);
          const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
          if (mbrProfile && mbrProfile.mbrId) currentMbrId = mbrProfile.mbrId;
        } catch (e) {}
      }
      const newCustomTopic: TopicCustom = {
        topicCustomId: `ct_${Date.now()}`,
        mbrId: currentMbrId,
        topicCustomName: trimmedName,
        topicCustomTopicDesc: newCustomTopicDesc.trim() || `Memories and reflections for ${trimmedName}.`,
        chIntentId: DEFAULT_TOPIC_LOOKUP['other'].chIntentId,
        mbrCustomTopicId: `ct_${Date.now()}`,
        mbrCustomTopicName: trimmedName,
        mbrCustomTopicDesc: newCustomTopicDesc.trim() || `Memories and reflections for ${trimmedName}.`
      };
      if (isSandbox) {
        const nextList = [...customTopics, newCustomTopic];
        setCustomTopics(nextList);
        sessionStorage.setItem('sandbox_custom_topics', JSON.stringify(nextList));
        setNewCustomTopicName('');
        setNewCustomTopicDesc('');
        setShowInlineNewTopic(false);
        handleConfirmCustomTopicSelection(newCustomTopic);
      } else {
        try {
          const created = await taskApi.createCustomTopic(newCustomTopic);
          setCustomTopics((prev) => [...prev, created]);
          setNewCustomTopicName('');
          setNewCustomTopicDesc('');
          setShowInlineNewTopic(false);
          handleConfirmCustomTopicSelection(created);
        } catch (e) {
          const nextList = [...customTopics, newCustomTopic];
          setCustomTopics(nextList);
          sessionStorage.setItem('sandbox_custom_topics', JSON.stringify(nextList));
          setNewCustomTopicName('');
          setNewCustomTopicDesc('');
          setShowInlineNewTopic(false);
          handleConfirmCustomTopicSelection(newCustomTopic);
        }
      }
    } catch (err: any) {
      setTopicModalError(`Failed to create custom topic: ${err.message || err}`);
    } finally {
      setCreatingCustomTopic(false);
    }
  };

  const handleStartEditCustomTopic = (e: React.MouseEvent, ct: TopicCustom) => {
    e.stopPropagation();
    const id = ct.topicCustomId || ct.mbrCustomTopicId || '';
    setEditingTopicId(id);
    setEditTopicName(ct.topicCustomName || ct.mbrCustomTopicName || '');
    setEditTopicDesc(ct.topicCustomTopicDesc || ct.mbrCustomTopicDesc || (ct as any).topicCustomTipicDesc || '');
    setTopicModalError(null);
  };

  const handleCancelEditCustomTopic = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingTopicId(null);
    setEditTopicName('');
    setEditTopicDesc('');
    setTopicModalError(null);
  };

  const handleSaveCustomTopicEdit = async (e: React.MouseEvent, ct: TopicCustom) => {
    e.stopPropagation();
    const trimmed = editTopicName.trim();
    if (!trimmed) {
      setTopicModalError('Topic name cannot be empty.');
      return;
    }
    if (trimmed.length > 22) {
      setTopicModalError('Topic name cannot exceed 22 characters.');
      return;
    }
    setSavingTopicEdit(true);
    setTopicModalError(null);
    try {
      const id = ct.topicCustomId || ct.mbrCustomTopicId || '';
      let currentMbrId = memberId || '9edb4311-a4bc-428a-8317-833f0f08fea1';
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        try {
          const u = JSON.parse(userStr);
          const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
          if (mbrProfile && mbrProfile.mbrId) currentMbrId = mbrProfile.mbrId;
        } catch {}
      }

      const updatedCt: TopicCustom = {
        ...ct,
        topicCustomName: trimmed,
        topicCustomTopicDesc: editTopicDesc.trim() || undefined,
        mbrCustomTopicName: trimmed,
        mbrCustomTopicDesc: editTopicDesc.trim() || undefined
      };

      if (isSandbox || id.startsWith('ct_remember') || id.startsWith('ct_flash') || id.startsWith('ct_')) {
        const nextList = customTopics.map((t) => (t.topicCustomId || t.mbrCustomTopicId) === id ? updatedCt : t);
        setCustomTopics(nextList);
        sessionStorage.setItem('sandbox_custom_topics', JSON.stringify(nextList));
      } else {
        try {
          await taskApi.updateCustomTopic(id, {
            mbrId: currentMbrId,
            topicCustomName: trimmed,
            topicCustomTopicDesc: editTopicDesc.trim() || undefined
          });
          const refreshed = await taskApi.getCustomTopics(currentMbrId);
          setCustomTopics(Array.isArray(refreshed) ? refreshed : []);
        } catch (err: any) {
          console.warn("Could not update custom topic in DB, updating locally:", err);
          const nextList = customTopics.map((t) => (t.topicCustomId || t.mbrCustomTopicId) === id ? updatedCt : t);
          setCustomTopics(nextList);
          sessionStorage.setItem('sandbox_custom_topics', JSON.stringify(nextList));
        }
      }

      if ((selectedCustomTopic?.topicCustomId || selectedCustomTopic?.mbrCustomTopicId) === id) {
        setSelectedCustomTopic(updatedCt);
      }
      setEditingTopicId(null);
    } catch (err: any) {
      setTopicModalError(`Failed to save topic edit: ${err.message || err}`);
    } finally {
      setSavingTopicEdit(false);
    }
  };

  const handleDeleteCustomTopic = async (e: React.MouseEvent, ct: TopicCustom) => {
    e.stopPropagation();
    const id = ct.topicCustomId || ct.mbrCustomTopicId || '';
    setDeletingTopicId(id);
    setTopicModalError(null);
    try {
      let currentMbrId = memberId || '9edb4311-a4bc-428a-8317-833f0f08fea1';
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        try {
          const u = JSON.parse(userStr);
          const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
          if (mbrProfile && mbrProfile.mbrId) currentMbrId = mbrProfile.mbrId;
        } catch {}
      }

      if (isSandbox || id.startsWith('ct_')) {
        const nextList = customTopics.filter((t) => (t.topicCustomId || t.mbrCustomTopicId) !== id);
        setCustomTopics(nextList);
        sessionStorage.setItem('sandbox_custom_topics', JSON.stringify(nextList));
        if ((selectedCustomTopic?.topicCustomId || selectedCustomTopic?.mbrCustomTopicId) === id) {
          setSelectedCustomTopic(nextList[0] || null);
        }
      } else {
        try {
          await taskApi.deleteCustomTopic(id);
          const refreshed = await taskApi.getCustomTopics(currentMbrId);
          const nextTopics = Array.isArray(refreshed) ? refreshed : [];
          setCustomTopics(nextTopics);
          if ((selectedCustomTopic?.topicCustomId || selectedCustomTopic?.mbrCustomTopicId) === id) {
            setSelectedCustomTopic(nextTopics[0] || null);
          }
        } catch (err: any) {
          console.warn("Could not delete custom topic from DB, deleting locally:", err);
          const nextList = customTopics.filter((t) => (t.topicCustomId || t.mbrCustomTopicId) !== id);
          setCustomTopics(nextList);
          sessionStorage.setItem('sandbox_custom_topics', JSON.stringify(nextList));
          if ((selectedCustomTopic?.topicCustomId || selectedCustomTopic?.mbrCustomTopicId) === id) {
            setSelectedCustomTopic(nextList[0] || null);
          }
        }
      }
    } catch (err: any) {
      setTopicModalError(`Failed to delete topic: ${err.message || err}`);
    } finally {
      setDeletingTopicId(null);
    }
  };

  const handleCreateNew = (customTopic?: TopicCustom) => {
    const isOtherOrCustom = topicId?.toLowerCase() === 'other' || topicId?.toLowerCase() === 'custom' || topicTitle?.toLowerCase() === 'other' || topicTitle?.toLowerCase() === 'custom';
    const customTopicId = customTopic?.topicCustomId || customTopic?.mbrCustomTopicId || (isOtherOrCustom ? subordinateId : undefined);
    const customTopicName = customTopic?.topicCustomName || customTopic?.mbrCustomTopicName || (isOtherOrCustom ? subordinateName : undefined);
    const customIntentId = customTopic?.chIntentId || resolvedChIntentId || (isOtherOrCustom ? DEFAULT_TOPIC_LOOKUP['other'].chIntentId : undefined);

    const newId = `temp_${Date.now()}`;
    const finalStoryTypeCd = (topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly') ? 'sbMbrStryFamly' : (componentName || componentNameMap[topicId?.toLowerCase()] || topicId);
    const resolvedTopicName = customTopicName || subordinateName || (topicTitle && topicTitle !== 'Section' ? topicTitle : undefined) || matchedTopic?.topicFullName || matchedTopic?.topicName || 'Story';
    const newStory: Partial<MbrStory> = {
      mbrStoryId: newId,
      mbrStoryTitle: '',
      mbrStoryContent: '',
      mbrStoryPublishStatusCd: 'Draft',
      mbrStoryTypeCd: finalStoryTypeCd,
      mbrStorySubordinateId: customTopicId || subordinateId || undefined,
      mbrStoryTopicName: resolvedTopicName,
      topicId: resolvedTopicId,
      chIntentId: customIntentId || resolvedChIntentId,
      mbrCustomTopicId: customTopicId || (isOtherOrCustom ? (subordinateId || undefined) : undefined)
    };
    setStories((prev) => [...prev, newStory]);
    setActiveStoryId(newId);
    setTitle('');
    setTitleValidationError(false);
    setTitleSub('');
    setContent('');
    lastSavedContentRef.current = '';
    setHasUnsavedStoryEdits(false);
    setStoryLayout('default');
    setHeaderPhotoUrl('');
    setHeaderPhotoCaption('');
    setHeaderPhotoStyle('banner');
    setHeaderPhotoHeight(HEADER_PHOTO_DEFAULTS.banner.default);
    setHeaderPhotoBgColor(DEFAULT_HEADER_PHOTO_BG);
    setStatus('Draft');
    setActiveIntentId(newStory.chIntentId);
    setIsEditing(true);
    setError(null);
    setSuccessMsg(null);
    setShowCustomTopicModal(false);
  };

  // Open a brand-new draft story pre-loaded with a short engaging title from a Story Spark idea
  useEffect(() => {
    const buildShortSparkTitle = (question: string, fallbackTopic?: string): string => {
      const cleaned = (question || '')
        .replace(/[?!.]+$/g, '')
        .replace(
          /^(?:what\s+(?:was|is|were|are|would\s+be|did|made|sounds,?\s*smells,?\s*or\s*sights)|which|who\s+(?:was|is|played)|how\s+(?:did|do|has|have)|where\s+(?:did|were|was)|when\s+(?:did|was)|describe\s+(?:a|the|your|an)|tell\s+(?:the\s+story\s+of|about)\s*(?:a|the|your)?|if\s+you\s+could\s+\w+\s*(?:one|a)?|looking\s+back,?\s*what)\s+/i,
          ''
        )
        .replace(/^(?:the\s+most\s+vivid\s+memory\s+of|your\s+most\s+unforgettable\s+memory\s+related\s+to|your\s+favorite|your|a|an|the)\s+/i, '')
        .replace(/\b(?:that\s+you|you\s+will|still\s+echo|made\s+one\s+of|taught\s+you\s+the\s+most|stands\s+out\s+most).*$/i, '')
        .replace(/[,;:—–-].*$/, '')
        .trim();

      const words = cleaned.split(/\s+/).filter(Boolean).slice(0, 5);
      if (words.length < 2) {
        return fallbackTopic && fallbackTopic !== 'Section'
          ? `Memories of ${fallbackTopic}`
          : 'A Cherished Memory';
      }
      const minorWords = new Set(['a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'and', 'or', 'from', 'by']);
      return words
        .map((w, idx) => {
          const lower = w.toLowerCase();
          if (idx > 0 && minorWords.has(lower)) return lower;
          return lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join(' ');
    };

    const handleStartFromSparkIdea = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const ideaQuestion: string | undefined = detail?.ideaQuestion;
      const spark: TopicSpark | undefined = detail?.spark;
      if (!ideaQuestion) return;

      if (hasExhaustedCredits) {
        setExhaustedActionAttempted('Creating a new story');
        setShowExhaustedCreditsModal(true);
        return;
      }

      logStoryEditorEvent(
        'STORY_NEW_OPEN',
        `Member started a new story from Story Spark idea in topic '${topicTitle}': "${ideaQuestion}"`
      );

      const isOtherOrCustom =
        topicId?.toLowerCase() === 'other' ||
        topicId?.toLowerCase() === 'custom' ||
        topicTitle?.toLowerCase() === 'other' ||
        topicTitle?.toLowerCase() === 'custom';

      const newId = `temp_${Date.now()}`;
      const finalStoryTypeCd =
        topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly'
          ? 'sbMbrStryFamly'
          : componentName || componentNameMap[topicId?.toLowerCase()] || topicId;
      const resolvedTopicName =
        subordinateName ||
        (topicTitle && topicTitle !== 'Section' ? topicTitle : undefined) ||
        matchedTopic?.topicFullName ||
        matchedTopic?.topicName ||
        'Story';

      const dbSparkTitle = spark?.sparkTitle?.trim();
      const initialShortTitle = dbSparkTitle || buildShortSparkTitle(ideaQuestion, resolvedTopicName);

      const newStory: Partial<MbrStory> = {
        mbrStoryId: newId,
        mbrStoryTitle: initialShortTitle,
        mbrStoryContent: '',
        mbrStoryPublishStatusCd: 'Draft',
        mbrStoryTypeCd: finalStoryTypeCd,
        mbrStorySubordinateId: subordinateId || spark?.sparkId || undefined,
        mbrStoryTopicName: resolvedTopicName,
        topicId: resolvedTopicId,
        chIntentId: resolvedChIntentId || (isOtherOrCustom ? DEFAULT_TOPIC_LOOKUP['other'].chIntentId : undefined),
        mbrCustomTopicId: isOtherOrCustom ? subordinateId || undefined : undefined
      };

      setStories((prev) => [...prev, newStory]);
      setActiveStoryId(newId);
      setTitle(initialShortTitle);
      setContent('');
      lastSavedContentRef.current = '';
      setHasUnsavedStoryEdits(false);
      setStoryLayout('default');
      setHeaderPhotoUrl('');
      setHeaderPhotoCaption('');
      setHeaderPhotoStyle('banner');
      setStatus('Draft');
      setActiveIntentId(newStory.chIntentId);
      setIsEditing(true);
      setError(null);
      setSuccessMsg(`Story Spark: "${ideaQuestion}"`);
      setShowCustomTopicModal(false);

      setTimeout(() => {
        const el = document.getElementById('story-editor-panel');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);

      // Only call AI title generator as a fallback when the topicSpark record has no pre-populated sparkTitle
      if (!dbSparkTitle && !isSandbox) {
        storySparkAiApi
          .generateTitle({
            spark_question: ideaQuestion,
            topic_title: resolvedTopicName
          })
          .then((res) => {
            const aiTitle = res?.title?.trim();
            if (!aiTitle) return;
            setTitle((curr) => (curr === initialShortTitle ? aiTitle : curr));
            setStories((prev) =>
              prev.map((s) =>
                s.mbrStoryId === newId && s.mbrStoryTitle === initialShortTitle
                  ? { ...s, mbrStoryTitle: aiTitle }
                  : s
              )
            );
          })
          .catch((err) => {
            console.warn('Could not refine short Story Spark title with AI, keeping local title:', err);
          });
      }
    };

    window.addEventListener('start-story-from-spark-idea', handleStartFromSparkIdea);
    return () => {
      window.removeEventListener('start-story-from-spark-idea', handleStartFromSparkIdea);
    };
  }, [
    hasExhaustedCredits,
    isSandbox,
    topicId,
    topicTitle,
    componentName,
    subordinateId,
    subordinateName,
    resolvedTopicId,
    resolvedChIntentId,
    matchedTopic
  ]);

  const handleOpenChangeTopicModal = () => {
    setChangeTopicError(null);
    const currentId =
      (activeStory?.topicId && isUuid(activeStory.topicId) ? activeStory.topicId : null) ||
      (resolvedTopicId && isUuid(resolvedTopicId) ? resolvedTopicId : null) ||
      availableTopicOptions[0]?.topicId ||
      '';
    setSelectedNewTopicId(currentId);
    setShowChangeTopicModal(true);
  };

  const handleConfirmChangeTopic = async () => {
    if (!title.trim()) {
      setChangeTopicError('Please enter a story title before moving this story.');
      return;
    }
    const targetTopic = availableTopicOptions.find((t) => t.topicId === selectedNewTopicId);
    if (!targetTopic) {
      setChangeTopicError('Please choose a valid topic category.');
      return;
    }

    setChangingTopic(true);
    setChangeTopicError(null);

    try {
      const currentMbrId = await resolveCurrentMbrId(memberId, resolvedMbrId);
      setResolvedMbrId(currentMbrId);

      const targetNameLower = (targetTopic.topicName || '').toLowerCase().trim();
      const targetStoryTypeCd = (
        targetNameLower === 'family' || targetTopic.topicComponent === 'sbMbrStryFamilyMember'
          ? 'sbMbrStryFamly'
          : targetTopic.topicComponent || componentNameMap[targetNameLower] || 'sbMbrStryCustom'
      ).slice(0, 40);
      const targetTopicLabel = (targetTopic.topicFullName || targetTopic.topicName).slice(0, 40);
      const targetChIntentId =
        targetTopic.chIntentId ||
        DEFAULT_TOPIC_LOOKUP[targetNameLower]?.chIntentId ||
        activeStory?.chIntentId ||
        resolvedChIntentId;

      const version = activeStory ? (activeStory.mbrStoryVersion || 1) : 1;
      const todayDateStr = new Date().toISOString().split('T')[0];

      let finalContent = content.replace(/^<!--story-layout:[\s\S]*?-->\s*/, '');
      if (storyLayout === 'news_header' && headerPhotoUrl) {
        const meta = {
          layout: storyLayout,
          headerPhotoUrl,
          headerPhotoCaption,
          headerPhotoStyle,
        };
        finalContent = `<!--story-layout:${JSON.stringify(meta)}-->\n\n${finalContent}`;
      }

      const updatedStory: Partial<MbrStory> = {
        mbrStoryId: activeStoryId && !activeStoryId.startsWith('temp_') ? activeStoryId : undefined,
        mbrStoryTitle: title.trim().slice(0, 240),
        mbrStoryContent: finalContent,
        mbrStoryLayoutCd: storyLayout,
        mbrStoryHeaderPhotoUrl: headerPhotoUrl || undefined,
        mbrStoryHeaderPhotoCaption: headerPhotoCaption || undefined,
        mbrStoryHeaderPhotoStyleCd: formatHeaderPhotoStyle(headerPhotoStyle || 'banner', headerPhotoHeight, headerPhotoBgColor),
        mbrStoryPublishStatusCd: status,
        mbrStoryPublishedDate:
          (status || '').toLowerCase() === 'published'
            ? activeStory?.mbrStoryPublishedDate || todayDateStr
            : activeStory?.mbrStoryPublishedDate,
        mbrStoryTypeCd: targetStoryTypeCd,
        mbrStorySubordinateId: undefined,
        mbrStoryTopicName: targetTopicLabel,
        mbrMbrId: currentMbrId,
        mbrStoryVersion: version,
        mbrStoryThreadID: activeThreadId ? activeThreadId.slice(0, 88) : undefined,
        chIntentId: targetChIntentId,
        topicId: targetTopic.topicId,
        mbrCustomTopicId: undefined,
        mbrStoryOriginalId: isUuid(activeStory?.mbrStoryOriginalId)
          ? activeStory?.mbrStoryOriginalId
          : undefined,
      };

      let savedStoryId = activeStoryId || `st_${Date.now()}`;

      if (isSandbox) {
        const oldStoryTypeCd =
          topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly'
            ? 'sbMbrStryFamly'
            : componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom';
        const oldSandboxKey = `sandbox_stories_${oldStoryTypeCd}_${subordinateId || 'all'}`;
        const newSandboxKey = `sandbox_stories_${targetStoryTypeCd}_all`;

        const sandboxStory: Partial<MbrStory> = {
          ...updatedStory,
          mbrStoryId: savedStoryId,
        };

        // Remove from old sandbox list
        const remainingOld = stories.filter((s) => s.mbrStoryId !== activeStoryId);
        sessionStorage.setItem(oldSandboxKey, JSON.stringify(remainingOld));

        // Add to new sandbox list
        let targetList: Partial<MbrStory>[] = [];
        try {
          const existingStr = sessionStorage.getItem(newSandboxKey);
          if (existingStr) targetList = JSON.parse(existingStr);
        } catch {}
        targetList = [sandboxStory, ...targetList.filter((s) => s.mbrStoryId !== savedStoryId)];
        sessionStorage.setItem(newSandboxKey, JSON.stringify(targetList));
      } else {
        let savedResult: MbrStory;
        if (activeStoryId && !activeStoryId.startsWith('temp_')) {
          savedResult = await taskApi.updateStory(activeStoryId, updatedStory);
        } else {
          savedResult = await taskApi.createStory(updatedStory);
        }
        savedStoryId = savedResult.mbrStoryId;
      }

      playUiSound('STORY_SAVE');
      logStoryEditorEvent(
        'STORY_UPDATE',
        `Member moved story '${title.trim()}' to topic '${targetTopic.topicFullName}'`,
        { mbrStoryId: savedStoryId, newTopicId: targetTopic.topicId, newTopicName: targetTopic.topicName }
      );

      try {
        sessionStorage.setItem('sb_pending_edit_story_id', savedStoryId);
        sessionStorage.setItem('sb_author_active_section', targetTopic.topicName);
      } catch {}

      setShowChangeTopicModal(false);
      window.dispatchEvent(new CustomEvent('stats-updated'));
      window.dispatchEvent(
        new CustomEvent('author-navigate-section', {
          detail: {
            section: targetTopic.topicName,
            storyId: savedStoryId,
            editMode: true,
          },
        })
      );
    } catch (err: any) {
      setChangeTopicError(err?.message || 'Unable to move story to the selected topic.');
    } finally {
      setChangingTopic(false);
    }
  };

  const handleSave = async () => {
    setShowUnsavedSavePrompt(false);
    if (!title.trim()) {
      setTitleValidationError(true);
      setError('Please enter a Story Title before saving your story.');
      storyTitleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      storyTitleInputRef.current?.focus();
      return;
    }
    setTitleValidationError(false);

    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const currentMbrId = await resolveCurrentMbrId(memberId, resolvedMbrId);
      setResolvedMbrId(currentMbrId);

      const finalStoryTypeCd = (topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly') ? 'sbMbrStryFamly' : (componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom');
      const sandboxKey = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;

      // Find original version from active story
      const activeStory = stories.find((s) => s.mbrStoryId === activeStoryId);
      const version = activeStory ? (activeStory.mbrStoryVersion || 1) : 1;
      const todayDateStr = new Date().toISOString().split('T')[0];

      const rawSubordinateId = activeStory?.mbrStorySubordinateId || activeStory?.mbrCustomTopicId || subordinateId;
      const validSubordinateId = isUuid(rawSubordinateId) ? rawSubordinateId : undefined;
      const validCustomTopicId = isUuid(activeStory?.mbrCustomTopicId) ? activeStory?.mbrCustomTopicId : (isUuid(subordinateId) ? subordinateId : undefined);
      const isOtherOrCustomStory = (topicId || '').toLowerCase() === 'other' || (topicId || '').toLowerCase() === 'custom' || finalStoryTypeCd === 'sbMbrStryCustom' || activeStory?.mbrStoryTypeCd === 'sbMbrStryCustom';
      const fallbackTopicId = isOtherOrCustomStory ? 'f3bc73b4-d4db-4390-ad3b-6aa07af70e4e' : (DEFAULT_TOPIC_LOOKUP[topicId?.toLowerCase()]?.topicId || 'f3bc73b4-d4db-4390-ad3b-6aa07af70e4e');
      const fallbackChIntentId = isOtherOrCustomStory ? 'c75f4efc-8a83-4084-89a4-e3ab49798d60' : (DEFAULT_TOPIC_LOOKUP[topicId?.toLowerCase()]?.chIntentId || 'c75f4efc-8a83-4084-89a4-e3ab49798d60');

      const validTopicId = isUuid(activeStory?.topicId) ? activeStory?.topicId : (isUuid(resolvedTopicId) ? resolvedTopicId : fallbackTopicId);
      const validChIntentId = isUuid(activeIntentId) ? activeIntentId : (isUuid(activeStory?.chIntentId) ? activeStory?.chIntentId : (isUuid(resolvedChIntentId) ? resolvedChIntentId : fallbackChIntentId));

      const isTopicOtherOrCustom = (topicId || '').toLowerCase() === 'other' || (topicId || '').toLowerCase() === 'custom' || (topicTitle || '').toLowerCase() === 'other' || (topicTitle || '').toLowerCase() === 'custom';
      const effectiveStoryTopic = (activeStory?.mbrStoryTopicName && (isTopicOtherOrCustom || activeStory.mbrStoryTopicName !== 'Other'))
        ? activeStory.mbrStoryTopicName
        : undefined;

      const derivedTopicStr = effectiveStoryTopic || subordinateName || (topicTitle && topicTitle !== 'Section' ? topicTitle : undefined) || matchedTopic?.topicFullName || matchedTopic?.topicName || 'Other';
      const cleanTopicName = derivedTopicStr ? derivedTopicStr.slice(0, 40) : undefined;

      // Prepare content with layout metadata if custom layout or header photo is configured
      let finalContent = content.replace(/^<!--story-layout:[\s\S]*?-->\s*/, '');
      if (storyLayout === 'news_header' && headerPhotoUrl) {
        const meta = {
          layout: storyLayout,
          headerPhotoUrl,
          headerPhotoCaption,
          headerPhotoStyle
        };
        finalContent = `<!--story-layout:${JSON.stringify(meta)}-->\n\n${finalContent}`;
        if (activeStoryId) {
          sessionStorage.setItem(`story_layout_${activeStoryId}`, storyLayout);
          sessionStorage.setItem(`story_header_photo_${activeStoryId}`, headerPhotoUrl);
          sessionStorage.setItem(`story_header_caption_${activeStoryId}`, headerPhotoCaption);
          sessionStorage.setItem(`story_header_style_${activeStoryId}`, headerPhotoStyle);
        }
      } else if (activeStoryId) {
        sessionStorage.setItem(`story_layout_${activeStoryId}`, 'default');
        sessionStorage.removeItem(`story_header_photo_${activeStoryId}`);
        sessionStorage.removeItem(`story_header_caption_${activeStoryId}`);
        sessionStorage.removeItem(`story_header_style_${activeStoryId}`);
      }

      // Check if user is publishing a draft story that has an original published story reference
      const isPublishingDraftWithOriginal = (status || '').toLowerCase() === 'published' && activeStory && activeStory.mbrStoryOriginalId && isUuid(activeStory.mbrStoryOriginalId);

      if (isPublishingDraftWithOriginal) {
        const originalId = activeStory.mbrStoryOriginalId!;
        const updatedOriginalStory: Partial<MbrStory> = {
          mbrStoryTitle: title.trim().slice(0, 240),
          mbrStoryContent: finalContent,
          mbrStoryLayoutCd: storyLayout,
          mbrStoryHeaderPhotoUrl: headerPhotoUrl || undefined,
          mbrStoryHeaderPhotoCaption: headerPhotoCaption || undefined,
          mbrStoryHeaderPhotoStyleCd: formatHeaderPhotoStyle(headerPhotoStyle || 'banner', headerPhotoHeight, headerPhotoBgColor),
          mbrStoryPublishStatusCd: 'Published',
          mbrStoryPublishedDate: activeStory.mbrStoryPublishedDate || todayDateStr,
          mbrStoryTypeCd: finalStoryTypeCd.slice(0, 40),
          mbrStorySubordinateId: validSubordinateId,
          mbrStoryTopicName: cleanTopicName,
          mbrMbrId: currentMbrId,
          mbrStoryVersion: version,
          mbrStoryThreadID: activeThreadId ? activeThreadId.slice(0, 88) : undefined,
          chIntentId: validChIntentId,
          topicId: validTopicId,
          mbrCustomTopicId: validCustomTopicId,
        };

        if (isSandbox) {
          const nextList = stories
            .filter((s) => s.mbrStoryId !== activeStoryId)
            .map((s) => (s.mbrStoryId === originalId ? { ...updatedOriginalStory, mbrStoryId: originalId } : s));
          if (!nextList.some((s) => s.mbrStoryId === originalId)) {
            nextList.push({ ...updatedOriginalStory, mbrStoryId: originalId });
          }
          setStories(nextList);
          sessionStorage.setItem(sandboxKey, JSON.stringify(nextList));
          const updatedTarget = nextList.find((s) => s.mbrStoryId === originalId) || { ...updatedOriginalStory, mbrStoryId: originalId };
          selectStory(updatedTarget);
          setSuccessMsg('Published draft changes to original story, and removed draft copy!');
          logStoryEditorEvent(
            'STORY_PUBLISH',
            `Member published story '${updatedOriginalStory.mbrStoryTitle}'`,
            { mbrStoryId: originalId, publishStatus: 'Published' }
          );
        } else {
          const savedResult = await taskApi.updateStory(originalId, updatedOriginalStory);
          if (activeStoryId && activeStoryId !== originalId && !activeStoryId.startsWith('temp_')) {
            try {
              await taskApi.deleteStory(activeStoryId);
            } catch (delErr) {
              console.warn("Could not delete draft story after publishing:", delErr);
            }
          }
          const nextList = stories
            .filter((s) => s.mbrStoryId !== activeStoryId)
            .map((s) => (s.mbrStoryId === originalId ? savedResult : s));
          if (!nextList.some((s) => s.mbrStoryId === originalId)) {
            nextList.push(savedResult);
          }
          setStories(nextList);
          selectStory(savedResult);
          setSuccessMsg('Published draft changes to original story, and removed draft copy!');
          window.dispatchEvent(new CustomEvent('stats-updated'));
        }
        setIsEditing(false);
        return;
      }

      // Check if the story title or body text actually changed during this edit session
      const storyTextChanged =
        title.trim() !== (originalTitleBeforeEditRef.current || '').trim() ||
        content !== (lastSavedContentRef.current || '');

      let aiVoiceInvalidated = false;
      if (storyTextChanged && activeStoryId && !activeStoryId.startsWith('temp_')) {
        const deletedVoice = await deleteStoryAiVoiceNarration(activeStoryId, currentMbrId);
        if (deletedVoice || activeStory?.mbrStoryAiVoiceFlag) {
          aiVoiceInvalidated = true;
        }
      }

      const updatedStory: Partial<MbrStory> = {
        mbrStoryId: (activeStoryId && !activeStoryId.startsWith('temp_')) ? activeStoryId : undefined,
        mbrStoryTitle: title.trim().slice(0, 240),
        mbrStoryTitleSub: titleSub.trim() ? titleSub.trim().slice(0, 240) : null,
        mbrStoryContent: finalContent,
        mbrStoryLayoutCd: storyLayout,
        mbrStoryHeaderPhotoUrl: headerPhotoUrl || undefined,
        mbrStoryHeaderPhotoCaption: headerPhotoCaption || undefined,
        mbrStoryHeaderPhotoStyleCd: formatHeaderPhotoStyle(headerPhotoStyle || 'banner', headerPhotoHeight, headerPhotoBgColor),
        mbrStoryPublishStatusCd: status,
        mbrStoryPublishedDate: (status || '').toLowerCase() === 'published' ? (activeStory?.mbrStoryPublishedDate || todayDateStr) : activeStory?.mbrStoryPublishedDate,
        mbrStoryTypeCd: finalStoryTypeCd.slice(0, 40),
        mbrStorySubordinateId: validSubordinateId,
        mbrStoryTopicName: cleanTopicName,
        mbrMbrId: currentMbrId,
        mbrStoryVersion: version,
        mbrStoryThreadID: activeThreadId ? activeThreadId.slice(0, 88) : undefined,
        chIntentId: validChIntentId,
        topicId: validTopicId,
        mbrCustomTopicId: validCustomTopicId,
        mbrStoryOriginalId: isUuid(activeStory?.mbrStoryOriginalId) ? activeStory?.mbrStoryOriginalId : undefined,
        ...(aiVoiceInvalidated
          ? { mbrStoryAiVoiceFlag: false, mbrStoryAiVoiceDate: null as any }
          : {}),
      };

      if (isSandbox) {
        // In Sandbox mode, keep a temp/mock ID
        const sandboxStory = {
          ...updatedStory,
          mbrStoryId: activeStoryId || `st_${Date.now()}`
        };
        const nextList = stories.map((s) =>
          s.mbrStoryId === activeStoryId ? sandboxStory : s
        );
        if (!stories.some((s) => s.mbrStoryId === activeStoryId)) {
          nextList.push(sandboxStory);
        }
        setStories(nextList);
        sessionStorage.setItem(sandboxKey, JSON.stringify(nextList));
        setSuccessMsg(
          aiVoiceInvalidated
            ? 'Story saved! Previous AI Voice Narration was removed because the story changed.'
            : 'Story saved successfully to Sandbox!'
        );
      playUiSound('STORY_SAVE');
        const isExistingSandboxStory = Boolean(activeStoryId && !activeStoryId.startsWith('temp_'));
        const sandboxEventCd = (status || '').toLowerCase() === 'published'
          ? 'STORY_PUBLISH'
          : (isExistingSandboxStory ? 'STORY_UPDATE' : 'STORY_CREATE');
        logStoryEditorEvent(
          sandboxEventCd,
          `Member ${sandboxEventCd === 'STORY_CREATE' ? 'created' : sandboxEventCd === 'STORY_PUBLISH' ? 'published' : 'updated'} story '${sandboxStory.mbrStoryTitle}'`,
          { mbrStoryId: sandboxStory.mbrStoryId, publishStatus: status }
        );
      } else {
        let savedResult: MbrStory;
        if (activeStoryId && !activeStoryId.startsWith('temp_')) {
          savedResult = await taskApi.updateStory(activeStoryId, updatedStory);
        } else {
          savedResult = await taskApi.createStory(updatedStory);
          if (storyLayout === 'news_header' && headerPhotoUrl && savedResult?.mbrStoryId) {
            sessionStorage.setItem(`story_layout_${savedResult.mbrStoryId}`, storyLayout);
            sessionStorage.setItem(`story_header_photo_${savedResult.mbrStoryId}`, headerPhotoUrl);
            sessionStorage.setItem(`story_header_caption_${savedResult.mbrStoryId}`, headerPhotoCaption);
            sessionStorage.setItem(`story_header_style_${savedResult.mbrStoryId}`, headerPhotoStyle);
          }
        }
        
        // Update local state stories list
        const finalSavedResult: MbrStory = aiVoiceInvalidated
          ? { ...savedResult, mbrStoryAiVoiceFlag: false, mbrStoryAiVoiceDate: undefined }
          : savedResult;
        const nextList = stories.map((s) =>
          s.mbrStoryId === activeStoryId ? finalSavedResult : s
        );
        if (!stories.some((s) => s.mbrStoryId === activeStoryId)) {
          nextList.push(finalSavedResult);
        }
        setStories(nextList);
        setActiveStoryId(finalSavedResult.mbrStoryId);
        setSuccessMsg(
          aiVoiceInvalidated
            ? 'Story saved! Previous AI Voice Narration was removed because the story changed.'
            : 'Story saved successfully to database!'
        );
      playUiSound('STORY_SAVE');
      }
      originalTitleBeforeEditRef.current = title.trim();
      lastSavedContentRef.current = content;
      setHasUnsavedStoryEdits(false);
      setIsEditing(false);
      if ((status || 'Draft').toLowerCase() !== 'published') {
        setShowPostSavePublishModal(true);
      }
    } catch (err: any) {
      setError(`Failed to save story: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!activeStoryId) return;
    setShowDeleteModal(true);
  };

  const executeDelete = async () => {
    if (!activeStoryId) return;
    setDeleting(true);
    const deletedStoryId = activeStoryId;

    try {
      const finalStoryTypeCd =
        topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly'
          ? 'sbMbrStryFamly'
          : componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom';

      if (isSandbox) {
        const nextList = stories.filter((s) => s.mbrStoryId !== deletedStoryId);
        setStories(nextList);
        sessionStorage.setItem(`sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`, JSON.stringify(nextList));
        sessionStorage.setItem(`sandbox_stories_${finalStoryTypeCd}`, JSON.stringify(nextList));
        // Also prune from MbrStoryIndexPanel sandbox cache keys if present
        for (const key of [resolvedMbrId ? `sb_sandbox_stories_${resolvedMbrId}` : '', 'sb_sandbox_stories'].filter(Boolean)) {
          const raw = sessionStorage.getItem(key);
          if (raw) {
            try {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) {
                sessionStorage.setItem(key, JSON.stringify(parsed.filter((s: any) => s.mbrStoryId !== deletedStoryId)));
              }
            } catch {}
          }
        }
        if (nextList.length > 0) {
          selectStory(nextList[0]);
        } else {
          setTitle('');
          setContent('');
          setActiveStoryId(null);
        }
      } else {
        if (!deletedStoryId.startsWith('temp_')) {
          await taskApi.deleteStory(deletedStoryId);
        }
        const nextList = stories.filter((s) => s.mbrStoryId !== deletedStoryId);
        setStories(nextList);
        if (nextList.length > 0) {
          selectStory(nextList[0]);
        } else {
          setTitle('');
          setContent('');
          setActiveStoryId(null);
        }
      }
      // Notify MbrStoryIndexPanel and stats widgets so story counts update immediately
      window.dispatchEvent(new CustomEvent('stats-updated'));
      window.dispatchEvent(new CustomEvent('refresh-stories', { detail: { deletedStoryId } }));
      setSuccessMsg('Story deleted successfully.');
      playUiSound('STORY_DELETE');
      setShowDeleteModal(false);
    } catch (err: any) {
      setError(`Failed to delete story: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const confirmPublish = () => {
    if (!activeStoryId) return;
    setShowPublishModal(true);
  };

  // Initialize 'NONE' (No Access) group privilege records for each group if a newly published story has none yet
  const ensureDefaultStoryGroupPrivs = async (targetStoryId: string, currentMbrId: string) => {
    if (!targetStoryId) return;
    try {
      let globals: any[] = [];
      let customs: any[] = [];
      try {
        globals = await taskApi.getGroupsGlobal();
      } catch {}
      try {
        customs = await taskApi.getGroupsCustom(currentMbrId);
      } catch {}

      if (!globals || globals.length === 0) {
        globals = [
          { grpId: 'g1', grpName: 'Family' },
          { grpId: 'g2', grpName: 'Friends' },
          { grpId: 'g3', grpName: 'Work' },
          { grpId: 'g4', grpName: 'Public' }
        ];
      }

      const allGroups = [...globals, ...(customs || [])];
      const uniqueGrpIds = Array.from(new Set(allGroups.map((g) => g.grpId).filter(Boolean)));

      if (isSandbox || targetStoryId.startsWith('temp_')) {
        const privKey = `sandbox_story_privs_${targetStoryId}`;
        const existingRaw = sessionStorage.getItem(privKey);
        let existingList: any[] = [];
        if (existingRaw) {
          try { existingList = JSON.parse(existingRaw); } catch {}
        }
        if (!Array.isArray(existingList) || existingList.length === 0) {
          const defaultPrivs = uniqueGrpIds.map((grpId) => ({
            privId: `priv_${targetStoryId}_${grpId}`,
            mbrStoryId: targetStoryId,
            grpId,
            privValueCd: 'NONE',
            originalPrivValueCd: 'NONE'
          }));
          sessionStorage.setItem(privKey, JSON.stringify(defaultPrivs));
        }
      } else {
        const existingPrivs = await taskApi.getMemberStoryGroupPrivs({ mbrStoryId: targetStoryId }).catch(() => []);
        if (!Array.isArray(existingPrivs) || existingPrivs.length === 0) {
          await Promise.all(
            uniqueGrpIds.map((grpId) =>
              taskApi.createMemberStoryGroupPriv({
                mbrStoryId: targetStoryId,
                grpId,
                privValueCd: 'NONE'
              }).catch(() => null)
            )
          );
        }
      }
    } catch (e) {
      console.warn('Could not initialize default No Access story group privileges:', e);
    }
  };

  const executePublish = async () => {
    if (!activeStoryId) return;
    if (!title.trim()) {
      setTitleValidationError(true);
      setError('Please enter a Story Title before publishing your story.');
      storyTitleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      storyTitleInputRef.current?.focus();
      return;
    }
    setTitleValidationError(false);
    setPublishing(true);
    setError(null);

    try {
      const currentMbrId = await resolveCurrentMbrId(memberId, resolvedMbrId);
      setResolvedMbrId(currentMbrId);

      const finalStoryTypeCd = (topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly') ? 'sbMbrStryFamly' : (componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom');
      const sandboxKey = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;
      const activeStory = stories.find((s) => s.mbrStoryId === activeStoryId);

      const todayDateStr = new Date().toISOString().split('T')[0];

      const rawSubordinateId = activeStory?.mbrStorySubordinateId || activeStory?.mbrCustomTopicId || subordinateId;
      const validSubordinateId = isUuid(rawSubordinateId) ? rawSubordinateId : undefined;
      const validCustomTopicId = isUuid(activeStory?.mbrCustomTopicId) ? activeStory?.mbrCustomTopicId : (isUuid(subordinateId) ? subordinateId : undefined);
      const isOtherOrCustomStory = (topicId || '').toLowerCase() === 'other' || (topicId || '').toLowerCase() === 'custom' || finalStoryTypeCd === 'sbMbrStryCustom' || activeStory?.mbrStoryTypeCd === 'sbMbrStryCustom';
      const fallbackTopicId = isOtherOrCustomStory ? 'f3bc73b4-d4db-4390-ad3b-6aa07af70e4e' : (DEFAULT_TOPIC_LOOKUP[topicId?.toLowerCase()]?.topicId || 'f3bc73b4-d4db-4390-ad3b-6aa07af70e4e');
      const fallbackChIntentId = isOtherOrCustomStory ? 'c75f4efc-8a83-4084-89a4-e3ab49798d60' : (DEFAULT_TOPIC_LOOKUP[topicId?.toLowerCase()]?.chIntentId || 'c75f4efc-8a83-4084-89a4-e3ab49798d60');

      const validTopicId = isUuid(activeStory?.topicId) ? activeStory?.topicId : (isUuid(resolvedTopicId) ? resolvedTopicId : fallbackTopicId);
      const validChIntentId = isUuid(activeIntentId) ? activeIntentId : (isUuid(activeStory?.chIntentId) ? activeStory?.chIntentId : (isUuid(resolvedChIntentId) ? resolvedChIntentId : fallbackChIntentId));

      const isTopicOtherOrCustom = (topicId || '').toLowerCase() === 'other' || (topicId || '').toLowerCase() === 'custom' || (topicTitle || '').toLowerCase() === 'other' || (topicTitle || '').toLowerCase() === 'custom';
      const effectiveStoryTopic = (activeStory?.mbrStoryTopicName && (isTopicOtherOrCustom || activeStory.mbrStoryTopicName !== 'Other'))
        ? activeStory.mbrStoryTopicName
        : undefined;

      const derivedTopicStr = effectiveStoryTopic || subordinateName || (topicTitle && topicTitle !== 'Section' ? topicTitle : undefined) || matchedTopic?.topicFullName || matchedTopic?.topicName || 'Other';
      const cleanTopicName = derivedTopicStr ? derivedTopicStr.slice(0, 40) : undefined;

      // Preserve layout metadata when publishing
      let publishContent = content.replace(/^<!--story-layout:[\s\S]*?-->\s*/, '');
      if (storyLayout === 'news_header' && headerPhotoUrl) {
        const meta = {
          layout: storyLayout,
          headerPhotoUrl,
          headerPhotoCaption,
          headerPhotoStyle
        };
        publishContent = `<!--story-layout:${JSON.stringify(meta)}-->\n\n${publishContent}`;
      }

      // Sandbox moderation validation
      const OVERT_PROFANITY_PATTERN = /\b(?:fuck|shit|bitch|cunt|asshole|nigger|kike|faggot|chink|wetback)\b/i;
      if (isSandbox && OVERT_PROFANITY_PATTERN.test(`${title} ${publishContent}`)) {
        throw new Error("Publication rejected: Content contains vulgar language or profanity prohibited by community standards.");
      }

      // Check if publishing a draft story that references an original published story
      if (activeStory && activeStory.mbrStoryOriginalId && isUuid(activeStory.mbrStoryOriginalId)) {
        const originalId = activeStory.mbrStoryOriginalId;
        const updatedOriginalStory: Partial<MbrStory> = {
          mbrStoryTitle: (title.trim() || 'Untitled Story').slice(0, 240),
          mbrStoryTitleSub: titleSub.trim() ? titleSub.trim().slice(0, 240) : null,
          mbrStoryContent: publishContent,
          mbrStoryLayoutCd: storyLayout,
          mbrStoryHeaderPhotoUrl: headerPhotoUrl || undefined,
          mbrStoryHeaderPhotoCaption: headerPhotoCaption || undefined,
          mbrStoryHeaderPhotoStyleCd: formatHeaderPhotoStyle(headerPhotoStyle || 'banner', headerPhotoHeight, headerPhotoBgColor),
          mbrStoryPublishStatusCd: 'Published',
          mbrStoryPublishedDate: todayDateStr,
          mbrStoryTypeCd: finalStoryTypeCd.slice(0, 40),
          mbrStorySubordinateId: validSubordinateId,
          mbrStoryTopicName: cleanTopicName,
          mbrMbrId: currentMbrId,
          mbrStoryVersion: activeStory.mbrStoryVersion || 1,
          mbrStoryThreadID: activeThreadId ? activeThreadId.slice(0, 88) : undefined,
          chIntentId: validChIntentId,
          topicId: validTopicId,
          mbrCustomTopicId: validCustomTopicId,
        };

        if (isSandbox) {
          const nextList = stories
            .filter((s) => s.mbrStoryId !== activeStoryId)
            .map((s) => (s.mbrStoryId === originalId ? { ...updatedOriginalStory, mbrStoryId: originalId } : s));
          if (!nextList.some((s) => s.mbrStoryId === originalId)) {
            nextList.push({ ...updatedOriginalStory, mbrStoryId: originalId });
          }
          setStories(nextList);
          sessionStorage.setItem(sandboxKey, JSON.stringify(nextList));
          const updatedTarget = nextList.find((s) => s.mbrStoryId === originalId) || { ...updatedOriginalStory, mbrStoryId: originalId };
          selectStory(updatedTarget);
          setSuccessMsg('Published draft changes to original story, and removed draft copy!');
          logStoryEditorEvent(
            'STORY_PUBLISH',
            `Member published story '${updatedOriginalStory.mbrStoryTitle}'`,
            { mbrStoryId: originalId, publishStatus: 'Published' }
          );
        } else {
          const savedResult = await taskApi.updateStory(originalId, updatedOriginalStory);
          if (activeStoryId && activeStoryId !== originalId && !activeStoryId.startsWith('temp_')) {
            try {
              await taskApi.deleteStory(activeStoryId);
            } catch (delErr) {
              console.warn("Could not delete draft story after publishing:", delErr);
            }
          }
          const nextList = stories
            .filter((s) => s.mbrStoryId !== activeStoryId)
            .map((s) => (s.mbrStoryId === originalId ? savedResult : s));
          if (!nextList.some((s) => s.mbrStoryId === originalId)) {
            nextList.push(savedResult);
          }
          setStories(nextList);
          selectStory(savedResult);
          setSuccessMsg('Published draft changes to original story, and removed draft copy!');
          window.dispatchEvent(new CustomEvent('stats-updated'));
        }
      } else {
        const updatedStory: Partial<MbrStory> = {
          mbrStoryId: (!activeStoryId.startsWith('temp_')) ? activeStoryId : undefined,
          mbrStoryTitle: (title.trim() || 'Untitled Story').slice(0, 240),
          mbrStoryTitleSub: titleSub.trim() ? titleSub.trim().slice(0, 240) : null,
          mbrStoryContent: publishContent,
          mbrStoryLayoutCd: storyLayout,
          mbrStoryHeaderPhotoUrl: headerPhotoUrl || undefined,
          mbrStoryHeaderPhotoCaption: headerPhotoCaption || undefined,
          mbrStoryHeaderPhotoStyleCd: formatHeaderPhotoStyle(headerPhotoStyle || 'banner', headerPhotoHeight, headerPhotoBgColor),
          mbrStoryPublishStatusCd: 'Published',
          mbrStoryPublishedDate: todayDateStr,
          mbrStoryTypeCd: finalStoryTypeCd.slice(0, 40),
          mbrStorySubordinateId: validSubordinateId,
          mbrStoryTopicName: cleanTopicName,
          mbrMbrId: currentMbrId,
          mbrStoryVersion: activeStory ? (activeStory.mbrStoryVersion || 1) : 1,
          mbrStoryThreadID: activeThreadId ? activeThreadId.slice(0, 88) : undefined,
          chIntentId: validChIntentId,
          topicId: validTopicId,
          mbrCustomTopicId: validCustomTopicId,
        };

        if (isSandbox) {
          const sandboxStory = {
            ...updatedStory,
            mbrStoryId: activeStoryId
          };
          const nextList = stories.map((s) =>
            s.mbrStoryId === activeStoryId ? sandboxStory : s
          );
          setStories(nextList);
          sessionStorage.setItem(sandboxKey, JSON.stringify(nextList));
          await ensureDefaultStoryGroupPrivs(activeStoryId, currentMbrId);
          setStatus('Published');
          setSuccessMsg('Story published successfully in Sandbox!');
      playUiSound('STORY_PUBLISH');
        } else {
          let savedResult: MbrStory;
          if (!activeStoryId.startsWith('temp_')) {
            savedResult = await taskApi.updateStory(activeStoryId, updatedStory);
          } else {
            savedResult = await taskApi.createStory(updatedStory);
          }
          await ensureDefaultStoryGroupPrivs(savedResult.mbrStoryId, currentMbrId);
          const nextList = stories.map((s) =>
            s.mbrStoryId === activeStoryId ? savedResult : s
          );
          setStories(nextList);
          setActiveStoryId(savedResult.mbrStoryId);
          setStatus('Published');
          setSuccessMsg('Story published successfully to database!');
      playUiSound('STORY_PUBLISH');
          window.dispatchEvent(new CustomEvent('stats-updated'));
        }
      }
      setShowPublishModal(false);
      setShowPostSavePublishModal(false);
      setShowStoryPrivacyModal(true);
    } catch (err: any) {
      const rawMsg = err.message || '';
      if (rawMsg.includes('Publication rejected') || rawMsg.includes('community standards') || rawMsg.includes('violates')) {
        const cleanMsg = rawMsg.replace(/^HTTP error! status: \d+[,:]?\s*/, '');
        setError(`⚠️ Community Guidelines Notice: ${cleanMsg}`);
      } else {
        setError(`Failed to publish story: ${err.message}`);
      }
    } finally {
      setPublishing(false);
    }
  };

  const confirmUnpublish = () => {
    if (!activeStoryId) return;
    setError(null);
    setSuccessMsg(null);
    setShowUnpublishModal(true);
  };

  const executeUnpublish = async () => {
    if (!activeStoryId) {
      setShowUnpublishModal(false);
      return;
    }
    setUnpublishing(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const activeStory = stories.find((s) => s.mbrStoryId === activeStoryId);
      if (isSandbox) {
        const finalStoryTypeCd =
          (topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly')
            ? 'sbMbrStryFamly'
            : (componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom');
        const sandboxKey = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;
        const updatedList = stories.map((s) =>
          s.mbrStoryId === activeStoryId
            ? { ...s, mbrStoryPublishStatusCd: 'Draft' }
            : s
        );
        setStories(updatedList);
        sessionStorage.setItem(sandboxKey, JSON.stringify(updatedList));
        logStoryEditorEvent(
          'STORY_UNPUBLISH',
          `Member unpublished story '${title || activeStoryId}' and converted it back to Draft`,
          { publishStatus: 'Draft' }
        );
      } else if (!activeStoryId.startsWith('temp_')) {
        // Backend PUT /mbr-stories/{id} automatically logs STORY_UNPUBLISH when transitioning Published -> Draft
        const updatedResult = await taskApi.updateStory(activeStoryId, {
          mbrStoryPublishStatusCd: 'Draft'
        });
        setStories((prev) =>
          prev.map((s) =>
            s.mbrStoryId === activeStoryId
              ? { ...s, ...updatedResult, mbrStoryPublishStatusCd: 'Draft' }
              : s
          )
        );
        window.dispatchEvent(new CustomEvent('stats-updated'));
      } else if (activeStory) {
        setStories((prev) =>
          prev.map((s) =>
            s.mbrStoryId === activeStoryId ? { ...s, mbrStoryPublishStatusCd: 'Draft' } : s
          )
        );
      }

      setStatus('Draft');
      setShowUnpublishModal(false);
      setSuccessMsg('Story unpublished and converted back to Draft mode.');
    } catch (err: any) {
      setError(`Failed to unpublish story: ${err?.message || 'Unknown error'}`);
      setShowUnpublishModal(false);
    } finally {
      setUnpublishing(false);
    }
  };

  const isMatchingStoryAudioMedia = (m: MbrMedia, targetStoryId: string) =>
    Boolean(
      targetStoryId &&
      m.mbrMediaSubordinateId === targetStoryId &&
      (
        isAudioMedia(m) ||
        (m.mbrMediaMimeType && m.mbrMediaMimeType.toLowerCase().startsWith('audio/')) ||
        (m.mbrMediaOriginalFilename && (m.mbrMediaOriginalFilename.toLowerCase().endsWith('.mp3') || m.mbrMediaOriginalFilename.toLowerCase().endsWith('.wav'))) ||
        (m.mbrMediaDescription && m.mbrMediaDescription.toLowerCase().includes('narration'))
      )
    );

  const findStoryAiVoiceMediaList = async (targetStoryId: string, overrideMbrId?: string): Promise<MbrMedia[]> => {
    if (!targetStoryId || targetStoryId.startsWith('temp_')) return [];
    if (isSandbox) {
      const saved = sessionStorage.getItem('sandbox_media');
      if (!saved) return [];
      try {
        const parsed: MbrMedia[] = JSON.parse(saved);
        return Array.isArray(parsed) ? parsed.filter((m) => isMatchingStoryAudioMedia(m, targetStoryId)) : [];
      } catch {
        return [];
      }
    }
    const mbrIdToUse = overrideMbrId || (await resolveCurrentMbrId(memberId, resolvedMbrId));
    if (!mbrIdToUse) return [];
    const mediaList = await taskApi.getMemberMedia(mbrIdToUse).catch(() => []);
    return Array.isArray(mediaList) ? mediaList.filter((m) => isMatchingStoryAudioMedia(m, targetStoryId)) : [];
  };

  const deleteStoryAiVoiceNarration = async (targetStoryId: string, overrideMbrId?: string): Promise<boolean> => {
    if (!targetStoryId || targetStoryId.startsWith('temp_')) return false;
    const matchingAudio = await findStoryAiVoiceMediaList(targetStoryId, overrideMbrId);
    const hadFlag = Boolean(activeStory?.mbrStoryAiVoiceFlag);
    if (matchingAudio.length === 0 && !hadFlag) {
      return false;
    }

    if (isSandbox) {
      const saved = sessionStorage.getItem('sandbox_media');
      if (saved) {
        try {
          const parsed: MbrMedia[] = JSON.parse(saved);
          const filtered = parsed.filter((m) => !isMatchingStoryAudioMedia(m, targetStoryId));
          sessionStorage.setItem('sandbox_media', JSON.stringify(filtered));
        } catch {}
      }
    } else {
      const gcsPrefix = 'https://storage.googleapis.com/sb-media-01/';
      const readPrefix = '/media/read/';
      await Promise.all(
        matchingAudio.map(async (audioMedia) => {
          const rawPath = audioMedia.mbrMediaPath || '';
          let objectName = '';
          if (rawPath.startsWith(gcsPrefix)) {
            objectName = rawPath.substring(gcsPrefix.length);
          } else if (rawPath.includes(readPrefix)) {
            objectName = rawPath.substring(rawPath.indexOf(readPrefix) + readPrefix.length);
          }
          if (objectName) {
            await mediaApi.deleteMedia(objectName).catch(() => {});
          }
          if (audioMedia.mbrMediaId) {
            await taskApi.deleteMemberMedia(audioMedia.mbrMediaId).catch((err) => {
              console.warn('Could not delete invalidated AI voice media record:', err);
            });
          }
        })
      );
    }

    logStoryEditorEvent(
      'AUDIO_DELETE',
      `Deleted invalidated AI voice narration for story '${title || targetStoryId}' after story edits were saved`,
      { mbrStoryId: targetStoryId }
    );

    setGeneratedStoryAudio(null);
    setStoryAudioRefreshKey((k) => k + 1);
    window.dispatchEvent(new CustomEvent('stop-storybook-tts'));
    window.dispatchEvent(
      new CustomEvent('media-updated', {
        detail: { storyId: targetStoryId, mbrId: overrideMbrId || resolvedMbrId },
      })
    );
    window.dispatchEvent(
      new CustomEvent('update-story-editor-content', {
        detail: { storyId: targetStoryId },
      })
    );
    return true;
  };

  const handleEditClick = async () => {
    setError(null);
    setSuccessMsg(null);
    originalTitleBeforeEditRef.current = title;

    if (activeStoryId && !activeStoryId.startsWith('temp_')) {
      setCheckingEditAiVoice(true);
      try {
        const existingAudio = await findStoryAiVoiceMediaList(activeStoryId);
        const hasExistingVoice =
          existingAudio.length > 0 ||
          Boolean(generatedStoryAudio?.mbrMediaPath || generatedStoryAudio?.mbrMediaUrl) ||
          Boolean(activeStory?.mbrStoryAiVoiceFlag);
        if (hasExistingVoice) {
          setShowEditAiVoiceWarningModal(true);
          return;
        }
      } catch (err) {
        console.warn('Could not check existing AI voice narration before edit:', err);
      } finally {
        setCheckingEditAiVoice(false);
      }
    }

    if ((status || '').toLowerCase() === 'published') {
      setShowUnpublishEditModal(true);
      return;
    }
    logStoryEditorEvent(
      'STORY_EDIT_OPEN',
      `Member opened story editor for '${title || activeStoryId || topicTitle}'`
    );
    setIsEditing(true);
  };

  const handleConfirmEditWithAiVoiceWarning = () => {
    setShowEditAiVoiceWarningModal(false);
    if ((status || '').toLowerCase() === 'published') {
      setShowUnpublishEditModal(true);
      return;
    }
    logStoryEditorEvent(
      'STORY_EDIT_OPEN',
      `Member opened story editor for '${title || activeStoryId || topicTitle}' (acknowledged AI voice invalidation warning)`
    );
    setIsEditing(true);
  };

  const executeUnpublishAndEdit = async () => {
    if (!activeStoryId) {
      setShowUnpublishEditModal(false);
      return;
    }
    setUnpublishing(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const activeStory = stories.find((s) => s.mbrStoryId === activeStoryId);
      if (isSandbox) {
        const finalStoryTypeCd =
          (topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly')
            ? 'sbMbrStryFamly'
            : (componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom');
        const sandboxKey = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;
        const updatedList = stories.map((s) =>
          s.mbrStoryId === activeStoryId
            ? { ...s, mbrStoryPublishStatusCd: 'Draft' }
            : s
        );
        setStories(updatedList);
        sessionStorage.setItem(sandboxKey, JSON.stringify(updatedList));
        logStoryEditorEvent(
          'STORY_UNPUBLISH',
          `Member unpublished story '${title || activeStoryId}' and converted it to Draft`,
          { publishStatus: 'Draft' }
        );
      } else if (!activeStoryId.startsWith('temp_')) {
        const updatedResult = await taskApi.updateStory(activeStoryId, {
          mbrStoryPublishStatusCd: 'Draft'
        });
        setStories((prev) =>
          prev.map((s) =>
            s.mbrStoryId === activeStoryId
              ? { ...s, ...updatedResult, mbrStoryPublishStatusCd: 'Draft' }
              : s
          )
        );
        window.dispatchEvent(new CustomEvent('stats-updated'));
      } else if (activeStory) {
        setStories((prev) =>
          prev.map((s) =>
            s.mbrStoryId === activeStoryId ? { ...s, mbrStoryPublishStatusCd: 'Draft' } : s
          )
        );
      }

      setStatus('Draft');
      setShowUnpublishEditModal(false);
      logStoryEditorEvent(
        'STORY_EDIT_OPEN',
        `Member opened story editor for '${title || activeStoryId || topicTitle}' after unpublishing to Draft`
      );
      setIsEditing(true);
    } catch (err: any) {
      setError(`Failed to unpublish story: ${err?.message || 'Unknown error'}`);
      setShowUnpublishEditModal(false);
    } finally {
      setUnpublishing(false);
    }
  };

  const [pinningStoryId, setPinningStoryId] = useState<string | null>(null);

  const handleTogglePinStory = async (story: Partial<MbrStory>, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (readOnly || !story.mbrStoryId || pinningStoryId) return;

    const targetId = story.mbrStoryId;
    const nextPinned = !Boolean(story.mbrStoryPinnedInd);

    // Optimistic update
    setStories((prev) =>
      prev.map((item) =>
        item.mbrStoryId === targetId ? { ...item, mbrStoryPinnedInd: nextPinned } : item
      )
    );

    if (isSandbox || targetId.startsWith('temp_')) {
      try {
        const finalStoryTypeCd =
          topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly'
            ? 'sbMbrStryFamly'
            : componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom';
        const sandboxKey = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;
        const updatedList = stories.map((item) =>
          item.mbrStoryId === targetId ? { ...item, mbrStoryPinnedInd: nextPinned } : item
        );
        sessionStorage.setItem(sandboxKey, JSON.stringify(updatedList));
      } catch {}
      return;
    }

    setPinningStoryId(targetId);
    try {
      await taskApi.updateStory(targetId, { mbrStoryPinnedInd: nextPinned });
    } catch (err) {
      console.error('Failed to toggle story pin:', err);
      // Revert optimistic update on failure
      setStories((prev) =>
        prev.map((item) =>
          item.mbrStoryId === targetId ? { ...item, mbrStoryPinnedInd: !nextPinned } : item
        )
      );
      setError('Could not update pin status. Please try again.');
    } finally {
      setPinningStoryId(null);
    }
  };

  const handleOpenPhotoCrop = () => {
    if (!displayPhotoUrl) return;
    let sourceForCrop = displayPhotoUrl;
    try {
      const rememberedOrigin = sessionStorage.getItem(`sb_crop_origin_${displayPhotoUrl}`);
      if (rememberedOrigin) sourceForCrop = rememberedOrigin;
    } catch {}
    setCropSourceUrl(resolveMediaUrl(sourceForCrop));
    setShowPhotoCropModal(true);
  };

  const handleCroppedStoryPhotoComplete = async (croppedBlob: Blob, croppedDataUrl: string, bgColor: string) => {
    setSavingCroppedPhoto(true);
    setError(null);
    try {
      let finalStorageUrl = croppedDataUrl;
      const fileName = `story_cropped_${Date.now()}.jpg`;
      const croppedFile = new File([croppedBlob], fileName, { type: 'image/jpeg' });
      const resolvedBg = bgColor || DEFAULT_HEADER_PHOTO_BG;
      const formattedStyle = formatHeaderPhotoStyle(headerPhotoStyle || 'banner', headerPhotoHeight, resolvedBg);

      if (!isSandbox && resolvedMbrId) {
        const targetSubordinateId = activeStoryId && isUuid(activeStoryId) ? activeStoryId : undefined;
        const destinationPath = targetSubordinateId
          ? `member/${resolvedMbrId}/${resolvedCategoryCd.toLowerCase()}/${targetSubordinateId}/${fileName}`
          : `member/${resolvedMbrId}/${resolvedCategoryCd.toLowerCase()}/${fileName}`;

        const uploadRes = await mediaApi.uploadMedia(croppedFile, destinationPath);
        const objectPath = uploadRes.data?.name || destinationPath;
        finalStorageUrl = `https://storage.googleapis.com/sb-media-01/${objectPath}`;

        const newMediaRecord = await taskApi.createMemberMedia({
          mbrId: resolvedMbrId,
          mbrMediaSubordinateId: targetSubordinateId,
          mbrMediaPath: finalStorageUrl,
          mbrMediaOriginalFilename: fileName,
          mbrMediaMimeType: 'image/jpeg',
          mbrMediaCategoryCd: resolvedCategoryCd,
          mbrMediaDescription: title || `${topicTitle} Story Photo (Cropped)`,
        });
        setAvailableStoryPhotos((prev) => [newMediaRecord, ...prev]);
        if (targetSubordinateId) {
          setStoryPhotosCountMap((prev) => ({
            ...prev,
            [targetSubordinateId]: (prev[targetSubordinateId] || 0) + 1,
          }));
        }
      }

      setHeaderPhotoUrl(finalStorageUrl);
      setHeaderPhotoBgColor(resolvedBg);
      setStoryLayout('news_header');
      setHasUnsavedStoryEdits(true);

      if (displayPhotoUrl && finalStorageUrl !== displayPhotoUrl) {
        try {
          const originalOrigin = sessionStorage.getItem(`sb_crop_origin_${displayPhotoUrl}`) || displayPhotoUrl;
          sessionStorage.setItem(`sb_crop_origin_${finalStorageUrl}`, originalOrigin);
        } catch {}
      }

      if (activeStoryId) {
        try {
          sessionStorage.setItem(`story_header_photo_${activeStoryId}`, finalStorageUrl);
          sessionStorage.setItem(`story_header_style_${activeStoryId}`, formattedStyle);
        } catch {}
        setStories((prev) =>
          prev.map((s) =>
            s.mbrStoryId === activeStoryId
              ? {
                  ...s,
                  mbrStoryHeaderPhotoUrl: finalStorageUrl,
                  mbrStoryHeaderPhotoStyleCd: formattedStyle,
                  mbrStoryLayoutCd: 'news_header',
                }
              : s
          )
        );
        if (!isSandbox && !activeStoryId.startsWith('temp_')) {
          await taskApi.updateStory(activeStoryId, {
            mbrStoryHeaderPhotoUrl: finalStorageUrl,
            mbrStoryHeaderPhotoStyleCd: formattedStyle,
            mbrStoryLayoutCd: 'news_header',
          });
        }
      }

      setShowPhotoCropModal(false);
      setSuccessMsg('Story photo cropped and updated.');
    } catch (err: any) {
      console.error('Failed to save cropped story photo:', err);
      setError(err?.message || 'Failed to save cropped story photo.');
    } finally {
      setSavingCroppedPhoto(false);
    }
  };

  const handleStartPhotoResize = (e: React.PointerEvent<HTMLDivElement>, persistOnEnd: boolean) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    const startY = e.clientY;
    const imgEl = e.currentTarget.parentElement?.querySelector('img');
    const renderedImgHeight = imgEl ? Math.round(imgEl.getBoundingClientRect().height) : 0;
    const cfg = HEADER_PHOTO_DEFAULTS[headerPhotoStyle];
    const startHeight =
      renderedImgHeight >= cfg.min && renderedImgHeight <= cfg.max
        ? renderedImgHeight
        : headerPhotoHeight;
    let latestHeight = startHeight;
    setIsResizingPhoto(true);

    const onPointerMove = (moveEvent: PointerEvent) => {
      const deltaY = moveEvent.clientY - startY;
      latestHeight = Math.round(Math.min(cfg.max, Math.max(cfg.min, startHeight + deltaY)));
      setHeaderPhotoHeight(latestHeight);
    };

    const onPointerUp = () => {
      setIsResizingPhoto(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      if (latestHeight !== startHeight) {
        if (!persistOnEnd) {
          setHasUnsavedStoryEdits(true);
        } else if (activeStoryId) {
          const formattedStyle = formatHeaderPhotoStyle(headerPhotoStyle, latestHeight, headerPhotoBgColor);
          try {
            sessionStorage.setItem(`story_header_style_${activeStoryId}`, formattedStyle);
          } catch {}
          setStories((prev) =>
            prev.map((s) =>
              s.mbrStoryId === activeStoryId ? { ...s, mbrStoryHeaderPhotoStyleCd: formattedStyle } : s
            )
          );
          if (!isSandbox && !activeStoryId.startsWith('temp_')) {
            taskApi.updateStory(activeStoryId, {
              mbrStoryHeaderPhotoStyleCd: formattedStyle,
            }).catch((err) => console.warn('Could not persist resized photo height:', err));
          }
        }
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const handleCancel = () => {
    setShowUnsavedSavePrompt(false);
    setHasUnsavedStoryEdits(false);
    setIsEditing(false);
    setError(null);
    setSuccessMsg(null);

    // If the active story was a new uncommitted temporary story, remove it
    if (activeStoryId && activeStoryId.startsWith('temp_')) {
      const remainingStories = stories.filter((s) => s.mbrStoryId !== activeStoryId);
      setStories(remainingStories);
      if (remainingStories.length > 0) {
        selectStory(remainingStories[0]);
      } else {
        setActiveStoryId(null);
        setTitle('');
        setContent('');
        setStatus('Draft');
      }
    } else {
      // Revert the form inputs back to the saved active story's values
      const activeStory = stories.find((s) => s.mbrStoryId === activeStoryId);
      if (activeStory) {
        selectStory(activeStory);
      }
    }
  };

  const handleToggleStoryLayout = async (newLayout: StoryLayoutType) => {
    setStoryLayout(newLayout);
    let activePhoto = headerPhotoUrl;
    if (newLayout === 'news_header' && !activePhoto) {
      activePhoto = storyGalleryPhotos[0]?.mbrMediaUrl || storyGalleryPhotos[0]?.mbrMediaPath || '';
      setHeaderPhotoUrl(activePhoto);
    }

    if (activeStoryId) {
      sessionStorage.setItem(`story_layout_${activeStoryId}`, newLayout);
      if (activePhoto) {
        sessionStorage.setItem(`story_header_photo_${activeStoryId}`, activePhoto);
        sessionStorage.setItem(`story_header_caption_${activeStoryId}`, headerPhotoCaption);
        sessionStorage.setItem(`story_header_style_${activeStoryId}`, formatHeaderPhotoStyle(headerPhotoStyle, headerPhotoHeight, headerPhotoBgColor));
      }
      const activeStory = stories.find((s) => s.mbrStoryId === activeStoryId);
      const formattedPhotoStyle = formatHeaderPhotoStyle(headerPhotoStyle || 'banner', headerPhotoHeight, headerPhotoBgColor);
      if (activeStory) {
        let updatedContent = content.replace(/^<!--story-layout:[\s\S]*?-->\s*/, '');
        if (newLayout === 'news_header' && activePhoto) {
          const meta = {
            layout: newLayout,
            headerPhotoUrl: activePhoto,
            headerPhotoCaption,
            headerPhotoStyle: formattedPhotoStyle
          };
          updatedContent = `<!--story-layout:${JSON.stringify(meta)}-->\n\n${updatedContent}`;
        }
        const updated = {
          ...activeStory,
          mbrStoryContent: updatedContent,
          mbrStoryLayoutCd: newLayout,
          mbrStoryHeaderPhotoUrl: activePhoto || '',
          mbrStoryHeaderPhotoCaption: headerPhotoCaption || '',
          mbrStoryHeaderPhotoStyleCd: formattedPhotoStyle
        };
        setStories((prev) => prev.map((s) => (s.mbrStoryId === activeStoryId ? updated : s)));

        if (!isSandbox && !activeStoryId.startsWith('temp_')) {
          taskApi.updateStory(activeStoryId, {
            mbrStoryContent: updatedContent,
            mbrStoryLayoutCd: newLayout,
            mbrStoryHeaderPhotoUrl: activePhoto || '',
            mbrStoryHeaderPhotoCaption: headerPhotoCaption || '',
            mbrStoryHeaderPhotoStyleCd: formattedPhotoStyle
          }).catch((e) => {
            console.warn('Could not save layout change to DB:', e);
          });
        } else if (isSandbox) {
          const finalStoryTypeCd = (topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly') ? 'sbMbrStryFamly' : (componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom');
          const sandboxKey = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;
          const currentList = stories.map((s) => (s.mbrStoryId === activeStoryId ? updated : s));
          sessionStorage.setItem(sandboxKey, JSON.stringify(currentList));
          logStoryEditorEvent(
            'STORY_LAYOUT_TOGGLE',
            `Member switched story '${title || activeStoryId}' layout to ${newLayout}`,
            { layout: newLayout }
          );
        }
      }
    }
  };

  const handleHeaderPhotoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      setError('File size exceeds 20MB limit.');
      e.target.value = '';
      return;
    }

    const validMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    const validExtensions = /\.(jpg|jpeg|png|gif|webp|svg)$/i;
    if (!validMimeTypes.includes(file.type) && !validExtensions.test(file.name)) {
      setError('Invalid file format. Please upload an image file.');
      e.target.value = '';
      return;
    }

    setUploadingHeaderPhoto(true);
    setError(null);

    try {
      // 1. Ensure we have an active story ID. If activeStoryId is temporary in live DB mode, persist draft first
      let currentStoryId = activeStoryId;
      if (!isSandbox && currentStoryId && currentStoryId.startsWith('temp_')) {
        try {
          const draftPayload: Partial<MbrStory> = {
            mbrMbrId: resolvedMbrId,
            mbrStoryTitle: (title.trim() || 'Untitled Story').slice(0, 240),
            mbrStoryTitleSub: titleSub.trim() ? titleSub.trim().slice(0, 240) : null,
            mbrStoryContent: content || '',
            mbrStoryPublishStatusCd: 'Draft',
            mbrStoryTypeCd: componentName || componentNameMap[topicId?.toLowerCase()] || 'sbMbrStryCustom',
            mbrStoryLayoutCd: 'news_header',
            topicId: resolvedTopicId || undefined,
            chIntentId: resolvedChIntentId || undefined,
          };
          const createdStory = await taskApi.createStory(draftPayload);
          currentStoryId = createdStory.mbrStoryId;
          setActiveStoryId(currentStoryId);
          setStories((prev) => prev.map((s) => s.mbrStoryId === activeStoryId ? createdStory : s));
        } catch (storyErr) {
          console.warn('Could not auto-create draft story before photo upload:', storyErr);
        }
      }

      // 2. Upload file to media service in same folder structure as MbrPhotoGalleryPanel
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const targetSubordinateId = (currentStoryId && isUuid(currentStoryId)) ? currentStoryId : (currentStoryId || undefined);
      const destinationPath = targetSubordinateId
        ? `member/${resolvedMbrId}/${resolvedCategoryCd.toLowerCase()}/${targetSubordinateId}/${cleanFileName}`
        : `member/${resolvedMbrId}/${resolvedCategoryCd.toLowerCase()}/${cleanFileName}`;

      const uploadRes = await mediaApi.uploadMedia(file, destinationPath);
      const mediaBase = MEDIA_API_BASE_URL;
      const rawUrl = uploadRes.data?.name
        ? `${mediaBase}/media/read/${uploadRes.data.name}`
        : `${mediaBase}/media/read/${destinationPath}`;
      const storageUrl = resolveMediaUrl(rawUrl);

      // 3. Store photo record associated with the story in the same way the photo gallery works
      if (!isSandbox) {
        const newMediaRecord = await taskApi.createMemberMedia({
          mbrId: resolvedMbrId,
          mbrMediaSubordinateId: (targetSubordinateId && isUuid(targetSubordinateId)) ? targetSubordinateId : undefined,
          mbrMediaPath: storageUrl,
          mbrMediaOriginalFilename: file.name,
          mbrMediaMimeType: file.type,
          mbrMediaCategoryCd: resolvedCategoryCd,
          mbrMediaDescription: title || `${topicTitle} Story Photo`
        });
        setAvailableStoryPhotos((prev) => [newMediaRecord, ...prev]);
        if (targetSubordinateId) {
          setStoryPhotosCountMap((prev) => ({
            ...prev,
            [targetSubordinateId]: (prev[targetSubordinateId] || 0) + 1
          }));
        }
      } else {
        const mockItem: MbrMedia = {
          mbrMediaId: `${resolvedCategoryCd.toLowerCase()}-mock-${Date.now()}`,
          mbrId: resolvedMbrId,
          mbrMediaSubordinateId: targetSubordinateId,
          mbrMediaPath: storageUrl,
          mbrMediaOriginalFilename: file.name,
          mbrMediaMimeType: file.type,
          mbrMediaCategoryCd: resolvedCategoryCd,
          mbrMediaDescription: title || `${topicTitle} Story Photo`,
          mbrMediaCreatedAt: new Date().toISOString()
        };
        const existingStr = sessionStorage.getItem('sandbox_media');
        let existingList: MbrMedia[] = [];
        if (existingStr) {
          try {
            existingList = JSON.parse(existingStr);
          } catch {}
        }
        sessionStorage.setItem('sandbox_media', JSON.stringify([mockItem, ...existingList]));
        setAvailableStoryPhotos((prev) => [mockItem, ...prev]);
        if (targetSubordinateId) {
          setStoryPhotosCountMap((prev) => ({
            ...prev,
            [targetSubordinateId]: (prev[targetSubordinateId] || 0) + 1
          }));
        }
      }

      // 4. Set as active hero photo for story
      setHeaderPhotoUrl(storageUrl);
      setStoryLayout('news_header');
      if (!headerPhotoCaption) {
        setHeaderPhotoCaption(title || '');
      }
      setShowPhotoSelectorModal(false);
      setSuccessMsg('Photo uploaded and associated with story successfully!');
    } catch (err: any) {
      console.error('Error uploading story header photo:', err);
      // Local preview fallback in case of offline/network issue
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          setHeaderPhotoUrl(result);
          setStoryLayout('news_header');
          setShowPhotoSelectorModal(false);
          setSuccessMsg('Selected local photo for story header.');
        }
      };
      reader.readAsDataURL(file);
    } finally {
      setUploadingHeaderPhoto(false);
      e.target.value = '';
    }
  };

  const handlePrivacyClick = () => {
    if (!activeStoryId) {
      setError('Please select or create a story first before configuring group privacy.');
      return;
    }
    logStoryEditorEvent(
      'STORY_PRIVACY_OPEN',
      `Member opened Privacy Settings for story '${title || activeStoryId}'`
    );
    setShowStoryPrivacyModal(true);
  };

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const activePhotoCount = (activeStoryId && storyPhotosCountMap[activeStoryId]) || 0;

  return (
    <div id="story-editor-panel" className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl py-4 sm:py-5 px-2.5 sm:px-4 shadow-[0_8px_20px_rgba(0,0,0,0.015)] flex flex-col gap-4 sm:gap-5 relative overflow-hidden group">
      {/* Top Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />

      {/* --- HEADER BAR --- */}
      <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-[#EFECE7]">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50/60 border border-blue-100 text-blue-700 rounded-xl">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif text-base sm:text-lg font-bold text-slate-800 leading-tight">
              {readOnly ? 'Member Stories' : 'Story Editor'}
            </h3>
            <p className="text-xs font-sans font-bold text-amber-500 tracking-wide mt-0.5">
              {subordinateName ? `${topicTitle} (${subordinateName})` : topicTitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!readOnly && !isEditing && (
            <button
              onClick={handleAddNewStoryClick}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all duration-150 cursor-pointer shadow-sm active:scale-95 border font-sans ${
                hasExhaustedCredits
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 border-slate-300 dark:border-slate-600 opacity-70'
                  : 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600'
              }`}
              title={hasExhaustedCredits ? 'Credits exhausted. Purchase additional credits via My Account.' : 'Create a new story'}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Story</span>
            </button>
          )}
        </div>
      </div>

      {/* --- NOTIFICATIONS --- */}
      <AnimatePresence mode="wait">
        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-start gap-2.5 py-2.5 px-3 bg-rose-50 border border-rose-100 text-rose-800 rounded-2xl"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="text-xs font-medium flex-grow">{error}</div>
            <button onClick={() => setError(null)} className="cursor-pointer">
              <X className="w-4 h-4 opacity-50 hover:opacity-100" />
            </button>
          </motion.div>
        )}

        {successMsg && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-start gap-2.5 py-2.5 px-3 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-2xl"
          >
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="text-xs font-medium flex-grow">{successMsg}</div>
            <button onClick={() => setSuccessMsg(null)} className="cursor-pointer">
              <X className="w-4 h-4 opacity-50 hover:opacity-100" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- STORIES TABLE --- */}
      {!isEditing && stories.length > 0 && (
        <div className="bg-white border border-[#EFECE7] rounded-2xl overflow-hidden shadow-xs">
          <div className="max-h-[225px] overflow-y-auto scrollbar-thin rounded-2xl">
            {/* Mobile Two-Line Full-Width Story List (< sm) */}
            <div className="block sm:hidden">
              <div className="sticky top-0 z-10 flex items-center justify-between gap-2 px-3 py-2.5 bg-[#FAF8F5] border-b border-[#EFECE7] text-[10px] font-serif font-bold text-slate-500 uppercase tracking-wider">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSort('topic')}
                    className="group/btn inline-flex items-center gap-1 cursor-pointer select-none text-left font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px]"
                  >
                    <span>Topic</span>
                    {sortColumn === 'topic' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 text-blue-600 shrink-0" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60 shrink-0" />
                    )}
                  </button>
                  <span className="text-slate-300 font-normal">/</span>
                  <button
                    type="button"
                    onClick={() => handleSort('story')}
                    className="group/btn inline-flex items-center gap-1 cursor-pointer select-none text-left font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px]"
                  >
                    <span>Story</span>
                    {sortColumn === 'story' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 text-blue-600 shrink-0" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60 shrink-0" />
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSort('views')}
                    className="group/btn inline-flex items-center gap-0.5 cursor-pointer select-none font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px]"
                  >
                    <span>Views</span>
                    {sortColumn === 'views' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 text-blue-600 shrink-0" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60 shrink-0" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSort('date')}
                    className="group/btn inline-flex items-center gap-0.5 cursor-pointer select-none font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px]"
                  >
                    <span>Date</span>
                    {sortColumn === 'date' ? (
                      sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 text-blue-600 shrink-0" />
                    ) : (
                      <ArrowUpDown className="w-3 h-3 text-slate-400 opacity-60 shrink-0" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSort('published')}
                    title="Sort by Published Status"
                    className="inline-flex items-center justify-center cursor-pointer select-none text-slate-400 hover:text-slate-700 transition-colors"
                  >
                    <Globe className="w-3 h-3" />
                    {sortColumn === 'published' && (
                      sortDirection === 'asc' ? <ArrowUp className="w-2.5 h-2.5 text-blue-600 ml-0.5 shrink-0" /> : <ArrowDown className="w-2.5 h-2.5 text-blue-600 ml-0.5 shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#EFECE7]">
                {sortedStories.map((s) => {
                  const isActive = activeStoryId === s.mbrStoryId;
                  const formattedDate = formatPublishedDate(s.mbrStoryPublishedDate || s.mbrStoryUpdatedAt || s.mbrStoryCreatedAt);
                  const viewCount = (s.mbrStoryId && storyStatsMap[s.mbrStoryId] !== undefined) ? storyStatsMap[s.mbrStoryId] : 0;
                  const displayTopicName = s.mbrStoryTopicName || topicTitle || '—';
                  const isPublished = (s.mbrStoryPublishStatusCd || '').trim().toLowerCase() === 'published';
                  const isPinned = Boolean(s.mbrStoryPinnedInd);

                  return (
                    <div
                      key={`mobile_${s.mbrStoryId}`}
                      onClick={() => selectStory(s, true)}
                      className={`px-2.5 py-2.5 cursor-pointer transition-colors duration-150 ${
                        isActive
                          ? 'bg-blue-50/70 font-bold text-slate-900'
                          : isPinned
                            ? 'bg-amber-50/40 hover:bg-amber-50/70 text-slate-800'
                            : 'hover:bg-slate-50/80 text-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <div className={`w-1 h-4 rounded-full shrink-0 mt-0.5 ${isActive ? 'bg-blue-600' : isPinned ? 'bg-amber-500' : 'bg-transparent'}`} />
                        <div className="min-w-0 flex-1 space-y-1">
                          {/* Line 1: Topic + Views + Date + Pin/Published Status */}
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <span
                              className="font-serif text-[11px] font-semibold text-blue-700/85 truncate min-w-0"
                              title={displayTopicName}
                            >
                              {displayTopicName}
                            </span>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-[10.5px] text-slate-600">
                                {viewCount.toLocaleString()}
                              </span>
                              <span className="font-mono text-[10.5px] text-slate-500 whitespace-nowrap">
                                {formattedDate}
                              </span>
                              <div className="flex items-center gap-1">
                                {!readOnly && (
                                  <button
                                    type="button"
                                    disabled={pinningStoryId === s.mbrStoryId}
                                    onClick={(e) => void handleTogglePinStory(s, e)}
                                    title={isPinned ? 'Unpin story' : 'Pin story to top'}
                                    aria-label={isPinned ? 'Unpin story' : 'Pin story to top'}
                                    className={`p-0.5 rounded-md transition-colors cursor-pointer disabled:opacity-50 ${
                                      isPinned
                                        ? 'text-amber-600 bg-amber-100/80 hover:bg-amber-200/80'
                                        : 'text-slate-300 hover:text-amber-600 hover:bg-amber-50'
                                    }`}
                                  >
                                    <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-500/30' : ''}`} />
                                  </button>
                                )}
                                {isPublished && (
                                  <span title="Published" className="inline-flex items-center">
                                    <Globe className="w-3.5 h-3.5 text-emerald-600" />
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Line 2: Full-Width Story Title directly underneath Topic */}
                          <div className="flex items-start gap-1.5 w-full min-w-0">
                            {isPinned && readOnly && (
                              <span title="Pinned Story" className="shrink-0 mt-0.5 text-amber-600">
                                <Pin className="w-3 h-3 fill-amber-500/30" />
                              </span>
                            )}
                            <span className="w-full text-left font-serif font-semibold text-xs text-slate-900 whitespace-normal break-words leading-snug block">
                              {s.mbrStoryTitle || 'Untitled Story'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Desktop 5-Column Story Table (>= sm) */}
            <table className="hidden sm:table w-full table-fixed text-left text-xs border-separate border-spacing-0">
              <thead className="sticky top-0 z-10">
                <tr className="text-[10px] sm:text-[11px] font-serif font-bold text-slate-500 uppercase tracking-wider bg-[#FAF8F5]">
                  <th className="py-2.5 pl-3 sm:pl-4 pr-1 sm:pr-2 text-left w-24 sm:w-28 md:w-32 shrink-0 rounded-tl-2xl border-b border-[#EFECE7] align-bottom">
                    <button
                      type="button"
                      onClick={() => handleSort('topic')}
                      className="group/btn inline-flex items-center gap-1 cursor-pointer select-none text-left font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <span>Topic</span>
                      {sortColumn === 'topic' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-1 sm:px-2 text-left w-auto border-b border-[#EFECE7] align-bottom">
                    <button
                      type="button"
                      onClick={() => handleSort('story')}
                      className="group/btn inline-flex items-center gap-1 cursor-pointer select-none text-left font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <span>Story</span>
                      {sortColumn === 'story' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                      )}
                    </button>
                  </th>
                  <th className="py-2.5 px-1 sm:px-2 text-right w-12 sm:w-14 shrink-0 border-b border-[#EFECE7] align-bottom">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSort('views')}
                        className="group/btn inline-flex items-center gap-1 cursor-pointer select-none text-right font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                      >
                        <span>Views</span>
                        {sortColumn === 'views' ? (
                          sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                        )}
                      </button>
                    </div>
                  </th>
                  <th className="py-2.5 px-1 sm:px-1.5 text-right w-[72px] sm:w-[86px] min-w-[72px] shrink-0 border-b border-[#EFECE7] align-bottom">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSort('date')}
                        className="group/btn inline-flex items-center gap-1 cursor-pointer select-none text-right font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                      >
                        <span>Date</span>
                        {sortColumn === 'date' ? (
                          sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                        ) : (
                          <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                        )}
                      </button>
                    </div>
                  </th>
                  <th className="py-2.5 pr-2.5 sm:pr-3.5 pl-1 text-center w-8 sm:w-9 min-w-[32px] shrink-0 rounded-tr-2xl border-b border-[#EFECE7] align-bottom">
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => handleSort('published')}
                        title="Sort by Published Status"
                        className="group/btn inline-flex items-center justify-center cursor-pointer select-none text-slate-400 hover:text-slate-700 transition-colors"
                      >
                        <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                        {sortColumn === 'published' && (
                          sortDirection === 'asc' ? <ArrowUp className="w-2.5 h-2.5 text-blue-600 ml-0.5 shrink-0" /> : <ArrowDown className="w-2.5 h-2.5 text-blue-600 ml-0.5 shrink-0" />
                        )}
                      </button>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedStories.map((s, idx) => {
                  const isActive = activeStoryId === s.mbrStoryId;
                  const formattedDate = formatPublishedDate(s.mbrStoryPublishedDate || s.mbrStoryUpdatedAt || s.mbrStoryCreatedAt);
                  const viewCount = (s.mbrStoryId && storyStatsMap[s.mbrStoryId] !== undefined) ? storyStatsMap[s.mbrStoryId] : 0;
                  const isLastRow = idx === sortedStories.length - 1;
                  const displayTopicName = s.mbrStoryTopicName || topicTitle || '—';
                  const isPublished = (s.mbrStoryPublishStatusCd || '').trim().toLowerCase() === 'published';
                  const isPinned = Boolean(s.mbrStoryPinnedInd);
                  return (
                    <tr
                      key={s.mbrStoryId}
                      onClick={() => selectStory(s, true)}
                      className={`cursor-pointer transition-colors duration-150 ${
                        isActive
                          ? 'bg-blue-50/70 font-bold text-slate-900'
                          : isPinned
                            ? 'bg-amber-50/40 hover:bg-amber-50/70 text-slate-800'
                            : 'hover:bg-slate-50/80 text-slate-700'
                      }`}
                    >
                      <td className={`py-2.5 pl-2.5 sm:pl-3 pr-1 sm:pr-2 font-serif text-left align-top border-b border-[#EFECE7] ${isLastRow ? 'border-b-0' : ''}`}>
                        <div className="flex items-start gap-1.5 sm:gap-2 min-w-0 pt-0.5">
                          <div className={`w-1 sm:w-1.5 h-4 rounded-full shrink-0 mt-0.5 ${isActive ? 'bg-blue-600' : isPinned ? 'bg-amber-500' : 'bg-transparent'}`} />
                          <span className="text-left font-serif text-slate-800 truncate" title={displayTopicName}>
                            {displayTopicName}
                          </span>
                        </div>
                      </td>
                      <td className={`py-2.5 px-1 sm:px-2 font-serif text-left align-top border-b border-[#EFECE7] ${isLastRow ? 'border-b-0' : ''}`}>
                        <div className="flex items-start gap-1.5 min-w-0">
                          {isPinned && readOnly && (
                            <span title="Pinned Story" className="shrink-0 mt-0.5 text-amber-600">
                              <Pin className="w-3.5 h-3.5 fill-amber-500/30" />
                            </span>
                          )}
                          <span className="text-left whitespace-normal break-words leading-snug block">
                            {s.mbrStoryTitle || 'Untitled Story'}
                          </span>
                        </div>
                      </td>
                      <td className={`py-2.5 px-1 sm:px-2 text-right font-mono text-[10.5px] sm:text-[11px] text-slate-600 align-top border-b border-[#EFECE7] ${isLastRow ? 'border-b-0' : ''}`}>
                        {viewCount.toLocaleString()}
                      </td>
                      <td className={`py-2.5 px-1 sm:px-1.5 text-right font-mono text-[10.5px] sm:text-[11px] text-slate-500 whitespace-nowrap align-top border-b border-[#EFECE7] ${isLastRow ? 'border-b-0' : ''}`}>
                        {formattedDate}
                      </td>
                      <td className={`py-2.5 pr-2.5 sm:pr-3.5 pl-1 text-center align-top border-b border-[#EFECE7] ${isLastRow ? 'border-b-0' : ''}`}>
                        <div className="flex items-center justify-center gap-1.5 pt-0.5">
                          {!readOnly && (
                            <button
                              type="button"
                              disabled={pinningStoryId === s.mbrStoryId}
                              onClick={(e) => void handleTogglePinStory(s, e)}
                              title={isPinned ? 'Unpin story' : 'Pin story to top'}
                              aria-label={isPinned ? 'Unpin story' : 'Pin story to top'}
                              className={`p-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                                isPinned
                                  ? 'text-amber-600 bg-amber-100/80 hover:bg-amber-200/80'
                                  : 'text-slate-300 hover:text-amber-600 hover:bg-amber-50'
                              }`}
                            >
                              <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-500/30' : ''}`} />
                            </button>
                          )}
                          {isPublished && (
                            <span title="Published" className="inline-flex items-center">
                              <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- MAIN EDITOR / VIEW CONTENT --- */}
      <div ref={storyContentRef} className="scroll-mt-20" />
      <AnimatePresence>
        {showScrollToStoryHint && (
          <div className="fixed bottom-20 lg:bottom-6 inset-x-0 z-40 flex justify-center pointer-events-none px-4">
            <motion.button
              type="button"
              data-story-scroll-hint="true"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={handleScrollToStory}
              aria-label="Scroll down to view selected story"
              title="Scroll down to story"
              className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0F1B35]/95 hover:bg-blue-700 text-white text-xs font-semibold shadow-xl hover:shadow-2xl border border-white/20 backdrop-blur-xs cursor-pointer transition-colors"
            >
              <span>Scroll to Story</span>
              <ArrowDown className="w-4 h-4 text-amber-300 animate-bounce" />
            </motion.button>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {showScrollUpToStoryHint && (
          <div className="fixed top-20 inset-x-0 z-40 flex justify-center pointer-events-none px-4">
            <motion.button
              type="button"
              data-story-scroll-hint="true"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              onClick={handleScrollUpToStory}
              aria-label="Scroll up to view generated story content"
              title="Scroll up to story content"
              className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0F1B35]/95 hover:bg-blue-700 text-white text-xs font-semibold shadow-xl hover:shadow-2xl border border-white/20 backdrop-blur-xs cursor-pointer transition-colors"
            >
              <ArrowUp className="w-4 h-4 text-amber-300 animate-bounce" />
              <span>Story Ready — Scroll Up</span>
            </motion.button>
          </div>
        )}
      </AnimatePresence>
      {loading ? (
        <div className="flex flex-col items-center justify-center py-10 text-slate-400 gap-2">
          <Loader2 className="w-7 h-7 animate-spin text-slate-500" />
          <span className="text-xs font-medium">Loading stories...</span>
        </div>
      ) : stories.length === 0 ? (
        /* NO STORIES FOUND STATE */
        <div className="bg-slate-50/50 border border-slate-100 border-dashed py-10 px-4 rounded-2xl text-center flex flex-col items-center justify-center gap-3">
          <FileText className="w-8 h-8 text-slate-350" />
          <p className="text-xs font-serif text-slate-500 italic">
            {readOnly ? 'No published stories are currently accessible in this section.' : 'No stories found for this section.'}
          </p>
          {!readOnly && (
            <button
              onClick={handleAddNewStoryClick}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shadow-md shadow-blue-500/10 active:scale-95 border font-sans ${
                hasExhaustedCredits
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 border-slate-300 dark:border-slate-600 opacity-70'
                  : 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600'
              }`}
              title={hasExhaustedCredits ? 'Credits exhausted. Purchase additional credits via My Account.' : 'Add Story'}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Story</span>
            </button>
          )}
        </div>
      ) : isEditing ? (
        /* EDIT MODE */
        <div data-story-edit-form="true" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 font-sans">
              <span className="font-mono text-[10px] uppercase font-bold text-slate-400 tracking-wider">Topic:</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200/80">
                <span>{activeStory?.mbrStoryTopicName || (subordinateName ? `${topicTitle} (${subordinateName})` : topicTitle)}</span>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={handleOpenChangeTopicModal}
                    title="Change story topic"
                    aria-label="Change story topic"
                    className="p-0.5 rounded-full text-amber-600 hover:text-amber-900 hover:bg-amber-200/70 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                )}
              </span>
            </div>
            {status && (
              <span className={`text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                status.toLowerCase() === 'published'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                {status}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="story-editor-title-input"
                className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest"
              >
                Story Title <span className="text-rose-500" aria-hidden="true">*</span>
              </label>
              {!title.trim() && (
                <span className="text-[10px] font-sans font-semibold text-rose-500">
                  Required
                </span>
              )}
            </div>
            <input
              id="story-editor-title-input"
              ref={storyTitleInputRef}
              type="text"
              required
              aria-required="true"
              aria-invalid={titleValidationError}
              value={title}
              maxLength={240}
              onChange={(e) => {
                setTitle(e.target.value);
                setHasUnsavedStoryEdits(true);
                if (titleValidationError && e.target.value.trim()) {
                  setTitleValidationError(false);
                  setError(null);
                }
              }}
              placeholder="Enter a Story Title (required)..."
              className={`w-full bg-white rounded-xl font-serif text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 px-3 py-2 sm:py-2.5 outline-none transition-colors tracking-tight leading-snug ${
                titleValidationError
                  ? 'border border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-600'
                  : 'border border-[#EFECE7] focus:border-slate-800'
              }`}
            />
            {titleValidationError && (
              <p className="text-xs text-rose-600 font-medium">
                Story Title is required before saving.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                Story Subtitle <span className="font-normal normal-case tracking-normal text-slate-400">(optional)</span>
              </label>
              <span className="text-[10px] font-mono text-slate-400">
                {titleSub.length}/240
              </span>
            </div>
            <input
              type="text"
              value={titleSub}
              maxLength={240}
              onChange={(e) => {
                setTitleSub(e.target.value);
                setHasUnsavedStoryEdits(true);
              }}
              placeholder="e.g. Reflections from our family cabin on the lake..."
              className="w-full bg-white border border-[#EFECE7] rounded-xl font-serif text-sm sm:text-base italic text-slate-600 dark:text-slate-300 px-3 py-2 outline-none focus:border-slate-800 transition-colors leading-snug"
            />
          </div>

          {/* Story Layout & Header Photo Customizer */}
          <div className="bg-[#FAF8F5] border border-[#EFECE7] rounded-2xl p-3 sm:p-4 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => setIsLayoutSectionCollapsed((prev) => !prev)}
              aria-expanded={!isLayoutSectionCollapsed}
              className="flex items-center justify-between w-full text-left cursor-pointer group"
              title={isLayoutSectionCollapsed ? 'Expand Story Layout & Presentation Format' : 'Collapse Story Layout & Presentation Format'}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Layout className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs font-serif font-bold text-slate-800 tracking-tight group-hover:text-slate-950 transition-colors">
                  Story Layout & Presentation Format
                </span>
                {isLayoutSectionCollapsed && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    storyLayout === 'news_header'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}>
                    {storyLayout === 'news_header' ? 'Photo Layout' : 'Default Layout'}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold hidden sm:inline">
                  Author Style
                </span>
                <span className="p-1 rounded-lg text-slate-400 group-hover:text-slate-700 group-hover:bg-white/80 transition-colors">
                  {isLayoutSectionCollapsed ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </span>
              </div>
            </button>

            <AnimatePresence initial={false}>
              {!isLayoutSectionCollapsed && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.18 }}
                  className="overflow-hidden flex flex-col gap-3"
                >
            {/* Layout options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setStoryLayout('default')}
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  storyLayout === 'default'
                    ? 'bg-white border-blue-500 shadow-xs ring-1 ring-blue-500/20'
                    : 'bg-white/60 border-slate-200 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                  storyLayout === 'default' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-400'
                }`}>
                  <FileText className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Default Layout</span>
                    {storyLayout === 'default' && <Check className="w-3.5 h-3.5 text-blue-600" />}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-tight mt-1">
                    Classic title & uninterrupted story text, ideal for book chapters and memoirs.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStoryLayout('news_header');
                  if (!headerPhotoUrl) {
                    const fallback = storyGalleryPhotos[0]?.mbrMediaUrl || storyGalleryPhotos[0]?.mbrMediaPath || '';
                    setHeaderPhotoUrl(fallback);
                  }
                }}
                className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  storyLayout === 'news_header'
                    ? 'bg-white border-amber-500 shadow-xs ring-1 ring-amber-500/20'
                    : 'bg-white/60 border-slate-200 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                  storyLayout === 'news_header' ? 'bg-amber-50 text-amber-600' : 'bg-slate-100 text-slate-400'
                }`}>
                  <Newspaper className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">Photo Layout</span>
                    {storyLayout === 'news_header' && <Check className="w-3.5 h-3.5 text-amber-600" />}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-tight mt-1">
                    Story presentation with hero photograph, caption & credit.
                  </p>
                </div>
              </button>
            </div>

            {/* Header Photo controls when News Header layout is selected */}
            {storyLayout === 'news_header' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="pt-2 border-t border-[#EFECE7] flex flex-col gap-3"
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-amber-600" />
                    <span>Story Header Photo & Caption</span>
                  </label>
                  <div className="flex items-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => void handleOpenAiPhotoGeneration()}
                      className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-purple-600 hover:from-amber-600 hover:to-purple-700 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
                      title="Generate 4 AI photos based on your story content, refine in chat, and animate"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Photo Generation</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        loadStoryPhotoCounts();
                        setShowPhotoSelectorModal(true);
                      }}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{headerPhotoUrl ? 'Change Photo' : 'Select Photo'}</span>
                    </button>
                    {displayPhotoUrl && (
                      <button
                        type="button"
                        onClick={handleOpenPhotoCrop}
                        className="text-[11px] font-bold text-amber-700 hover:text-amber-800 hover:underline flex items-center gap-1 cursor-pointer"
                        title="Crop, zoom, rotate, and resize story photo"
                      >
                        <Crop className="w-3.5 h-3.5" />
                        <span>Crop / Resize</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => headerPhotoInputRef.current?.click()}
                      className="text-[11px] font-bold text-slate-600 hover:text-slate-800 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload New</span>
                    </button>
                  </div>
                </div>

                {displayPhotoUrl ? (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-white p-3 rounded-xl border border-slate-200">
                    <div className="relative w-full sm:w-36 h-28 sm:h-24 rounded-lg overflow-hidden shrink-0 border border-slate-100 bg-slate-100 shadow-2xs group/thumb">
                      <img
                        src={resolveMediaUrl(displayPhotoUrl)}
                        alt="Header preview"
                        className="w-full h-full object-cover"
                      />
                      {storyGalleryPhotos.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={handlePrevPhoto}
                            title="Previous story photo"
                            className="absolute left-1 top-1/2 -translate-y-1/2 p-1 bg-black/60 hover:bg-black text-white rounded-full transition-colors cursor-pointer"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleNextPhoto}
                            title="Next story photo"
                            className="absolute right-1 top-1/2 -translate-y-1/2 p-1 bg-black/60 hover:bg-black text-white rounded-full transition-colors cursor-pointer"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                          <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/60 text-[9px] font-mono text-white font-bold">
                            {currentPhotoIdx + 1}/{storyGalleryPhotos.length}
                          </div>
                        </>
                      )}
                      <button
                        type="button"
                        disabled={removingHeaderPhoto}
                        onClick={(e) => void handleRemoveCurrentHeaderPhoto(e)}
                        title="Delete photo from story"
                        className="absolute top-1.5 right-1.5 p-1 bg-black/60 hover:bg-rose-600 text-white rounded-full transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {removingHeaderPhoto ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <X className="w-3 h-3" />
                        )}
                      </button>
                    </div>

                    <div className="flex-1 w-full flex flex-col gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-slate-700">Display Layout:</span>
                        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setHeaderPhotoStyle('banner');
                              setHeaderPhotoHeight(HEADER_PHOTO_DEFAULTS.banner.default);
                              setHasUnsavedStoryEdits(true);
                            }}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                              headerPhotoStyle === 'banner'
                                ? 'bg-white text-slate-800 shadow-2xs font-bold'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            Hero Banner (Top)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setHeaderPhotoStyle('split');
                              setHeaderPhotoHeight(HEADER_PHOTO_DEFAULTS.split.default);
                              setHasUnsavedStoryEdits(true);
                            }}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                              headerPhotoStyle === 'split'
                                ? 'bg-white text-slate-800 shadow-2xs font-bold'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            Split Headline (Side-by-Side)
                          </button>
                        </div>
                      </div>

                      {/* Photo Height / Resize Controls */}
                      <div className="flex flex-col gap-1.5 pt-0.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-[11px] font-bold text-slate-700">Photo Size:</span>
                          <div className="inline-flex items-center gap-1 flex-wrap">
                            {HEADER_PHOTO_DEFAULTS[headerPhotoStyle].presets.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => {
                                  setHeaderPhotoHeight(preset.px);
                                  setHasUnsavedStoryEdits(true);
                                }}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                                  Math.abs(headerPhotoHeight - preset.px) <= 10
                                    ? 'bg-amber-50 text-amber-800 border-amber-300 font-bold'
                                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white hover:text-slate-800'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="range"
                            min={HEADER_PHOTO_DEFAULTS[headerPhotoStyle].min}
                            max={HEADER_PHOTO_DEFAULTS[headerPhotoStyle].max}
                            step={10}
                            value={headerPhotoHeight}
                            onChange={(e) => {
                              setHeaderPhotoHeight(Number(e.target.value));
                              setHasUnsavedStoryEdits(true);
                            }}
                            aria-label="Story photo height in pixels"
                            className="flex-1 h-1.5 accent-amber-600 cursor-pointer"
                          />
                          <span className="text-[10px] font-mono font-bold text-slate-500 w-11 text-right shrink-0">
                            {headerPhotoHeight}px
                          </span>
                          {headerPhotoHeight !== HEADER_PHOTO_DEFAULTS[headerPhotoStyle].default && (
                            <button
                              type="button"
                              onClick={() => {
                                setHeaderPhotoHeight(HEADER_PHOTO_DEFAULTS[headerPhotoStyle].default);
                                setHasUnsavedStoryEdits(true);
                              }}
                              className="text-[10px] font-semibold text-blue-600 hover:underline cursor-pointer shrink-0"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col gap-1">
                        <input
                          type="text"
                          value={headerPhotoCaption}
                          onChange={(e) => setHeaderPhotoCaption(e.target.value)}
                          placeholder="Photo caption or attribution (e.g. Grandma Rose in her garden, June 1974)..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 outline-none focus:border-slate-500 transition-colors"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    onClick={() => {
                      loadStoryPhotoCounts();
                      setShowPhotoSelectorModal(true);
                    }}
                    className="flex flex-col items-center justify-center p-4 border border-dashed border-amber-300 bg-amber-50/50 hover:bg-amber-50/90 rounded-xl cursor-pointer transition-colors text-center gap-1.5"
                  >
                    <div className="p-2 bg-amber-100 text-amber-700 rounded-full">
                      <Camera className="w-4 h-4" />
                    </div>
                    <p className="text-xs font-bold text-amber-900">
                      Choose or upload a photo for the story header
                    </p>
                    <p className="text-[11px] text-amber-700">
                      Select a photo from your story gallery or upload an image to give your story a news editorial look.
                    </p>
                  </div>
                )}
              </motion.div>
            )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                Story Content & Narrative
              </label>
              <span className="text-[10px] font-mono text-slate-400 font-bold">
                {wordCount} words
              </span>
            </div>
            <textarea
              ref={storyTextareaRef}
              rows={9}
              value={content}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                  e.preventDefault();
                  if (!saving && title.trim()) {
                    void handleSave();
                  }
                }
              }}
              onFocus={() => {
                isStoryBoxFocusedRef.current = true;
              }}
              onChange={(e) => {
                const nextVal = e.target.value;
                setContent(nextVal);
                setHasUnsavedStoryEdits(nextVal !== lastSavedContentRef.current);
                window.dispatchEvent(new CustomEvent('story-editor-content-changed', {
                  detail: { content: nextVal }
                }));
              }}
              onBlur={() => {
                isStoryBoxFocusedRef.current = false;
              }}
              placeholder="Write your story details here. Share memories, feelings, and reflection...    OR... write effortlessly with your StoryMate AI assistant (click the button below)."
              className="w-full min-h-[260px] lg:min-h-[380px] bg-white border border-[#EFECE7] rounded-2xl text-base sm:text-[16.5px] font-serif text-slate-700 dark:text-slate-200 p-3.5 sm:p-4 leading-[1.8] outline-none focus:border-slate-800 transition-colors resize-y font-normal placeholder:font-sans placeholder:text-sm placeholder:text-slate-400"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between pt-2 border-t border-[#EFECE7]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-story-mate-chatbot="true"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('open-storymate-chatbot'));
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 bg-amber-50 hover:bg-amber-100 border border-amber-200/80 text-amber-800 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                title="Open StoryMate AI ChatBot"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>StoryMate AI</span>
              </button>

              {/* Photo gallery, narration player, and print PDF hidden during edit mode */}
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                data-skip-save-prompt="true"
                onClick={handleCancel}
                disabled={saving}
                className="px-3.5 sm:px-4 py-1.5 sm:py-2 bg-white border border-[#EFECE7] text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                data-skip-save-prompt="true"
                onClick={handleSave}
                disabled={saving}
                className="flex items-center justify-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/10 transition-all duration-150 cursor-pointer disabled:opacity-50 border border-blue-600"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{saving ? 'Saving...' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>
      ) : readOnly && stories.length === 0 ? (
        /* NO ACCESSIBLE STORIES STATE */
        <div className="bg-white border border-[#EFECE7] rounded-2xl py-12 px-6 text-center flex flex-col items-center justify-center gap-3.5 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200/60 shadow-2xs">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-sm">
            <h4 className="font-serif text-base font-bold text-slate-800">
              No Accessible Stories
            </h4>
            <p className="text-xs text-slate-500 font-sans leading-relaxed">
              No stories in this topic have been shared with your connection group or individual account. Group and individual privacy settings must align to grant access.
            </p>
          </div>
        </div>
      ) : (
        /* VIEW MODE */
        <div className="flex flex-col gap-4">
          <div className="bg-white border border-[#EFECE7] rounded-2xl py-3.5 sm:py-4 px-2.5 sm:px-3.5 flex flex-col gap-3">
            {/* Top Toolbar / Header Controls */}
            <div className="flex items-start justify-between gap-3 pb-2 border-b border-slate-100 flex-wrap">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold font-mono uppercase ${
                  (status || '').toLowerCase() === 'published'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {status || 'Draft'}
                </span>
                <span className="text-[11px] font-serif font-bold text-amber-700 bg-amber-50/70 border border-amber-200/60 px-2 py-0.5 rounded-md">
                  {topicTitle}
                </span>
              </div>

              {!readOnly && (() => {
                const isStoryPublished = (status || '').toLowerCase() === 'published';
                return (
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Photo Gallery Quick Button */}
                    <button
                      type="button"
                      onClick={() => handleOpenPhotoGallery('icon')}
                      disabled={!activeStoryId}
                      title={`Story Photos${activePhotoCount > 0 ? ` (${activePhotoCount} photos)` : ''}`}
                      className="relative p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-150 rounded-xl cursor-pointer transition-colors"
                    >
                      <Images className="w-4 h-4 text-indigo-600" />
                      {activePhotoCount > 0 && (
                        <span className="absolute -top-1.5 -right-1.5 px-1.5 min-w-[16px] h-4 flex items-center justify-center text-[9px] font-bold bg-indigo-600 text-white rounded-full leading-none shadow-xs">
                          {activePhotoCount}
                        </span>
                      )}
                    </button>

                    {/* AI Voice Narration Quick Button (Enabled only in Draft mode) */}
                    <span
                      title={
                        isStoryPublished
                          ? 'Only available while story is in Draft mode.'
                          : 'AI Voice Narration (MP3)'
                      }
                      className="inline-flex shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (isStoryPublished) return;
                          handleOpenAiVoiceModal('icon');
                        }}
                        disabled={isStoryPublished || !activeStoryId}
                        aria-label="AI Voice Narration"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                          isStoryPublished || !activeStoryId
                            ? 'text-slate-300 bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                            : 'text-purple-600 hover:text-purple-700 bg-purple-50/70 hover:bg-purple-100/80 border-purple-200/80 cursor-pointer'
                        }`}
                      >
                        <Mic className="w-4 h-4 shrink-0" />
                        <span className="hidden sm:inline">AI Voice Narration</span>
                      </button>
                    </span>

                    {/* Inline Story Audio Player if story has text */}
                    {content && (
                      <StoryAudioPlayer
                        text={`${title}. ${content}`}
                        storyId={activeStoryId || 'editor-story'}
                        title={title}
                        variant="icon-button"
                        showLabel={false}
                        authorMbrId={resolvedMbrId || memberId}
                        initialAudioMedia={generatedStoryAudio}
                        refreshKey={storyAudioRefreshKey}
                        requireSavedAudio={true}
                        missingAudioTooltip="No AI Voice Narration created."
                      />
                    )}

                    {/* 3-Dotted Vertical Action Menu Dropdown */}
                    <div className="relative inline-flex items-center story-action-menu-container">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (showActionMenu) {
                            setShowActionMenu(false);
                            setActionMenuPos(null);
                          } else {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const estimatedHeight = 320;
                            const spaceBelow = window.innerHeight - rect.bottom;
                            const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
                            setActionMenuPos({
                              top: openUp ? rect.top - 6 : rect.bottom + 6,
                              right: Math.max(8, window.innerWidth - rect.right),
                              openUp
                            });
                            setShowActionMenu(true);
                          }
                        }}
                        className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                          showActionMenu
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200'
                        }`}
                        title="Story Actions"
                        aria-label="Story Actions"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {typeof document !== 'undefined' && createPortal(
                      <AnimatePresence>
                        {showActionMenu && actionMenuPos && (
                          <div
                            className="story-action-menu-container fixed z-[9999]"
                            style={{
                              top: `${actionMenuPos.top}px`,
                              right: `${actionMenuPos.right}px`,
                              transform: actionMenuPos.openUp ? 'translateY(-100%)' : undefined
                            }}
                          >
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: actionMenuPos.openUp ? 6 : -6 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            transition={{ duration: 0.12 }}
                            className="bg-white border border-[#EFECE7] rounded-2xl shadow-xl py-1.5 min-w-[190px] max-h-[80dvh] overflow-y-auto text-left divide-y divide-slate-100 font-sans"
                          >
                            <div className="py-1">
                              {/* Edit Story */}
                              <button
                                type="button"
                                onClick={() => {
                                  setShowActionMenu(false);
                                  handleEditClick();
                                }}
                                disabled={saving}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer text-left"
                              >
                                <Edit3 className="w-4 h-4 text-blue-600 shrink-0" />
                                <span>Edit Story</span>
                              </button>

                              {/* Publish Story */}
                              <button
                                type="button"
                                onClick={() => {
                                  if (isStoryPublished) return;
                                  setShowActionMenu(false);
                                  confirmPublish();
                                }}
                                disabled={isStoryPublished}
                                className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
                                  isStoryPublished
                                    ? 'text-slate-300 opacity-50 cursor-not-allowed pointer-events-none'
                                    : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 cursor-pointer'
                                }`}
                              >
                                <Globe className={`w-4 h-4 shrink-0 ${isStoryPublished ? 'text-slate-300' : 'text-emerald-600'}`} />
                                <span>{isStoryPublished ? 'Publish' : 'Publish Story'}</span>
                              </button>

                              {/* Unpublish Story (Enabled only when story status is Published) */}
                              {!readOnly && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!isStoryPublished) return;
                                    setShowActionMenu(false);
                                    confirmUnpublish();
                                  }}
                                  disabled={!isStoryPublished || unpublishing}
                                  className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
                                    !isStoryPublished
                                      ? 'text-slate-300 opacity-50 cursor-not-allowed pointer-events-none'
                                      : 'text-slate-700 hover:bg-amber-50 hover:text-amber-800 cursor-pointer'
                                  }`}
                                >
                                  <AlertTriangle className={`w-4 h-4 shrink-0 ${!isStoryPublished ? 'text-slate-300' : 'text-amber-600'}`} />
                                  <span>Unpublish Story</span>
                                </button>
                              )}

                              {/* Privacy Settings */}
                              {!readOnly && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowActionMenu(false);
                                    handlePrivacyClick();
                                  }}
                                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer text-left"
                                >
                                  <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0" />
                                  <span>Privacy Settings</span>
                                </button>
                              )}

                              {/* Notify a Connection (Enabled only on published stories) */}
                              {!readOnly && (
                                <span
                                  title={
                                    isStoryPublished
                                      ? 'Send a story sneak peek to selected connections in their BackStory inbox (with optional email alert)'
                                      : 'Publish this story first to notify a connection.'
                                  }
                                  className="block w-full"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!isStoryPublished) return;
                                      setShowActionMenu(false);
                                      setShowNotifyConnectionModal(true);
                                    }}
                                    disabled={!isStoryPublished}
                                    className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
                                      !isStoryPublished
                                        ? 'text-slate-300 opacity-50 cursor-not-allowed pointer-events-none'
                                        : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer'
                                    }`}
                                  >
                                    <Bell className={`w-4 h-4 shrink-0 ${!isStoryPublished ? 'text-slate-300' : 'text-indigo-600'}`} />
                                    <span>Notify a Connection</span>
                                  </button>
                                </span>
                              )}

                              {/* Invite/Share via Email (Enabled only on published stories) */}
                              {!readOnly && (
                                <span
                                  title={
                                    isStoryPublished
                                      ? 'Send a story sneak peek to invite friends or family via email'
                                      : 'Publish this story first to invite or share via email.'
                                  }
                                  className="block w-full"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!isStoryPublished) return;
                                      setShowActionMenu(false);
                                      setShowShareEmailModal(true);
                                    }}
                                    disabled={!isStoryPublished}
                                    className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
                                      !isStoryPublished
                                        ? 'text-slate-300 opacity-50 cursor-not-allowed pointer-events-none'
                                        : 'text-slate-700 hover:bg-sky-50 hover:text-sky-700 cursor-pointer'
                                    }`}
                                  >
                                    <Mail className={`w-4 h-4 shrink-0 ${!isStoryPublished ? 'text-slate-300' : 'text-sky-600'}`} />
                                    <span>Invite/Share via Email</span>
                                  </button>
                                </span>
                              )}

                              {/* Print to PDF */}
                              <button
                                type="button"
                                onClick={() => {
                                  setShowActionMenu(false);
                                  handlePrintToPdf();
                                }}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-800 transition-colors cursor-pointer text-left"
                              >
                                <Printer className="w-4 h-4 text-amber-600 shrink-0" />
                                <span>Print to PDF</span>
                              </button>
                            </div>

                            {/* Additional Actions */}
                            <div className="py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setShowActionMenu(false);
                                  handleOpenPhotoGallery('menu');
                                }}
                                disabled={!activeStoryId}
                                className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors cursor-pointer text-left"
                              >
                                <div className="flex items-center gap-2.5">
                                  <Images className="w-4 h-4 text-indigo-600 shrink-0" />
                                  <span>Story Photos</span>
                                </div>
                                {activePhotoCount > 0 && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-indigo-100 text-indigo-700">
                                    {activePhotoCount}
                                  </span>
                                )}
                              </button>

                              {/* AI Voice Narration (Draft mode only) */}
                              <span
                                title={
                                  isStoryPublished
                                    ? 'Only available while story is in Draft mode.'
                                    : 'Generate AI Voice Narration (MP3)'
                                }
                                className="block w-full"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isStoryPublished) return;
                                    setShowActionMenu(false);
                                    handleOpenAiVoiceModal('menu');
                                  }}
                                  disabled={isStoryPublished || !activeStoryId}
                                  className={`w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold transition-colors text-left ${
                                    isStoryPublished || !activeStoryId
                                      ? 'text-slate-300 opacity-60 cursor-not-allowed'
                                      : 'text-slate-700 hover:bg-purple-50 hover:text-purple-700 cursor-pointer'
                                  }`}
                                >
                                  <Mic className={`w-4 h-4 shrink-0 ${isStoryPublished || !activeStoryId ? 'text-slate-300' : 'text-purple-600'}`} />
                                  <span>AI Voice Narration</span>
                                </button>
                              </span>
                            </div>

                            {/* Delete Story */}
                            <div className="py-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setShowActionMenu(false);
                                  confirmDelete();
                                }}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                              >
                                <Trash2 className="w-4 h-4 text-rose-500 shrink-0" />
                                <span>Delete Story</span>
                              </button>
                            </div>
                          </motion.div>
                          </div>
                        )}
                      </AnimatePresence>,
                      document.body
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* --- STORY PRESENTATION: NEWS HEADER WITH PHOTO vs. DEFAULT --- */}
            {storyLayout === 'news_header' && (displayPhotoUrl || storyGalleryPhotos.length > 0) ? (
              /* NEWS HEADER WITH PHOTO EDITORIAL PRESENTATION */
              <div className="flex flex-col gap-4">
                {headerPhotoStyle === 'banner' ? (
                  /* HERO BANNER STYLE */
                  <div className="flex flex-col gap-3">
                    <div
                      style={{ backgroundColor: headerPhotoBgColor }}
                      className="relative w-full rounded-2xl overflow-hidden border border-[#EFECE7] shadow-sm group/hero"
                    >
                      <img
                        src={resolveMediaUrl(displayPhotoUrl)}
                        alt={displayCaption || title || 'Story hero photograph'}
                        style={{ maxHeight: `${headerPhotoHeight}px` }}
                        className="mx-auto max-w-full h-auto block object-contain transition-[transform] duration-500 group-hover/hero:scale-[1.01] select-none"
                      />
                      {isResizingPhoto && (
                        <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-mono font-bold z-20">
                          {headerPhotoHeight}px
                        </div>
                      )}
                      {!readOnly && (
                        <div
                          role="separator"
                          aria-orientation="horizontal"
                          aria-label="Drag to resize story photo"
                          title="Drag up or down to resize photo"
                          onPointerDown={(e) => handleStartPhotoResize(e, true)}
                          className="absolute bottom-0 inset-x-0 h-3.5 flex items-center justify-center bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover/hero:opacity-100 transition-opacity cursor-ns-resize z-20"
                        >
                          <span className="w-12 h-1 rounded-full bg-white/85 shadow-xs" />
                        </div>
                      )}

                      {/* Carousel controls if more than 1 picture associated with story */}
                      {storyGalleryPhotos.length > 1 && (
                        <>
                          {/* Previous Button */}
                          <button
                            type="button"
                            onClick={handlePrevPhoto}
                            aria-label="Previous photo"
                            className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-xs transition-all shadow-md opacity-80 group-hover/hero:opacity-100 cursor-pointer z-10 hover:scale-105 active:scale-95"
                          >
                            <ChevronLeft className="w-5 h-5" />
                          </button>

                          {/* Next Button */}
                          <button
                            type="button"
                            onClick={handleNextPhoto}
                            aria-label="Next photo"
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-xs transition-all shadow-md opacity-80 group-hover/hero:opacity-100 cursor-pointer z-10 hover:scale-105 active:scale-95"
                          >
                            <ChevronRight className="w-5 h-5" />
                          </button>

                          {/* Indicator badge */}
                          <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-xs text-[11px] font-mono text-white font-bold shadow-xs z-10">
                            <Images className="w-3.5 h-3.5 text-amber-400" />
                            <span>{currentPhotoIdx + 1} / {storyGalleryPhotos.length}</span>
                          </div>

                          {/* Dot navigation */}
                          <div className="absolute bottom-11 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
                            {storyGalleryPhotos.map((_, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={(e) => handleSelectCarouselIndex(idx, e)}
                                className={`rounded-full transition-all cursor-pointer ${
                                  idx === currentPhotoIdx
                                    ? 'bg-amber-400 w-4 h-1.5 shadow-xs'
                                    : 'bg-white/60 hover:bg-white w-1.5 h-1.5'
                                }`}
                                aria-label={`Go to photo ${idx + 1}`}
                              />
                            ))}
                          </div>
                        </>
                      )}

                      {displayCaption && (
                        <div className="px-3 py-2 bg-slate-900/85 backdrop-blur-xs text-white text-xs font-sans flex items-center justify-between border-t border-white/10">
                          <span className="italic flex items-center gap-1.5 text-slate-200 truncate">
                            <Camera className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span className="truncate">{displayCaption}</span>
                          </span>
                          <span className="text-[10px] text-slate-400 uppercase tracking-widest hidden sm:inline shrink-0 ml-2">
                            Editorial Photo
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-1 pb-2 border-b border-slate-100 flex flex-col gap-1.5">
                      <h3 className="font-serif text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
                        {title || 'Untitled Story'}
                      </h3>
                      {titleSub.trim() && (
                        <p className="font-serif text-base sm:text-lg italic text-slate-600 dark:text-slate-300 leading-snug">
                          {titleSub}
                        </p>
                      )}
                      <div className="flex items-center gap-2 text-xs font-serif text-slate-500 italic">
                        <span>By {authorName}</span>
                        {authorLocation && (
                          <>
                            <span>•</span>
                            <span>{authorLocation}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* SIDE-BY-SIDE SPLIT STYLE */
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-1 pb-3 border-b border-slate-100 items-start">
                    <div className="md:col-span-7 flex flex-col justify-center gap-2.5">
                      <h3 className="font-serif text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
                        {title || 'Untitled Story'}
                      </h3>
                      {titleSub.trim() && (
                        <p className="font-serif text-base sm:text-lg italic text-slate-600 dark:text-slate-300 leading-snug">
                          {titleSub}
                        </p>
                      )}
                      <div className="flex items-center gap-2 text-xs font-serif text-slate-500 italic">
                        <span>By {authorName}</span>
                        {authorLocation && (
                          <>
                            <span>•</span>
                            <span>{authorLocation}</span>
                          </>
                        )}
                      </div>
                      {displayCaption && (
                        <div className="p-2.5 bg-amber-50/60 border-l-2 border-amber-500 rounded-r-lg text-xs font-serif italic text-amber-900 mt-1">
                          “{displayCaption}”
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-5 flex flex-col gap-1.5">
                      <div
                        style={{ backgroundColor: headerPhotoBgColor }}
                        className="relative rounded-2xl overflow-hidden border border-[#EFECE7] shadow-sm group/split"
                      >
                        <img
                          src={resolveMediaUrl(displayPhotoUrl)}
                          alt={displayCaption || title || 'Story headline photograph'}
                          style={{ maxHeight: `${headerPhotoHeight}px` }}
                          className="mx-auto max-w-full h-auto block object-contain select-none"
                        />
                        {isResizingPhoto && (
                          <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/75 text-white text-[10px] font-mono font-bold z-20">
                            {headerPhotoHeight}px
                          </div>
                        )}
                        {!readOnly && (
                          <div
                            role="separator"
                            aria-orientation="horizontal"
                            aria-label="Drag to resize story photo"
                            title="Drag up or down to resize photo"
                            onPointerDown={(e) => handleStartPhotoResize(e, true)}
                            className="absolute bottom-0 inset-x-0 h-3.5 flex items-center justify-center bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover/split:opacity-100 transition-opacity cursor-ns-resize z-20"
                          >
                            <span className="w-10 h-1 rounded-full bg-white/85 shadow-xs" />
                          </div>
                        )}

                        {/* Carousel controls if more than 1 picture associated with story */}
                        {storyGalleryPhotos.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={handlePrevPhoto}
                              aria-label="Previous photo"
                              className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-xs transition-all shadow-md opacity-80 group-hover/split:opacity-100 cursor-pointer z-10 hover:scale-105 active:scale-95"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={handleNextPhoto}
                              aria-label="Next photo"
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 hover:bg-black/85 text-white backdrop-blur-xs transition-all shadow-md opacity-80 group-hover/split:opacity-100 cursor-pointer z-10 hover:scale-105 active:scale-95"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>

                            {/* Indicator badge */}
                            <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-xs text-[10px] font-mono text-white font-bold z-10">
                              <span>{currentPhotoIdx + 1} / {storyGalleryPhotos.length}</span>
                            </div>

                            {/* Dot navigation */}
                            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
                              {storyGalleryPhotos.map((_, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={(e) => handleSelectCarouselIndex(idx, e)}
                                  className={`rounded-full transition-all cursor-pointer ${
                                    idx === currentPhotoIdx
                                      ? 'bg-amber-400 w-3.5 h-1.5 shadow-xs'
                                      : 'bg-white/60 hover:bg-white w-1.5 h-1.5'
                                  }`}
                                  aria-label={`Go to photo ${idx + 1}`}
                                />
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                      {displayCaption && (
                        <p className="text-[11px] text-slate-500 font-serif italic px-1 text-center">
                          {displayCaption}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Narrative Body */}
                {content ? (
                  <div className="text-slate-800 dark:text-slate-200 font-serif text-base sm:text-[17px] leading-[1.85] max-w-prose space-y-4 whitespace-pre-line font-normal pt-1">
                    {content}
                  </div>
                ) : (
                  <div className="py-6 text-center text-slate-400 font-serif italic text-sm">
                    No narrative text written for this story yet. Click the edit icon to start writing.
                  </div>
                )}
              </div>
            ) : (
              /* DEFAULT CLASSIC MANUSCRIPT PRESENTATION */
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="font-serif text-xl sm:text-2xl font-bold text-slate-800 dark:text-slate-100 leading-snug tracking-tight">
                      {title || 'Untitled Story'}
                    </h4>
                  </div>
                  {titleSub.trim() && (
                    <p className="font-serif text-sm sm:text-base italic text-slate-500 dark:text-slate-300 leading-snug">
                      {titleSub}
                    </p>
                  )}
                </div>

                {content ? (
                  <div className="text-slate-700 dark:text-slate-200 font-serif text-base sm:text-[17px] leading-[1.8] max-w-prose space-y-4 whitespace-pre-line font-normal pt-2 border-t border-slate-100 dark:border-slate-800">
                    {content}
                  </div>
                ) : (
                  <div className="min-h-[380px] flex items-center justify-center py-6 text-center text-slate-400 font-serif italic text-sm">
                    No content written for this story yet. Click the edit icon to start writing.
                  </div>
                )}
              </div>
            )}

            {/* Footer with Metadata & Print CTA */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 flex-wrap gap-2">
              <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400 font-bold">
                <span>Topic: {activeStory?.mbrStoryTopicName || (subordinateName ? `${topicTitle} (${subordinateName})` : topicTitle)}</span>
                <span>•</span>
                <span>{wordCount} words</span>
                {storyLayout === 'news_header' && displayPhotoUrl && (
                  <>
                    <span>•</span>
                    <span className="text-amber-600">Photo Layout</span>
                  </>
                )}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                {!readOnly && (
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
                )}

                <button
                  type="button"
                  onClick={handlePrintToPdf}
                  title="Print story as a paperback book chapter PDF"
                  aria-label="Print to PDF"
                  className="ml-auto sm:ml-0 flex items-center justify-center gap-1.5 p-2 sm:px-3.5 sm:py-1.5 bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 hover:border-amber-300 rounded-xl text-xs font-serif font-bold transition-all cursor-pointer shadow-2xs group shrink-0"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-600 transition-colors shrink-0" />
                  <span className="hidden sm:inline">Print to PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* --- CUSTOM DELETE CONFIRMATION MODAL --- */}
      {/* --- EDIT STORY WITH EXISTING AI VOICE WARNING MODAL --- */}
      <AnimatePresence>
        {showEditAiVoiceWarningModal && (
          <div
            data-story-editor-modal="true"
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          >
            <div
              className="absolute inset-0 cursor-default"
              onClick={() => setShowEditAiVoiceWarningModal(false)}
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-sm w-full z-10 p-6 flex flex-col items-center text-center gap-4 relative overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setShowEditAiVoiceWarningModal(false)}
                aria-label="Close warning"
                className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <Mic className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-slate-850">
                  Existing AI Voice Narration
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Editing this story will invalidate the current AI Voice Narration. If you save changes to the story, the existing AI Voice Narration will be deleted and you will need to generate a new one.
                </p>
              </div>

              <div className="flex items-center gap-3 w-full pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditAiVoiceWarningModal(false)}
                  className="flex-1 py-2.5 bg-white border border-[#EFECE7] text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmEditWithAiVoiceWarning}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-500/10 transition-all cursor-pointer border border-amber-600"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Continue</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- UNSAVED STORY CHANGES SAVE PROMPT MODAL --- */}
      <AnimatePresence>
        {showUnsavedSavePrompt && (
          <div
            data-story-editor-modal="true"
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          >
            <div
              className="absolute inset-0 cursor-default"
              onClick={() => {
                setShowUnsavedSavePrompt(false);
                setTimeout(() => storyTextareaRef.current?.focus(), 50);
              }}
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-sm w-full z-10 p-6 flex flex-col items-center text-center gap-4 relative overflow-hidden"
            >
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedSavePrompt(false);
                  setTimeout(() => storyTextareaRef.current?.focus(), 50);
                }}
                aria-label="Close save prompt"
                className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                savePromptSource === 'storymate'
                  ? 'bg-amber-50 border-amber-200 text-amber-600'
                  : 'bg-blue-50 border-blue-100 text-blue-600'
              }`}>
                {savePromptSource === 'storymate' ? (
                  <Sparkles className="w-6 h-6" />
                ) : (
                  <Save className="w-6 h-6" />
                )}
              </div>

              <div className="space-y-1">
                <h3 className="font-serif text-lg font-bold text-slate-850">
                  Save Your Story Changes?
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  {savePromptSource === 'storymate'
                    ? 'StoryMate AI has updated your story content. Would you like to save these changes now?'
                    : 'You have unsaved edits in your story. Would you like to save your changes before leaving?'}
                </p>
              </div>

              <div className="flex items-center gap-3 w-full pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowUnsavedSavePrompt(false);
                    setTimeout(() => storyTextareaRef.current?.focus(), 50);
                  }}
                  disabled={saving}
                  className="flex-1 py-2.5 bg-white border border-[#EFECE7] text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  Continue Editing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowUnsavedSavePrompt(false);
                    void handleSave();
                  }}
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/10 transition-all cursor-pointer border border-blue-600 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Save Story</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowUnsavedSavePrompt(false);
                  handleCancel();
                }}
                disabled={saving}
                className="text-[11px] font-semibold text-slate-400 hover:text-rose-600 transition-colors cursor-pointer disabled:opacity-50 -mt-1"
              >
                Discard unsaved changes
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="absolute inset-0 cursor-default" onClick={() => setShowDeleteModal(false)} />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-sm w-full z-10 p-6 flex flex-col items-center text-center gap-4 relative overflow-hidden"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h3 className="font-serif text-lg font-bold text-slate-850">
                  Delete Story?
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Are you sure you want to delete <span className="font-semibold text-slate-700">"{title || 'this story'}"</span>? This action cannot be undone.
                </p>
              </div>

              <div className="flex items-center gap-3 w-full pt-2 border-t border-slate-100">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleting}
                  className="flex-1 py-2.5 bg-white border border-[#EFECE7] text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executeDelete}
                  disabled={deleting}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-500/10 transition-all cursor-pointer border border-rose-600 disabled:opacity-50"
                >
                  {deleting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Delete Story</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* --- POST-SAVE PUBLISH PROMPT MODAL --- */}
      <AnimatePresence>
        {showPostSavePublishModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div
              className="absolute inset-0 cursor-default"
              onClick={() => !publishing && setShowPostSavePublishModal(false)}
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-2xl max-w-sm w-full z-10 p-6 flex flex-col items-center text-center gap-4 relative overflow-hidden"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-slate-850 dark:text-white">
                  Story Saved!
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">&ldquo;{title || 'Your story'}&rdquo;</span> has been saved. Would you like to publish it now so others in your circles can see and read it?
                </p>
              </div>

              <div className="flex items-center gap-3 w-full pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowPostSavePublishModal(false)}
                  disabled={publishing}
                  className="flex-1 py-2.5 bg-white dark:bg-slate-800 border border-[#EFECE7] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  Not Now
                </button>
                <button
                  type="button"
                  onClick={executePublish}
                  disabled={publishing}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/10 transition-all cursor-pointer border border-emerald-600 disabled:opacity-50"
                >
                  {publishing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  <span>Publish Story</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CUSTOM PUBLISH CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {showPublishModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="absolute inset-0 cursor-default" onClick={() => setShowPublishModal(false)} />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-sm w-full z-10 p-6 flex flex-col items-center text-center gap-4 relative overflow-hidden"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <Globe className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h3 className="font-serif text-lg font-bold text-slate-850">
                  Publish Story?
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Are you sure you want to publish <span className="font-semibold text-slate-700">"{title || 'this story'}"</span>? This will update its status to Published in the database.
                </p>
              </div>

              <div className="flex items-center gap-3 w-full pt-2 border-t border-slate-100">
                <button
                  onClick={() => setShowPublishModal(false)}
                  disabled={publishing}
                  className="flex-1 py-2.5 bg-white border border-[#EFECE7] text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={executePublish}
                  disabled={publishing}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/10 transition-all cursor-pointer border border-emerald-600 disabled:opacity-50"
                >
                  {publishing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  <span>Publish Story</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- STANDALONE UNPUBLISH CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {showUnpublishModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div
              className="absolute inset-0 cursor-default"
              onClick={() => !unpublishing && setShowUnpublishModal(false)}
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-sm w-full z-10 p-6 flex flex-col items-center text-center gap-4 relative overflow-hidden"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-slate-850">
                  Unpublish Story?
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  Are you sure you want to unpublish <span className="font-semibold text-slate-700">"{title || 'this story'}"</span>? An unpublished story is not viewable by others and its status will be changed back to <span className="font-semibold text-amber-700">Draft</span>.
                </p>
              </div>

              <div className="flex items-center gap-3 w-full pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUnpublishModal(false)}
                  disabled={unpublishing}
                  className="flex-1 py-2.5 bg-white border border-[#EFECE7] text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeUnpublish}
                  disabled={unpublishing}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-500/15 transition-all cursor-pointer border border-amber-600 disabled:opacity-50"
                >
                  {unpublishing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  <span>{unpublishing ? 'Unpublishing...' : 'Continue'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- UNPUBLISH TO DRAFT CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {showUnpublishEditModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div
              className="absolute inset-0 cursor-default"
              onClick={() => !unpublishing && setShowUnpublishEditModal(false)}
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-sm w-full z-10 p-6 flex flex-col items-center text-center gap-4 relative overflow-hidden"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-serif text-lg font-bold text-slate-850">
                  Unpublish Story to Edit?
                </h3>
                <p className="text-xs text-slate-500 font-medium leading-relaxed">
                  <span className="font-semibold text-slate-700">"{title || 'This story'}"</span> is currently published. Editing it will unpublish the story and convert its status back to <span className="font-semibold text-amber-700">Draft</span> mode until you publish it again.
                </p>
              </div>

              <div className="flex items-center gap-3 w-full pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUnpublishEditModal(false)}
                  disabled={unpublishing}
                  className="flex-1 py-2.5 bg-white border border-[#EFECE7] text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeUnpublishAndEdit}
                  disabled={unpublishing}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-500/15 transition-all cursor-pointer border border-amber-600 disabled:opacity-50"
                >
                  {unpublishing ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Edit3 className="w-3.5 h-3.5" />
                  )}
                  <span>{unpublishing ? 'Updating...' : 'Continue'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- CUSTOM TOPIC SELECTION MODAL --- */}
      <AnimatePresence>
        {showCustomTopicModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="absolute inset-0 cursor-default" onClick={() => setShowCustomTopicModal(false)} />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-lg w-full z-10 p-5 sm:p-6 flex flex-col gap-4 relative overflow-hidden"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-slate-850">
                      Select Topic
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Choose, edit, or create topics to write stories for.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomTopicModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {topicModalError && (
                <div className="p-2.5 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{topicModalError}</span>
                  <button type="button" onClick={() => setTopicModalError(null)} className="cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {loadingCustomTopics ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                  <span className="text-xs">Loading topics...</span>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {customTopics.length > 0 ? (
                    <div className="max-h-64 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
                      {customTopics.map((ct) => {
                        const ctId = ct.topicCustomId || ct.mbrCustomTopicId || '';
                        const ctName = ct.topicCustomName || ct.mbrCustomTopicName || 'Untitled Topic';
                        const ctDesc = ct.topicCustomTopicDesc || ct.mbrCustomTopicDesc || (ct as any).topicCustomTipicDesc || '';
                        const isSelected = (selectedCustomTopic?.topicCustomId || selectedCustomTopic?.mbrCustomTopicId) === ctId;
                        const isEditingThis = editingTopicId === ctId;

                        if (isEditingThis) {
                          return (
                            <div
                              key={ctId}
                              onClick={(e) => e.stopPropagation()}
                              className="p-3 rounded-2xl border border-blue-300 bg-blue-50/40 space-y-2"
                            >
                              <div className="space-y-1">
                                <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                                  Edit Topic Title
                                </label>
                                <input
                                  type="text"
                                  value={editTopicName}
                                  onChange={(e) => setEditTopicName(e.target.value)}
                                  maxLength={22}
                                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500 font-semibold"
                                  autoFocus
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                                  Description (Optional)
                                </label>
                                <input
                                  type="text"
                                  value={editTopicDesc}
                                  onChange={(e) => setEditTopicDesc(e.target.value)}
                                  maxLength={240}
                                  placeholder="Brief theme description..."
                                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-500"
                                />
                              </div>
                              <div className="flex items-center justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={handleCancelEditCustomTopic}
                                  disabled={savingTopicEdit}
                                  className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleSaveCustomTopicEdit(e, ct)}
                                  disabled={!editTopicName.trim() || savingTopicEdit}
                                  className="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs"
                                >
                                  {savingTopicEdit ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                                  <span>Save</span>
                                </button>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={ctId}
                            onClick={() => setSelectedCustomTopic(ct)}
                            className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 group/topicitem ${
                              isSelected
                                ? 'bg-amber-50/70 border-amber-300 ring-2 ring-amber-400/20 shadow-xs'
                                : 'bg-[#FAF9F7] hover:bg-slate-50 border-slate-200/80 text-slate-700'
                            }`}
                          >
                            <div className="space-y-0.5 min-w-0 flex-1">
                              <h4 className="text-xs font-serif font-bold text-slate-850 truncate">
                                {ctName}
                              </h4>
                              {ctDesc && (
                                <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                                  {ctDesc}
                                </p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0 mt-0.5">
                              <button
                                type="button"
                                onClick={(e) => handleStartEditCustomTopic(e, ct)}
                                title="Edit topic"
                                className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  if (window.confirm(`Are you sure you want to delete custom topic "${ctName}"?`)) {
                                    handleDeleteCustomTopic(e, ct);
                                  }
                                }}
                                disabled={deletingTopicId === ctId}
                                title="Delete topic"
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                              >
                                {deletingTopicId === ctId ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <div className={`w-5 h-5 rounded-full border flex items-center justify-center ml-1 shrink-0 ${
                                isSelected
                                  ? 'bg-amber-500 border-amber-500 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}>
                                {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-4 text-center text-xs text-slate-400 italic">
                      No custom topics found. Create a new custom topic below to get started.
                    </div>
                  )}

                  {/* Inline New Topic Creator */}
                  {showInlineNewTopic ? (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                      <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                        New Topic Title
                      </label>
                      <input
                        type="text"
                        value={newCustomTopicName}
                        onChange={(e) => setNewCustomTopicName(e.target.value)}
                        maxLength={22}
                        placeholder="e.g. Scuba Adventures..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-blue-500"
                        autoFocus
                      />
                      <label className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                        Description (Optional)
                      </label>
                      <input
                        type="text"
                        value={newCustomTopicDesc}
                        onChange={(e) => setNewCustomTopicDesc(e.target.value)}
                        maxLength={240}
                        placeholder="e.g. Diving trips across coral reefs..."
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-blue-500"
                      />
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowInlineNewTopic(false);
                            setNewCustomTopicName('');
                            setNewCustomTopicDesc('');
                          }}
                          className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleCreateCustomTopicInline}
                          disabled={!newCustomTopicName.trim() || creatingCustomTopic}
                          className="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs"
                        >
                          {creatingCustomTopic ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                          <span>Add Topic & Start Story</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowInlineNewTopic(true);
                        setNewCustomTopicName('');
                        setNewCustomTopicDesc('');
                      }}
                      className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-bold p-1 self-start cursor-pointer hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Create New Custom Topic</span>
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 w-full pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCustomTopicModal(false)}
                  className="flex-1 py-2.5 bg-white border border-[#EFECE7] text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmCustomTopicSelection()}
                  disabled={!selectedCustomTopic || loadingCustomTopics}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-500/10 transition-all cursor-pointer border border-blue-600 disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Start Story</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reusable Photo Gallery Modal Dialog for Story */}
      <Suspense fallback={null}>
      {showPhotoGalleryModal && (
      <MbrPhotoGalleryPanel
        isOpen={showPhotoGalleryModal}
        onClose={() => {
          setShowPhotoGalleryModal(false);
          loadStoryPhotoCounts();
          window.dispatchEvent(new CustomEvent('update-story-editor-content', { detail: { storyId: activeStoryId } }));
        }}
        mbrId={resolvedMbrId}
        categoryCd={resolvedCategoryCd}
        categoryTitle={title ? `Photos: ${title}` : `${topicTitle} Story Photos`}
        subordinateId={activeStoryId || undefined}
        isSandbox={isSandbox}
        maxPhotos={15}
        readOnly={readOnly}
      />
      )}

      {/* AI Voice Narration Modal Dialog for Published Stories */}
      {showAiVoiceModal && (
      <AiVoiceModal
        isOpen={showAiVoiceModal}
        onClose={() => {
          setShowAiVoiceModal(false);
          loadStoryPhotoCounts();
          setStoryAudioRefreshKey((k) => k + 1);
          window.dispatchEvent(
            new CustomEvent('media-updated', {
              detail: { storyId: activeStoryId, mbrId: resolvedMbrId },
            })
          );
        }}
        onAudioGenerated={(media) => {
          setGeneratedStoryAudio(media);
          setStoryAudioRefreshKey((k) => k + 1);
        }}
        storyId={activeStoryId || ''}
        storyTitle={title}
        storyContent={content}
        mbrId={resolvedMbrId}
        categoryCd={resolvedCategoryCd}
        isSandbox={isSandbox}
        onAiVoiceDateUpdated={(aiVoiceDate) => {
          if (!activeStoryId) return;
          setStories((prev) => {
            const updatedList = prev.map((s) =>
              s.mbrStoryId === activeStoryId
                ? { ...s, mbrStoryAiVoiceFlag: true, mbrStoryAiVoiceDate: aiVoiceDate }
                : s
            );
            if (isSandbox) {
              const finalStoryTypeCd =
                topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly'
                  ? 'sbMbrStryFamly'
                  : componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom';
              const sandboxKey = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;
              sessionStorage.setItem(sandboxKey, JSON.stringify(updatedList));
            }
            return updatedList;
          });
        }}
      />
      )}

      {/* Change Story Topic Modal Dialog */}
      <AnimatePresence>
        {showChangeTopicModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
            onClick={() => !changingTopic && setShowChangeTopicModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.18 }}
              className="bg-white border border-[#EFECE7] rounded-3xl max-w-md w-full shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#EFECE7] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-xl bg-amber-100 text-amber-700 border border-amber-200/80">
                    <Edit3 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-serif text-base font-bold text-slate-900">
                      Change Story Topic
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Move &ldquo;{title.trim() || 'Untitled Story'}&rdquo; to another topic
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={changingTopic}
                  onClick={() => setShowChangeTopicModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer disabled:opacity-40"
                  aria-label="Close change topic dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Select New Topic Category
                  </label>
                  <select
                    value={selectedNewTopicId}
                    onChange={(e) => {
                      setSelectedNewTopicId(e.target.value);
                      if (changeTopicError) setChangeTopicError(null);
                    }}
                    disabled={changingTopic}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 focus:bg-white transition-all cursor-pointer"
                  >
                    {availableTopicOptions.map((opt) => (
                      <option key={opt.topicId} value={opt.topicId}>
                        {opt.topicFullName}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">
                  Your current edits will be saved under the new topic, and you&apos;ll be taken directly to that topic with this story open in edit mode.
                </p>

                {changeTopicError && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{changeTopicError}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={changingTopic}
                    onClick={() => setShowChangeTopicModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={
                      changingTopic ||
                      !selectedNewTopicId ||
                      selectedNewTopicId === (activeStory?.topicId || resolvedTopicId)
                    }
                    onClick={handleConfirmChangeTopic}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {changingTopic ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>{changingTopic ? 'Moving & Saving...' : 'Save & Move Story'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* No Voice Credits Modal Dialog */}
      {showNoVoiceCreditsModal && (
      <NoVoiceCreditsModal
        isOpen={showNoVoiceCreditsModal}
        onClose={() => setShowNoVoiceCreditsModal(false)}
        storyTitle={title}
      />
      )}

      {/* No AI Image Credits Modal Dialog */}
      {showNoImageCreditsModal && (
      <NoImageCreditsModal
        isOpen={showNoImageCreditsModal}
        onClose={() => setShowNoImageCreditsModal(false)}
        storyTitle={title}
      />
      )}

      {/* AI Photo Generation Unavailable Dialog */}
      <AnimatePresence>
        {showAiPhotoUnavailableModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div
              className="fixed inset-0"
              onClick={() => setShowAiPhotoUnavailableModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-md bg-white rounded-3xl border border-[#EFECE7] shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-5 bg-gradient-to-r from-amber-50 via-orange-50/60 to-white border-b border-[#EFECE7] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-slate-900">
                      Feature Currently Unavailable
                    </h3>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-amber-700 font-semibold">
                      AI Photo Generation
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAiPhotoUnavailableModal(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-6 py-5 space-y-3 text-sm text-slate-600 leading-relaxed">
                <p>
                  The <strong className="text-slate-800">AI Photo Generation</strong> feature is currently unavailable.
                </p>
                <p className="text-xs text-slate-500">
                  You can still select existing photos from your gallery or upload new photographs directly for this story. Please check back later!
                </p>
              </div>

              <div className="px-6 py-4 bg-slate-50/70 border-t border-[#EFECE7] flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowAiPhotoUnavailableModal(false)}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* AI Photo Generation Studio Modal Dialog */}
      {showAiPhotoModal && (
      <AiPhotoGeneratorModal
        isOpen={showAiPhotoModal}
        onClose={() => setShowAiPhotoModal(false)}
        storyId={activeStoryId || ''}
        storyTitle={title || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryTitle || 'Untitled Story'}
        storyContent={content || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryText || ''}
        mbrId={resolvedMbrId}
        categoryCd={resolvedCategoryCd}
        isSandbox={isSandbox}
        onAiImageDateUpdated={(aiImageDate) => {
          if (!activeStoryId) return;
          setStories((prev) => {
            const updatedList = prev.map((s) =>
              s.mbrStoryId === activeStoryId ? { ...s, mbrStoryAiImageDate: aiImageDate } : s
            );
            if (isSandbox) {
              const finalStoryTypeCd =
                topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly'
                  ? 'sbMbrStryFamly'
                  : componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom';
              const sandboxKey = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;
              sessionStorage.setItem(sandboxKey, JSON.stringify(updatedList));
            }
            return updatedList;
          });
        }}
        onPhotosSaved={(savedMedia) => {
          if (savedMedia.length === 0) return;
          setAvailableStoryPhotos((prev) => [...savedMedia, ...prev]);
          if (activeStoryId) {
            setStoryPhotosCountMap((prev) => ({
              ...prev,
              [activeStoryId]: (prev[activeStoryId] || 0) + savedMedia.length,
            }));
          }
          if (!headerPhotoUrl && savedMedia[0]?.mbrMediaPath) {
            setHeaderPhotoUrl(savedMedia[0].mbrMediaPath);
            if (!headerPhotoCaption && savedMedia[0].mbrMediaDescription) {
              setHeaderPhotoCaption(savedMedia[0].mbrMediaDescription);
            }
          }
          loadStoryPhotoCounts();
          setSuccessMsg(`Saved ${savedMedia.length} AI-generated photo${savedMedia.length === 1 ? '' : 's'} to your story!`);
        }}
      />
      )}

      {/* Notify a Connection about Published Story Modal */}
      {showNotifyConnectionModal && (
        <NotifyConnectionModal
          isOpen={showNotifyConnectionModal}
          onClose={() => setShowNotifyConnectionModal(false)}
          isSandbox={isSandbox}
          mbrId={resolvedMbrId || undefined}
          senderName={authorName}
          storyId={activeStoryId}
          storyTitle={title || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryTitle || 'Untitled Story'}
          storyTopic={stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryTopicName || topicTitle || undefined}
          storyContent={content || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryText || ''}
        />
      )}

      {/* Invite / Share Published Story via Email Modal */}
      {showShareEmailModal && (
        <ShareStoryEmailModal
          isOpen={showShareEmailModal}
          onClose={() => setShowShareEmailModal(false)}
          isSandbox={isSandbox}
          mbrId={resolvedMbrId || undefined}
          senderName={authorName}
          storyId={activeStoryId}
          storyTitle={title || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryTitle || 'Untitled Story'}
          storyTopic={stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryTopicName || topicTitle || undefined}
          storyContent={content || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryText || ''}
        />
      )}

      {/* Story Print to PDF Customization & Page Size Modal */}
      {showPdfModal && (
      <StoryPdfPrintModal
        isOpen={showPdfModal}
        onClose={() => setShowPdfModal(false)}
        mbrId={resolvedMbrId || undefined}
        storyId={activeStoryId || undefined}
        storyTitle={title || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryTitle || 'Untitled Story'}
        storyContent={content || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryText || ''}
        topicTitle={stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryTopicName || topicTitle || 'Story'}
        authorName={authorName}
        authorLocation={authorLocation}
        publishedDate={stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryPublishedDate || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryCreatedAt}
        status={status}
        isSandbox={isSandbox}
        storyLayout={storyLayout}
        headerPhotoUrl={headerPhotoUrl ? resolveMediaUrl(headerPhotoUrl) : undefined}
        headerPhotoCaption={headerPhotoCaption || undefined}
        storyPhotos={[...storyGalleryPhotos]
          .sort((a, b) => {
            const ao = a.mbrMediaSortOrder ?? Number.MAX_SAFE_INTEGER;
            const bo = b.mbrMediaSortOrder ?? Number.MAX_SAFE_INTEGER;
            if (ao !== bo) return ao - bo;
            const at = a.mbrMediaCreatedAt ? new Date(a.mbrMediaCreatedAt).getTime() : 0;
            const bt = b.mbrMediaCreatedAt ? new Date(b.mbrMediaCreatedAt).getTime() : 0;
            return at - bt;
          })
          .map((m) => ({
            url: resolveMediaUrl(m.mbrMediaPath),
            caption:
              m.mbrMediaDescription &&
              m.mbrMediaDescription.trim().toLowerCase() !== 'enter a description'
                ? m.mbrMediaDescription.trim()
                : undefined,
          }))}
        onPrintDateUpdated={(printDate) => {
          if (!activeStoryId) return;
          setStories((prev) => {
            const updatedList = prev.map((s) =>
              s.mbrStoryId === activeStoryId ? { ...s, mbrStoryPrintDate: printDate } : s
            );
            if (isSandbox) {
              const finalStoryTypeCd =
                topicId === 'family' || componentName === 'sbMbrStryFamilyMember' || componentName === 'sbMbrStryFamly'
                  ? 'sbMbrStryFamly'
                  : componentName || componentNameMap[topicId?.toLowerCase()] || topicId || 'sbMbrStryCustom';
              const sandboxKey = `sandbox_stories_${finalStoryTypeCd}_${subordinateId || 'all'}`;
              sessionStorage.setItem(sandboxKey, JSON.stringify(updatedList));
            }
            return updatedList;
          });
        }}
        onSuccess={(msg) => setSuccessMsg(msg)}
        onError={(err) => setError(err)}
      />
      )}

      {/* Credits Exhausted Dialog Message Box */}
      {showExhaustedCreditsModal && (
      <ExhaustedCreditsModal
        isOpen={showExhaustedCreditsModal}
        onClose={() => setShowExhaustedCreditsModal(false)}
        actionAttempted={exhaustedActionAttempted}
      />
      )}

      {/* Story Group Privacy Settings Modal Dialog */}
      {showStoryPrivacyModal && (
      <MbrStoryPrivacyModal
        isOpen={showStoryPrivacyModal}
        onClose={() => setShowStoryPrivacyModal(false)}
        storyId={activeStoryId || ''}
        storyTitle={title || stories.find((s) => s.mbrStoryId === activeStoryId)?.mbrStoryTitle || `${topicTitle} Story`}
        mbrId={resolvedMbrId}
        isSandbox={isSandbox}
        onSaved={() => {
          setSuccessMsg('Story group privacy settings updated successfully.');
        }}
      />
      )}

      {/* Spark Question Selection Modal Dialog */}
      {showSparkModal && (
      <SparkQuestionModal
        isOpen={showSparkModal}
        onClose={() => setShowSparkModal(false)}
        onSelectQuestion={handleSelectSparkQuestion}
      />
      )}

      {showPhotoCropModal && (
      <StoryPhotoCropModal
        isOpen={showPhotoCropModal}
        imageSrc={cropSourceUrl}
        initialAspect={headerPhotoStyle === 'split' ? '4:3' : '16:9'}
        initialBgColor={headerPhotoBgColor}
        saving={savingCroppedPhoto}
        onCropComplete={handleCroppedStoryPhotoComplete}
        onCancel={() => !savingCroppedPhoto && setShowPhotoCropModal(false)}
      />
      )}
      </Suspense>

      {/* Hidden file input for story header photo upload */}
      <input
        type="file"
        ref={headerPhotoInputRef}
        onChange={handleHeaderPhotoFileSelected}
        accept="image/*"
        className="hidden"
      />

      {/* Story Header Photo Selector Modal */}
      <AnimatePresence>
        {showPhotoSelectorModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="absolute inset-0 cursor-default" onClick={() => setShowPhotoSelectorModal(false)} />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white border border-slate-100 rounded-3xl shadow-2xl max-w-2xl w-full z-10 p-5 sm:p-6 flex flex-col gap-4 relative overflow-hidden max-h-[90vh]"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200/70 text-amber-600 flex items-center justify-center shrink-0">
                    <Newspaper className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-slate-850">
                      Choose Story Header Photo
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Select a photo from your story gallery or upload an image to style the story header.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPhotoSelectorModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-5 pr-1 scrollbar-thin max-h-[60vh]">
                {/* Section 1: Upload Custom Photo */}
                <div className="flex flex-col gap-2">
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                    Upload from Device
                  </span>
                  <button
                    type="button"
                    disabled={uploadingHeaderPhoto}
                    onClick={() => headerPhotoInputRef.current?.click()}
                    className="w-full flex items-center justify-center gap-2 p-3.5 border-2 border-dashed border-blue-200 hover:border-blue-400 bg-blue-50/40 hover:bg-blue-50 rounded-2xl cursor-pointer transition-colors text-center group disabled:opacity-60"
                  >
                    {uploadingHeaderPhoto ? (
                      <>
                        <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                        <span className="text-xs font-bold text-blue-700">
                          Uploading and associating photo with story gallery...
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
                        <span className="text-xs font-bold text-blue-700">
                          Upload an Image from Your Computer
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {/* Section 2: Photos Associated with this Story via Photo Gallery */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                      Story Gallery Photos ({storyGalleryPhotos.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPhotoSelectorModal(false);
                        setShowPhotoGalleryModal(true);
                      }}
                      className="text-[11px] font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Images className="w-3.5 h-3.5" />
                      <span>Open Photo Gallery</span>
                    </button>
                  </div>

                  {storyGalleryPhotos.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {storyGalleryPhotos.map((photo, pIdx) => {
                        const url = photo.mbrMediaUrl || photo.mbrMediaPath || '';
                        const isSelected = headerPhotoUrl === url;
                        return (
                          <div
                            key={photo.mbrMediaId || pIdx}
                            onClick={() => {
                              setHeaderPhotoUrl(url);
                              setStoryLayout('news_header');
                              if (photo.mbrMediaDesc && !headerPhotoCaption) {
                                setHeaderPhotoCaption(photo.mbrMediaDesc);
                              }
                              setShowPhotoSelectorModal(false);
                            }}
                            className={`group relative rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                              isSelected
                                ? 'border-amber-500 shadow-md ring-2 ring-amber-500/30'
                                : 'border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            <img
                              src={resolveMediaUrl(url)}
                              alt={photo.mbrMediaDesc || 'Story photo'}
                              className="w-full h-24 object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 p-1 bg-amber-500 text-white rounded-full">
                                <Check className="w-3 h-3" />
                              </div>
                            )}
                            {photo.mbrMediaDesc && (
                              <div className="absolute bottom-0 inset-x-0 bg-black/60 backdrop-blur-2xs p-1 text-[10px] text-white truncate px-1.5">
                                {photo.mbrMediaDesc}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs text-slate-500">
                      <div className="flex items-center gap-2">
                        <Images className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>No photos associated with this story yet.</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPhotoSelectorModal(false);
                          setShowPhotoGalleryModal(true);
                        }}
                        className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                      >
                        Add to Gallery
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPhotoSelectorModal(false)}
                  className="px-4 py-2 bg-white border border-[#EFECE7] text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Close
                </button>
                {headerPhotoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderPhotoUrl('');
                      setShowPhotoSelectorModal(false);
                    }}
                    className="px-3 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                  >
                    Remove Current Photo
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating StoryMate AI ChatBot (appears whenever StoryEditorPanel is in edit mode) */}
      {isEditing && !readOnly && (() => {
        const normalizedTopic = (topicId || topicTitle || '').toLowerCase();
        const isOtherOrCustom =
          normalizedTopic === 'other' ||
          normalizedTopic === 'custom' ||
          componentName === 'sbMbrStryCustom' ||
          Boolean(activeStory?.mbrCustomTopicId);
        const compName = (subordinateId || activeStory?.mbrCustomTopicId || componentName === 'sbMbrStryFamilyMember')
          ? (normalizedTopic === 'family'
              ? 'sbMbrStryFamilyMember'
              : (componentName || componentNameMap[normalizedTopic] || 'sbMbrStryCustom'))
          : (componentName ||
              componentNameMap[normalizedTopic] ||
              (matchedTopic?.topicName ? componentNameMap[matchedTopic.topicName.toLowerCase()] : undefined) ||
              'sbMbrStryFamly');
        const intentToUse =
          activeStory?.chIntentId ||
          activeIntentId ||
          resolvedChIntentId ||
          chIntentId ||
          (normalizedTopic ? DEFAULT_TOPIC_LOOKUP[normalizedTopic]?.chIntentId : undefined);
        const targetCustomId = activeStory?.mbrCustomTopicId || activeStory?.mbrStorySubordinateId || subordinateId;
        const matchedCustom =
          customTopics.find(
            (t) =>
              (targetCustomId && (t.topicCustomId === targetCustomId || t.mbrCustomTopicId === targetCustomId)) ||
              (activeStory?.mbrStoryTopicName &&
                (t.topicCustomName === activeStory.mbrStoryTopicName || t.mbrCustomTopicName === activeStory.mbrStoryTopicName)) ||
              (subordinateName &&
                (t.topicCustomName === subordinateName || t.mbrCustomTopicName === subordinateName))
          ) || (isOtherOrCustom ? selectedCustomTopic : null);
        const customName =
          matchedCustom?.topicCustomName ||
          matchedCustom?.mbrCustomTopicName ||
          activeStory?.mbrStoryTopicName ||
          (isOtherOrCustom ? (subordinateName || title) : undefined);
        const customDesc =
          matchedCustom?.topicCustomTopicDesc ||
          matchedCustom?.mbrCustomTopicDesc ||
          (matchedCustom as any)?.topicCustomTipicDesc;
        const finalCustomId = matchedCustom?.topicCustomId || matchedCustom?.mbrCustomTopicId || targetCustomId;

        return (
          <Suspense fallback={null}>
            <StoryMateChatbotDrawer
              isEditing={isEditing && !readOnly}
              sessionKey={`chatbot_${intentToUse || 'default'}_${activeStoryId || 'new'}_${compName}`}
              memberName="Eleanor"
              componentName={compName}
              topicId={resolvedTopicId || topicId}
              storyTitle={title}
              storyContent={content}
              mbrStoryThreadID={activeThreadId}
              chIntentId={intentToUse}
              topicCustomName={customName}
              topicCustomTopicDesc={customDesc}
              topicCustomId={finalCustomId}
              subordinateId={subordinateId || finalCustomId}
              onOpen={() => {
                logStoryEditorEvent(
                  'STORY_STORYMATE_OPEN',
                  `Member opened StoryMate AI ChatBot for '${title || topicTitle}'`
                );
              }}
            />
          </Suspense>
        );
      })()}

      <AdminComponentTag name="StoryEditorPanel" />
    </div>
  );
}
