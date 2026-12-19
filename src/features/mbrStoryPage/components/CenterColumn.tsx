import React, { useState, useEffect } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { MemberStory } from '@/src/features/publicPage/constants/memberData';
import MbrProfilePanel from '@/src/components/mbrProfilePanel';
import MbrProfileBriefPanel from '@/src/components/mbrProfileBriefPanel';
import MbrStoryFamilyPanel from '@/src/components/mbrStoryFamilyPanel';
import MbrStoryResidencePanel from '@/src/components/mbrStoryResidencePanel';
import MbrStoryActivityPanel from '@/src/components/mbrStoryActivityPanel';
import MbrStoryAchievementPanel from '@/src/components/mbrStoryAchievementPanel';
import MbrStoryEducationPanel from '@/src/components/mbrStoryEducationPanel';
import MbrStoryEmploymentPanel from '@/src/components/mbrStoryEmploymentPanel';
import MbrStoryRelationshipsPanel from '@/src/components/mbrStoryRelationshipsPanel';
import MbrStoryTripsPanel from '@/src/components/mbrStoryTripsPanel';
import MbrStoryHealthPanel from '@/src/components/mbrStoryHealthPanel';
import MbrStorySpecialEventsPanel from '@/src/components/mbrStorySpecialEventsPanel';
import StoryEditorPanel from '@/src/features/mbrAuthorPage/components/StoryEditorPanel';
import ConnectedMemberStoriesFeed from './ConnectedMemberStoriesFeed';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { taskApi, Topic, matchTopicByName, DEFAULT_TOPIC_LOOKUP } from '@/src/services/api';

interface CenterColumnProps {
  member: MemberStory | any;
  activeSection: string;
  activeContent: string[];
  lockedTopicIds?: string[];
  lockedPanelIds?: string[];
  onClickBack: () => void;
  onClickReadStory?: (storyId: string, authorMbrId: string) => void;
  connectionGrpName?: string;
  isConnected?: boolean;
  assignedGrpId?: string | null;
  viewerMbrId?: string | null;
  storyAuthorMbrId?: string;
  previousTab?: string | null;
  backLabel?: string;
}

const componentNameMap: Record<string, string> = {
  family: 'sbMbrStryFamly',
  relationships: 'sbMbrStryRelationships',
  relationship: 'sbMbrStryRelationships',
  residencies: 'sbMbrStryResidence',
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
  hobbies: 'sbMbrStryActivity',
  activities: 'sbMbrStryActivity',
  achievements: 'sbMbrStryAchievement',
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
  'other': 'sbMbrStryCustom',
  'custom': 'sbMbrStryCustom',
  'journal': 'sbMbrStryJournal',
  'general living': 'sbMbrStryGeneralLiving',
  'general-living': 'sbMbrStryGeneralLiving',
  'event': 'sbMbrStrySpecialEvents',
  sparks: 'mbrStorySpark',
  'question spark': 'mbrStorySpark',
  'question sparks': 'mbrStorySpark',
  spark: 'mbrStorySpark',
};

