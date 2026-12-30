import React, { lazy, Suspense } from 'react';
import SbHeroWelcomeCard from './SbHeroWelcomeCard';
import SbGettingStartedCard from './SbGettingStartedCard';
import SiteNavigationIntro from './SiteNavigationIntro';
import SbRecentStoriesCard from './SbRecentStoriesCard';
import SbPersonalTriviaCard from './SbPersonalTriviaCard';
import RecentConnectedMemberStoriesCard from './RecentConnectedMemberStoriesCard';
import SbEasyStoryWritingCard from './SbEasyStoryWritingCard';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { DynamicPanelSlot } from '@/src/components/DynamicPanelSlot';
import { useHomePageCardConfigs } from '@/src/hooks/useHomePageCardConfigs';

const SbRememberWhenCard = lazy(() => import('./SbRememberWhenCard'));

interface CenterColumnProps {
  isDesktop?: boolean;
  onClickReadStory?: (memberId: string) => void;
  onClickReadFeedStory?: (storyId: string, authorMbrId: string) => void;
  onClickAuthorPage?: (initialPrompt?: string, section?: string, trivia?: any) => void;
  onNavigate?: (tab: string) => void;
}

export default function CenterColumn({ isDesktop = true, onClickReadStory, onClickReadFeedStory, onClickAuthorPage, onNavigate }: CenterColumnProps) {
  const {
    isGettingStartedCardEnabled,
    isPersonalTriviaCardEnabled,
    isRememberWhenCardEnabled
  } = useHomePageCardConfigs();

  return (
    <div className="space-y-6 flex flex-col relative">
      <div data-coach-mark="home-welcome-card">
        <SbHeroWelcomeCard />
      </div>
      <DynamicPanelSlot location="MBR_HOME_BELOW_WELCOME" />
      {isGettingStartedCardEnabled && (
        <div data-coach-mark="home-getting-started">
          <SbGettingStartedCard onNavigate={onNavigate} onClickAuthorPage={onClickAuthorPage} />
        </div>
      )}
      <div data-coach-mark="home-nav-intro">
        <SiteNavigationIntro onNavigate={onNavigate} onClickAuthorPage={onClickAuthorPage} />
      </div>
      <div data-coach-mark="home-recent-stories">
        <SbRecentStoriesCard onNavigate={onNavigate} onClickAuthorPage={onClickAuthorPage} />
      </div>
      {isPersonalTriviaCardEnabled && (
        <div data-coach-mark="home-daily-sparks">
          <SbPersonalTriviaCard onClickAuthorPage={onClickAuthorPage} />
        </div>
      )}
      <div data-coach-mark="home-connected-stories">
        <RecentConnectedMemberStoriesCard
          onClickReadFeedStory={onClickReadFeedStory}
          onClickReadStory={onClickReadStory}
          onNavigate={onNavigate}
        />
      </div>
      {isRememberWhenCardEnabled && (
        <Suspense fallback={<div className="h-40 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 animate-pulse" />}>
          <SbRememberWhenCard onClickAuthorPage={onClickAuthorPage} />
        </Suspense>
      )}
      
      {/* Easy Story Writing panel mounted ONLY on mobile under the Did You Know panel */}
      {!isDesktop && (
        <div>
          <SbEasyStoryWritingCard onClickAuthorPage={onClickAuthorPage} />
        </div>
      )}

      <AdminComponentTag name="CenterColumn" />
    </div>
  );
}




