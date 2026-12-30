import React, { useState, useEffect, lazy, Suspense } from 'react';
import LeftColumn from './LeftColumn';
import CenterColumn from './CenterColumn';
import RightColumn from './RightColumn';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { useCoachMarks, CoachTourTriggerButton } from '@/src/features/coachMarks';

const MbrEarlyAdopter = lazy(() => import('@/src/components/mbrEarlyAdopter'));

interface SbMbrHomePageFeatureProps {
  onClickReadStory?: (memberId: string) => void;
  onClickReadFeedStory?: (storyId: string, authorMbrId: string) => void;
  onClickAuthorPage?: (initialPrompt?: string, section?: string, trivia?: any) => void;
  onNavigate?: (tab: string) => void;
}

export default function SbMbrHomePageFeature({ onClickReadStory, onClickReadFeedStory, onClickAuthorPage, onNavigate }: SbMbrHomePageFeatureProps) {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );
  const [showEarlyAdopterModal, setShowEarlyAdopterModal] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const [earlyAdopterMode, setEarlyAdopterMode] = useState<'welcome' | 'badge'>('badge');
  const [memberFirstName, setMemberFirstName] = useState<string>('');
  const { requestAutoTour } = useCoachMarks();

  useEffect(() => {
    let pendingWelcome = false;
    try {
      pendingWelcome = sessionStorage.getItem('sb_show_early_adopter_welcome') === 'true';
    } catch {}
    return requestAutoTour('home_tour', {
      delayMs: 900,
      blocked: showEarlyAdopterModal || pendingWelcome
    });
  }, [requestAutoTour, showEarlyAdopterModal]);

  useEffect(() => {
    try {
      const mbrStr = sessionStorage.getItem('sb_current_mbr');
      if (mbrStr) {
        const parsed = JSON.parse(mbrStr);
        if (parsed?.mbrFirstName) setMemberFirstName(parsed.mbrFirstName);
      }
    } catch {}

    // Pop up the Early Adopter welcome dialog automatically right after member registration.
    // Remove the sessionStorage flag ONLY inside the timer callback so React StrictMode's
    // mount -> unmount -> remount cycle in dev doesn't consume the flag before the modal opens.
    try {
      const shouldShowWelcome = sessionStorage.getItem('sb_show_early_adopter_welcome') === 'true';
      if (shouldShowWelcome) {
        const timer = window.setTimeout(() => {
          try {
            sessionStorage.removeItem('sb_show_early_adopter_welcome');
          } catch {}
          setEarlyAdopterMode('welcome');
          setShowEarlyAdopterModal(true);
        }, 400);
        return () => window.clearTimeout(timer);
      }
    } catch {}
  }, []);

  const handleOpenFromBadge = () => {
    setEarlyAdopterMode('badge');
    setShowEarlyAdopterModal(true);
  };

  return (
    <div className="w-full relative">
      {/* Mobile Page Tour (< lg) */}
      <div className="lg:hidden max-w-7xl w-full mx-auto mb-4 flex items-center justify-end">
        <CoachTourTriggerButton tourId="home_tour" label="Home Tour" />
      </div>

      {/* 3-Column Responsive Grid Structure */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl w-full mx-auto items-start">
        
        {/* Left Column Section (mounted ONLY on desktop so mobile doesn't duplicate API calls) */}
        {isDesktop && (
          <div className="lg:col-span-3">
            <LeftColumn
              onClickAuthorPage={onClickAuthorPage}
              onClickReadStory={onClickReadStory}
              onOpenEarlyAdopter={handleOpenFromBadge}
            />
          </div>
        )}

        {/* Center Column Section */}
        <div className="lg:col-span-6 p-1 lg:p-0 rounded-3xl">
          <CenterColumn
            isDesktop={isDesktop}
            onClickReadStory={onClickReadStory}
            onClickReadFeedStory={onClickReadFeedStory}
            onClickAuthorPage={onClickAuthorPage}
            onNavigate={onNavigate}
          />
        </div>


        {/* Right Column Section: Recommended publishing sponsors, help center, and legal footer links */}
        <div className="lg:col-span-3">
          <RightColumn isDesktop={isDesktop} onNavigate={onNavigate} />
        </div>

      </div>

      {/* Founding Early Adopter Dialog (lazy-loaded & only mounted when open) */}
      {showEarlyAdopterModal && (
        <Suspense fallback={null}>
          <MbrEarlyAdopter
            isOpen={showEarlyAdopterModal}
            onClose={() => setShowEarlyAdopterModal(false)}
            mode={earlyAdopterMode}
            memberFirstName={memberFirstName}
            onStartWriting={() => onClickAuthorPage?.()}
            onViewAccount={() => {
              if (onNavigate) {
                onNavigate('mbrAccountPage');
              } else {
                window.dispatchEvent(new CustomEvent('open-member-account'));
              }
            }}
          />
        </Suspense>
      )}

      <AdminComponentTag name="SbMbrHomePageFeature" />
    </div>
  );
}