export default function CenterColumn({
  member,
  activeSection,
  activeContent,
  lockedTopicIds = [],
  lockedPanelIds = [],
  onClickBack,
  onClickReadStory,
  connectionGrpName,
  isConnected,
  assignedGrpId,
  viewerMbrId,
  storyAuthorMbrId,
  previousTab,
  backLabel
}: CenterColumnProps) {
  const [dbTopics, setDbTopics] = useState<Topic[]>([]);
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
        console.warn("Could not load topics in mbrStoryPage CenterColumn:", err);
      }
    };
    fetchTopics();
    return () => { isMounted = false; };
  }, []);

  // Normalize topic name
  const safeActiveSection = typeof activeSection === 'string' ? activeSection : 'Profile';
  const topicId = safeActiveSection.toLowerCase();

  const matchedTopic = matchTopicByName(safeActiveSection, dbTopics);
  const currentTopicId = matchedTopic?.topicId || DEFAULT_TOPIC_LOOKUP[topicId]?.topicId || topicId;
  const currentChIntentId = matchedTopic?.chIntentId || DEFAULT_TOPIC_LOOKUP[topicId]?.chIntentId;
  const currentTopicTitle = matchedTopic?.topicFullName || matchedTopic?.topicName || safeActiveSection;

  const effectiveMemberId = storyAuthorMbrId || member?.mbrId || member?.id || '';

  // Reset subordinate filter when active section changes
  useEffect(() => {
    setSubordinateId(null);
    setSubordinateName(undefined);
  }, [activeSection]);

  // Listen for custom navigation events triggered from subordinate rows inside panels
  useEffect(() => {
    const handleOpenStories = (e: Event) => {
      const customEvent = e as CustomEvent<{ topicId?: string; subordinateId?: string; subordinateName?: string }>;
      if (customEvent.detail) {
        if (customEvent.detail.subordinateId) {
          setSubordinateId(customEvent.detail.subordinateId);
        } else {
          setSubordinateId(null);
        }
        if (customEvent.detail.subordinateName) {
          setSubordinateName(customEvent.detail.subordinateName);
        } else {
          setSubordinateName(undefined);
        }
        // Smoothly scroll down to the story editor panel container
        setTimeout(() => {
          const el = document.getElementById('story-editor-panel');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100);
      }
    };

    window.addEventListener('open-story-editor', handleOpenStories);
    window.addEventListener('open-topic-stories', handleOpenStories);
    return () => {
      window.removeEventListener('open-story-editor', handleOpenStories);
      window.removeEventListener('open-topic-stories', handleOpenStories);
    };
  }, [activeSection]);

  const isOwner = Boolean(
    viewerMbrId &&
    (
      (effectiveMemberId && viewerMbrId.toLowerCase() === effectiveMemberId.toLowerCase()) ||
      (storyAuthorMbrId && viewerMbrId.toLowerCase() === storyAuthorMbrId.toLowerCase())
    )
  );
  const isReadOnly = !isOwner;

  const panelLocks = (lockedPanelIds && lockedPanelIds.length > 0) ? lockedPanelIds : (lockedTopicIds || []);
  const isPanelLocked = isReadOnly && (
    panelLocks.some((lid) => 
      typeof lid === 'string' && (
        lid.toLowerCase() === topicId ||
        lid.toLowerCase() === currentTopicId.toLowerCase() ||
        lid.toLowerCase() === safeActiveSection.toLowerCase() ||
        (matchedTopic?.topicName && lid.toLowerCase() === matchedTopic.topicName.toLowerCase()) ||
        (matchedTopic?.topicFullName && lid.toLowerCase() === matchedTopic.topicFullName.toLowerCase())
      )
    )
  );

  // Any non-Profile topic picked on the Topic Index should show its associated StoryEditorPanel
  const isStandardTopic = topicId !== 'profile';

  const isFromConnections = previousTab === 'mbrConnectionPage' || previousTab === 'mbrConnections';
  const isFromStoriesFeed = previousTab === 'mbrStoryFeedPage' || previousTab === 'sbStoryFeed';
  const backButtonText = backLabel || (
    isFromConnections
      ? 'Back to Connections'
      : isFromStoriesFeed
      ? 'Back to Stories'
      : 'Back to Members'
  );

  return (
    <div className="flex-1 min-w-0 flex flex-col gap-6 relative">
      {/* Top Header / Back Action (Desktop only, mobile has it at the top of the feature) */}
      {onClickBack && (
        <div className="hidden lg:flex items-center">
          <button
            type="button"
            onClick={onClickBack}
            className="group inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus:outline-none cursor-pointer"
          >
            <div className="w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs group-hover:border-blue-300 dark:group-hover:border-blue-600 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/40 transition-all">
              <ArrowLeft className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
            </div>
            <span>{backButtonText}</span>
          </button>
        </div>
      )}

      {/* --- PROFILE SUMMARY CARD --- */}
      {topicId === 'profile' ? (
        <>
          <MbrProfilePanel
            key={`profile-panel-${effectiveMemberId}`}
            memberId={effectiveMemberId}
            profile={member}
            isSandbox={false}
            readOnly={isReadOnly}
            defaultCollapseIntro={!isOwner}
            defaultCollapseDetails={!isOwner}
            ignoreCollapseStorage={!isOwner}
            clampIntroduction={false}
            connectionGrpName={connectionGrpName}
            isConnected={isConnected}
            assignedGrpId={assignedGrpId}
            viewerMbrId={viewerMbrId}
            showConnectButton={false}
            showReadStoryButton={false}
          />

          {/* Connected Member's Recent Unread Published Stories Feed (5 at a time with infinite scroll) */}
          {!isOwner && effectiveMemberId && (
            <ConnectedMemberStoriesFeed
              authorMbrId={effectiveMemberId}
              authorProfile={member}
              viewerMbrId={viewerMbrId}
              connectionGrpName={connectionGrpName}
              isConnected={isConnected}
              onClickReadStory={onClickReadStory}
            />
          )}
        </>
      ) : (
        <MbrProfileBriefPanel
          memberId={effectiveMemberId}
          profile={member}
          isSandbox={false}
          readOnly={isReadOnly}
          connectionGrpName={connectionGrpName}
          isConnected={isConnected}
          viewerMbrId={viewerMbrId}
        />
      )}

      {/* --- TOPIC DIRECTORY PANEL (Protected by Story Panel Privacy) --- */}
      {!isPanelLocked && (
        <>
          {/* --- FAMILY DIRECTORY PANEL --- */}
          {(topicId === 'family') && (
            <MbrStoryFamilyPanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}

          {/* --- RELATIONSHIPS PANEL --- */}
          {(topicId === 'relationships' || topicId === 'relationship') && (
            <MbrStoryRelationshipsPanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}

          {/* --- RESIDENCES PANEL --- */}
          {(topicId === 'residencies') && (
            <MbrStoryResidencePanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}

          {/* --- TRIPS & VACATIONS PANEL --- */}
          {(topicId === 'trips' || topicId === 'vacations' || topicId === 'trips and vacations' || topicId === 'trips & vacations' || currentTopicId === '5cd2052b-28fc-434f-9ce4-4358ff944576') && (
            <MbrStoryTripsPanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}

          {/* --- HEALTH & WELLNESS PANEL --- */}
          {(topicId === 'health' || topicId === 'wellness' || topicId === 'health and wellness' || topicId === 'health & wellness' || currentTopicId === '273184ab-e09d-49ef-b416-3fc3ba0a8161') && (
            <MbrStoryHealthPanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}

          {/* --- SPECIAL EVENTS & MILESTONES PANEL --- */}
          {(topicId === 'special events' || topicId === 'special event' || topicId === 'specialevents' || topicId === 'special-events' || topicId === 'milestones' || topicId === 'celebrations' || currentTopicId === '223c07b1-a7b0-4ed2-91fb-0bf4da9ba4ff') && (
            <MbrStorySpecialEventsPanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}

          {/* --- ACTIVITIES & HOBBIES PANEL --- */}
          {(topicId === 'hobbies' || topicId === 'activities') && (
            <MbrStoryActivityPanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}

          {/* --- ACHIEVEMENTS & RECOGNITION PANEL --- */}
          {(topicId === 'achievements') && (
            <MbrStoryAchievementPanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}

          {/* --- EDUCATION & ACADEMIC HISTORY PANEL --- */}
          {(topicId === 'education') && (
            <MbrStoryEducationPanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}

          {/* --- EMPLOYMENT & PROFESSIONAL HISTORY PANEL --- */}
          {(topicId === 'employment') && (
            <MbrStoryEmploymentPanel
              memberId={effectiveMemberId}
              topicId={currentTopicId}
              chIntentId={currentChIntentId}
              isSandbox={false}
              readOnly={isReadOnly}
            />
          )}
        </>
      )}


      {/* --- MEMBER STORIES VIEW PANEL (Always unlocked by default for standard topics) --- */}
      {isStandardTopic && (
        <div id="story-editor-panel">
          <StoryEditorPanel
            topicId={currentTopicId}
            chIntentId={currentChIntentId}
            topicTitle={currentTopicTitle}
            componentName={componentNameMap[topicId] || `sbMbrStry${safeActiveSection}`}
            subordinateId={subordinateId || undefined}
            subordinateName={subordinateName}
            memberId={effectiveMemberId}
            viewerMbrId={viewerMbrId}
            readOnly={isReadOnly}
            isSandbox={false}
            onClose={() => {
              setSubordinateId(null);
              setSubordinateName(undefined);
            }}
          />
        </div>
      )}

      <AdminComponentTag name="CenterColumn" />
    </div>
  );
}
