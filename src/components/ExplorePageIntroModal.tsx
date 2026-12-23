/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Compass,
  Home,
  BookOpen,
  Images,
  BookText,
  Users,
  BookMarked,
  X,
  Navigation
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export const EXPLORE_INTRO_STORAGE_KEY = 'sb_explore_page_intro';

interface PageIntroConfig {
  id: string;
  matchTabs: string[];
  title: string;
  subtitle: string;
  purpose: string;
  accentGradient: string;
  iconBg: string;
  iconColor: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const PAGE_INTRO_MAP: Record<string, PageIntroConfig> = {
  home: {
    id: 'home',
    matchTabs: ['mbrHomePage', 'mbrHome'],
    title: 'Welcome to Home',
    subtitle: 'Your personal BackStory home base',
    purpose:
      'Home brings together your daily story sparks, helpful onboarding tips, and quick updates in one place so you always have an easy starting point whenever you sign in.',
    accentGradient: 'from-[#0F1B35] via-slate-700 to-blue-600',
    iconBg: 'bg-slate-100 dark:bg-slate-800',
    iconColor: 'text-[#0F1B35] dark:text-slate-100',
    Icon: Home,
  },
  author: {
    id: 'author',
    matchTabs: ['mbrAuthorPage', 'sbMbrAuthorPage'],
    title: 'Welcome to Author',
    subtitle: 'Build, write, and manage your life stories',
    purpose:
      'This is your creative studio for capturing memories across life topics, collaborating with your StoryMate AI co-writer, adding photos or voice narration, and publishing chapters whenever you are ready.',
    accentGradient: 'from-[#0F1B35] via-blue-700 to-indigo-600',
    iconBg: 'bg-blue-50 dark:bg-blue-950/60',
    iconColor: 'text-blue-600 dark:text-blue-400',
    Icon: BookOpen,
  },
  photos: {
    id: 'photos',
    matchTabs: ['mbrPhotoBook', 'sbMbrPhotoBook', 'photoBook'],
    title: 'Welcome to Photos',
    subtitle: 'Organize albums & visual memories',
    purpose:
      'Use Photos to upload cherished pictures, arrange them into themed Photo Book albums with captions, and control which of your trusted circles can view each album.',
    accentGradient: 'from-[#0F1B35] via-sky-700 to-blue-500',
    iconBg: 'bg-sky-50 dark:bg-sky-950/60',
    iconColor: 'text-sky-600 dark:text-sky-400',
    Icon: Images,
  },
  book: {
    id: 'book',
    matchTabs: ['mbrStoryBookGenerator', 'sbMbrStoryBookGenerator'],
    title: 'Welcome to Book Studio',
    subtitle: 'Turn your published stories into a printed keepsake',
    purpose:
      'Book Studio lets you compile your published stories, photos, and Info Cards into a custom hardcover or paperback book, preview the layout live, and order printed copies for family and future generations.',
    accentGradient: 'from-[#0F1B35] via-amber-700 to-amber-500',
    iconBg: 'bg-amber-50 dark:bg-amber-950/60',
    iconColor: 'text-amber-700 dark:text-amber-400',
    Icon: BookText,
  },
  connections: {
    id: 'connections',
    matchTabs: ['mbrConnections', 'mbrConnectionPage'],
    title: 'Welcome to Connections',
    subtitle: 'Invite family & friends into trusted circles',
    purpose:
      'Here you can discover and invite family, friends, and colleagues to BackStory, manage incoming invitations, and organize everyone into privacy groups so you stay in complete control of who reads your stories.',
    accentGradient: 'from-[#0F1B35] via-rose-700 to-pink-500',
    iconBg: 'bg-rose-50 dark:bg-rose-950/60',
    iconColor: 'text-rose-600 dark:text-rose-400',
    Icon: Users,
  },
  stories: {
    id: 'stories',
    matchTabs: ['mbrStoryFeedPage', 'mbrStoryFeed'],
    title: 'Welcome to Stories',
    subtitle: 'Read chapters shared by your circle',
    purpose:
      'Stories is your reading feed for discovering newly published chapters from your connections, leaving likes or thoughtful comments, and catching up on the memories people have shared with you.',
    accentGradient: 'from-[#0F1B35] via-emerald-700 to-teal-500',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    Icon: BookMarked,
  },
};

interface ExplorePageIntroModalProps {
  activeTab: string;
}

export default function ExplorePageIntroModal({ activeTab }: ExplorePageIntroModalProps) {
  const [activeIntro, setActiveIntro] = useState<PageIntroConfig | null>(null);

  useEffect(() => {
    let delayTimer: ReturnType<typeof setTimeout> | null = null;

    const checkAndShowIntro = () => {
      try {
        const raw = sessionStorage.getItem(EXPLORE_INTRO_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const cfg = parsed?.id ? PAGE_INTRO_MAP[parsed.id] : null;
        if (!cfg) {
          sessionStorage.removeItem(EXPLORE_INTRO_STORAGE_KEY);
          return;
        }
        // Only show once the destination page tab is actually active
        if (!cfg.matchTabs.includes(activeTab)) return;

        // Consume immediately so it only appears once per Explore BackStory click
        sessionStorage.removeItem(EXPLORE_INTRO_STORAGE_KEY);

        // Wait briefly after the page displays so the user sees the page first, then fade in
        if (delayTimer) clearTimeout(delayTimer);
        delayTimer = setTimeout(() => {
          setActiveIntro(cfg);
        }, 480);
      } catch {
        try {
          sessionStorage.removeItem(EXPLORE_INTRO_STORAGE_KEY);
        } catch {}
      }
    };

    checkAndShowIntro();
    window.addEventListener('show-explore-page-intro', checkAndShowIntro);
    return () => {
      window.removeEventListener('show-explore-page-intro', checkAndShowIntro);
      if (delayTimer) clearTimeout(delayTimer);
    };
  }, [activeTab]);

  // Dismiss cleanly on Escape key
  useEffect(() => {
    if (!activeIntro) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIntro(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIntro]);

  if (typeof document === 'undefined') return null;

  const IntroIcon = activeIntro?.Icon || Compass;

  return createPortal(
    <AnimatePresence>
      {activeIntro && (
        <motion.div
          key="explore-page-intro-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          onClick={() => setActiveIntro(null)}
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
        >
          <motion.div
            key="explore-page-intro-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="explore-intro-modal-title"
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
          >
            {/* Top Branded Gradient Header */}
            <div className={`relative px-5 py-4 bg-gradient-to-r ${activeIntro.accentGradient} text-white`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-white shadow-xs shrink-0">
                    <IntroIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-sky-200">
                      <Compass className="w-3 h-3" />
                      <span>Explore BackStory</span>
                    </div>
                    <h3
                      id="explore-intro-modal-title"
                      className="font-serif text-lg font-bold text-white leading-tight truncate"
                    >
                      {activeIntro.title}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveIntro(null)}
                  aria-label="Close guide"
                  className="p-1.5 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {activeIntro.subtitle}
                </p>
                <p className="text-sm font-serif text-slate-700 dark:text-slate-200 leading-relaxed">
                  {activeIntro.purpose}
                </p>
              </div>

              {/* Navigation Tip Callout with Mini Home Icon */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Navigation className="w-3.5 h-3.5" />
                </div>
                <p className="text-xs font-serif text-slate-600 dark:text-slate-300 leading-relaxed">
                  When you&apos;re done exploring or working on this page, simply click{' '}
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[#0F1B35] dark:text-white font-sans font-semibold text-[11px] align-baseline shadow-2xs">
                    <Home className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                    <span>Home</span>
                  </span>{' '}
                  or any of the{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">main menu icons</strong> in the navigation bar to move to another part of BackStory.
                </p>
              </div>

              <div className="pt-1 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setActiveIntro(null)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-serif font-bold bg-[#0F1B35] hover:bg-blue-700 text-white shadow-sm transition-colors cursor-pointer"
                >
                  Got It, Let&apos;s Explore
                </button>
              </div>

              <div className="flex justify-center pt-0.5">
                <AdminComponentTag name="ExplorePageIntroModal" />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
