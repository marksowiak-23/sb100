/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Compass,
  Home,
  BookOpen,
  Images,
  BookText,
  Users,
  BookMarked,
  MessageSquare,
  User,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Sparkles,
  X
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { EXPLORE_INTRO_STORAGE_KEY } from '@/src/components/ExplorePageIntroModal';
import { userManager } from '@/src/services/userManager';
import { taskApi } from '@/src/services/api';

export interface SiteNavigationIntroProps {
  onNavigate?: (tab: string) => void;
  onClickAuthorPage?: (initialPrompt?: string, section?: string, trivia?: any) => void;
}

interface NavGuideItem {
  id: string;
  title: string;
  description: string;
  targetTab: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  hoverBorder: string;
}

const NAV_GUIDE_ITEMS: NavGuideItem[] = [
  {
    id: 'home',
    title: 'Home',
    description: 'Your home base for daily story sparks, tips, and quick updates.',
    targetTab: 'mbrHomePage',
    icon: <Home className="w-4 h-4" />,
    iconBg: 'bg-slate-100 dark:bg-slate-800',
    iconColor: 'text-[#0F1B35] dark:text-slate-200',
    hoverBorder: 'hover:border-slate-300 dark:hover:border-slate-600'
  },
  {
    id: 'author',
    title: 'Author',
    description: 'Go here to build, write, and manage your life stories.',
    targetTab: 'mbrAuthorPage',
    icon: <BookOpen className="w-4 h-4" />,
    iconBg: 'bg-blue-50 dark:bg-blue-950/60',
    iconColor: 'text-blue-600 dark:text-blue-400',
    hoverBorder: 'hover:border-blue-300 dark:hover:border-blue-700'
  },
  {
    id: 'photos',
    title: 'Photos',
    description: 'Organize photo albums and share visual memories with your stories.',
    targetTab: 'mbrPhotoBook',
    icon: <Images className="w-4 h-4" />,
    iconBg: 'bg-sky-50 dark:bg-sky-950/60',
    iconColor: 'text-sky-600 dark:text-sky-400',
    hoverBorder: 'hover:border-sky-300 dark:hover:border-sky-700'
  },
  {
    id: 'book',
    title: 'Book',
    description: 'Turn your published stories into a printed keepsake book.',
    targetTab: 'mbrStoryBookGenerator',
    icon: <BookText className="w-4 h-4" />,
    iconBg: 'bg-amber-50 dark:bg-amber-950/60',
    iconColor: 'text-amber-700 dark:text-amber-400',
    hoverBorder: 'hover:border-amber-300 dark:hover:border-amber-700'
  },
  {
    id: 'connections',
    title: 'Connections',
    description: 'Invite family and friends and organize them into sharing groups.',
    targetTab: 'mbrConnections',
    icon: <Users className="w-4 h-4" />,
    iconBg: 'bg-rose-50 dark:bg-rose-950/60',
    iconColor: 'text-rose-600 dark:text-rose-400',
    hoverBorder: 'hover:border-rose-300 dark:hover:border-rose-700'
  },
  {
    id: 'stories',
    title: 'Stories',
    description: 'Read and enjoy stories shared by your connections and community.',
    targetTab: 'mbrStoryFeedPage',
    icon: <BookMarked className="w-4 h-4" />,
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    hoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-700'
  }
];

export default function SiteNavigationIntro({
  onNavigate,
  onClickAuthorPage
}: SiteNavigationIntroProps) {
  const [activeMbrId, setActiveMbrId] = useState<string | null>(() => {
    const mbr = userManager.getStoredMember();
    return mbr?.mbrId || null;
  });

  const [isHiddenByPref, setIsHiddenByPref] = useState<boolean>(() => {
    const mbr = userManager.getStoredMember();
    if (mbr?.mbrId) {
      try {
        const cached = sessionStorage.getItem(`sb_hide_site_nav_intro_${mbr.mbrId}`);
        if (cached !== null) return JSON.parse(cached) === true;
      } catch {}
    }
    return false;
  });

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const mbr = userManager.getStoredMember();
    if (mbr?.mbrId) {
      try {
        const saved = localStorage.getItem(`sb_site_nav_intro_collapsed_${mbr.mbrId}`);
        if (saved !== null) return JSON.parse(saved) === true;
      } catch {}
    }
    return false;
  });

  const [showHideConfirmDialog, setShowHideConfirmDialog] = useState<boolean>(false);
  const [isHidingCard, setIsHidingCard] = useState<boolean>(false);

  // Persist collapsed state per member
  const hasMountedCollapsed = useRef(false);
  useEffect(() => {
    if (!hasMountedCollapsed.current) {
      hasMountedCollapsed.current = true;
      return;
    }
    if (!activeMbrId || isHiddenByPref) return;
    try {
      localStorage.setItem(`sb_site_nav_intro_collapsed_${activeMbrId}`, JSON.stringify(isCollapsed));
    } catch {}
  }, [isCollapsed, activeMbrId, isHiddenByPref]);

  // Sync hidden preference from DB/cache and listen for preference or user changes
  useEffect(() => {
    let isMounted = true;

    const loadHidePreference = async () => {
      try {
        let mbr = userManager.getStoredMember();
        let mbrId = mbr?.mbrId;

        if (!mbrId) {
          const sandbox = sessionStorage.getItem('sandbox_mbr');
          if (sandbox) {
            try {
              const parsed = JSON.parse(sandbox);
              mbrId = parsed?.mbrId;
            } catch {}
          }
        }

        if (!mbrId) return;
        if (isMounted) setActiveMbrId(mbrId);

        // Hydrate collapsed preference for this member
        try {
          const savedCollapsed = localStorage.getItem(`sb_site_nav_intro_collapsed_${mbrId}`);
          if (savedCollapsed !== null && isMounted) {
            setIsCollapsed(JSON.parse(savedCollapsed) === true);
          }
        } catch {}

        const isSandbox = !userManager.getToken();
        let parsedPrefJson: any = {};

        if (isSandbox) {
          const rawSandboxPref = sessionStorage.getItem('sandbox_mbr_preferences');
          if (rawSandboxPref) {
            try {
              const parsedPref = JSON.parse(rawSandboxPref);
              if (parsedPref?.mbrPrefJson) {
                parsedPrefJson = typeof parsedPref.mbrPrefJson === 'string'
                  ? JSON.parse(parsedPref.mbrPrefJson)
                  : parsedPref.mbrPrefJson;
              }
            } catch {}
          }
        } else {
          const pref = await taskApi.getMemberPreferences(mbrId).catch(() => null);
          if (pref?.mbrPrefJson) {
            try {
              parsedPrefJson = typeof pref.mbrPrefJson === 'string'
                ? JSON.parse(pref.mbrPrefJson)
                : pref.mbrPrefJson;
            } catch {}
          }
        }

        const isHidden = Boolean(parsedPrefJson?.hideSiteNavigationIntroCard);
        try {
          sessionStorage.setItem(`sb_hide_site_nav_intro_${mbrId}`, JSON.stringify(isHidden));
        } catch {}

        if (isMounted) {
          setIsHiddenByPref(isHidden);
        }
      } catch (err) {
        console.warn('Could not load SiteNavigationIntro hide preference:', err);
      }
    };

    void loadHidePreference();

    const handleUserSwitched = () => {
      void loadHidePreference();
    };
    window.addEventListener('user-switched', handleUserSwitched);

    const handlePreferencesChanged = (e: any) => {
      const detailMbrId = e?.detail?.mbrId;
      if (!activeMbrId || !detailMbrId || detailMbrId === activeMbrId) {
        if (e?.detail?.hideSiteNavigationIntroCard !== undefined) {
          setIsHiddenByPref(Boolean(e.detail.hideSiteNavigationIntroCard));
        }
      }
    };
    window.addEventListener('preferences-changed', handlePreferencesChanged);

    return () => {
      isMounted = false;
      window.removeEventListener('user-switched', handleUserSwitched);
      window.removeEventListener('preferences-changed', handlePreferencesChanged);
    };
  }, [activeMbrId]);

  const handleConfirmHideCard = async () => {
    setIsHidingCard(true);
    try {
      const mbrId = activeMbrId || userManager.getStoredMember()?.mbrId || null;
      if (mbrId) {
        const isSandbox = !userManager.getToken();
        let currentPref: any = null;
        if (isSandbox) {
          try {
            const raw = sessionStorage.getItem('sandbox_mbr_preferences');
            if (raw) currentPref = JSON.parse(raw);
          } catch {}
        } else {
          try {
            currentPref = await taskApi.getMemberPreferences(mbrId);
          } catch {}
        }

        let currentJsonObj: any = {};
        if (currentPref?.mbrPrefJson) {
          try {
            currentJsonObj = typeof currentPref.mbrPrefJson === 'string'
              ? JSON.parse(currentPref.mbrPrefJson)
              : currentPref.mbrPrefJson;
          } catch {}
        }
        currentJsonObj.hideSiteNavigationIntroCard = true;

        const payload = {
          mbrId,
          chWriterId: currentPref?.chWriterId || null,
          mbrPrefTheme: currentPref?.mbrPrefTheme || 'System',
          mbrPrefNotificationsInd: currentPref?.mbrPrefNotificationsInd ?? true,
          mbrPrefAutoSaveInd: currentPref?.mbrPrefAutoSaveInd ?? true,
          mbrPrefJson: JSON.stringify(currentJsonObj)
        };

        try {
          sessionStorage.setItem(`sb_pref_json_${mbrId}`, JSON.stringify(currentJsonObj));
          sessionStorage.setItem(`sb_hide_site_nav_intro_${mbrId}`, JSON.stringify(true));
        } catch {}

        if (isSandbox) {
          sessionStorage.setItem('sandbox_mbr_preferences', JSON.stringify({ ...payload, mbrPrefId: currentPref?.mbrPrefId || 'sandbox-pref-id' }));
        } else {
          await taskApi.saveMemberPreferences(currentPref?.mbrPrefId || null, payload);
        }

        window.dispatchEvent(new CustomEvent('preferences-changed', {
          detail: {
            mbrId,
            hideSiteNavigationIntroCard: true
          }
        }));
      }

      setIsHiddenByPref(true);
      setShowHideConfirmDialog(false);
    } catch (err) {
      console.error('Failed to hide SiteNavigationIntro card:', err);
      setIsHiddenByPref(true);
      setShowHideConfirmDialog(false);
    } finally {
      setIsHidingCard(false);
    }
  };

  const handleSelect = (item: NavGuideItem) => {
    try {
      sessionStorage.setItem(
        EXPLORE_INTRO_STORAGE_KEY,
        JSON.stringify({ id: item.id, targetTab: item.targetTab, ts: Date.now() })
      );
    } catch {}

    if (item.targetTab === 'mbrAuthorPage' && onClickAuthorPage) {
      onClickAuthorPage();
      return;
    }
    if (item.targetTab === 'mbrHomePage') {
      window.dispatchEvent(new CustomEvent('show-explore-page-intro'));
      return;
    }
    if (onNavigate) {
      onNavigate(item.targetTab);
    }
  };

  if (isHiddenByPref) {
    return null;
  }

  return (
    <section className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all overflow-hidden">
      {/* Top Signature Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#0F1B35] via-blue-600 to-indigo-500" />

      {/* Compact Shaded Header with Hide & Collapse Controls */}
      <div className="bg-slate-50/90 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 px-3 sm:px-5 py-2 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 min-w-0">
          <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <h3 className="font-serif text-xs sm:text-[14px] font-bold text-slate-900 dark:text-white tracking-tight truncate">
            Explore BackStory
          </h3>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowHideConfirmDialog(true)}
            title="Hide Explore BackStory card from Home page"
            className="px-2 sm:px-2.5 py-1 text-slate-500 hover:text-blue-700 hover:bg-blue-50/80 dark:hover:bg-slate-700/60 rounded-xl transition-all flex items-center gap-1 text-[11px] sm:text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <EyeOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Hide<span className="hidden sm:inline"> Card</span></span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCollapsed((prev) => {
                const next = !prev;
                const targetMbrId = activeMbrId || userManager.getStoredMember()?.mbrId;
                if (targetMbrId) {
                  try {
                    localStorage.setItem(`sb_site_nav_intro_collapsed_${targetMbrId}`, JSON.stringify(next));
                  } catch {}
                }
                return next;
              });
            }}
            title={isCollapsed ? 'Expand navigation guide' : 'Collapse navigation guide'}
            className="p-1 sm:px-2.5 sm:py-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/60 rounded-xl transition-colors flex items-center gap-1 text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <span className="hidden sm:inline">{isCollapsed ? 'Show Guide' : 'Collapse'}</span>
            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Tight Responsive Grid of Navigation Items (Collapsible) */}
      {!isCollapsed && (
        <div className="p-3 sm:p-4 space-y-3">
          {/* Mini Navigation Bar Preview (Desktop Top Bar on lg+, Mobile Bottom Bar on <lg) */}
          {/* Desktop Mini Top Menu Preview */}
          <div className="hidden lg:block rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden shadow-2xs">
            <div className="flex items-center justify-between px-3 py-1 bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700/80">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-400/80" />
                <span className="w-2 h-2 rounded-full bg-amber-400/80" />
                <span className="w-2 h-2 rounded-full bg-emerald-400/80" />
                <span className="ml-1.5 text-[10px] font-sans font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Main Menu Preview (Top of Screen)
                </span>
              </div>
              <span className="text-[10px] font-sans text-slate-400 dark:text-slate-500">
                Click any icon to explore
              </span>
            </div>
            <div className="bg-[#0F1B35] px-2.5 pt-1.5 pb-1 flex items-center justify-between gap-1.5 overflow-x-auto">
              <div className="flex items-center gap-1.5 pr-2 shrink-0 select-none">
                <span className="w-5 h-5 rounded-md bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <BookOpen className="w-3 h-3" />
                </span>
                <span className="text-[11px] font-bold tracking-tight text-white">
                  back<span className="text-sky-400">story</span><span className="text-amber-400">.</span>
                </span>
              </div>
              <div className="flex items-center gap-0.5 flex-1 justify-end">
                {[
                  { id: 'home', label: 'Home', icon: <Home className="w-3.5 h-3.5" />, active: true, tab: 'mbrHomePage' },
                  { id: 'author', label: 'Author', icon: <BookOpen className="w-3.5 h-3.5" />, active: false, tab: 'mbrAuthorPage' },
                  { id: 'photos', label: 'Photos', icon: <Images className="w-3.5 h-3.5" />, active: false, tab: 'mbrPhotoBook' },
                  { id: 'book', label: 'Book', icon: <BookText className="w-3.5 h-3.5" />, active: false, tab: 'mbrStoryBookGenerator' },
                  { id: 'connections', label: 'Connections', icon: <Users className="w-3.5 h-3.5" />, active: false, tab: 'mbrConnections' },
                  { id: 'stories', label: 'Stories', icon: <BookMarked className="w-3.5 h-3.5" />, active: false, tab: 'mbrStoryFeedPage' },
                  { id: 'mail', label: 'Messaging', icon: <MessageSquare className="w-3.5 h-3.5" />, active: false, tab: 'mbrMailPage' },
                  { id: 'me', label: 'Me', icon: <User className="w-3.5 h-3.5" />, active: false, tab: 'mbrProfilePage' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      const matched = NAV_GUIDE_ITEMS.find((g) => g.id === m.id);
                      if (matched) {
                        handleSelect(matched);
                      } else if (onNavigate) {
                        onNavigate(m.tab);
                      }
                    }}
                    className={`flex flex-col items-center justify-center px-1.5 pt-1 pb-1.5 rounded-t-md transition-colors cursor-pointer shrink-0 border-b-2 ${
                      m.active
                        ? 'text-white font-bold border-white bg-white/10'
                        : 'text-slate-200 hover:text-white hover:bg-white/5 border-transparent font-medium'
                    }`}
                    title={`Go to ${m.label}`}
                  >
                    {m.icon}
                    <span className="text-[8.5px] leading-none mt-1 tracking-tight">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile Mini Bottom Menu Preview */}
          <div className="lg:hidden rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden shadow-2xs">
            <div className="flex items-center justify-between px-3 py-1 bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-700/80">
              <span className="text-[10px] font-sans font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                Mobile Menu (Bottom of Screen)
              </span>
              <span className="text-[9.5px] font-sans text-slate-400 dark:text-slate-500">
                Tap to explore
              </span>
            </div>
            <div className="bg-[#0F1B35] px-1.5 py-1.5 flex items-center justify-around gap-0.5">
              {[
                { id: 'home', label: 'Home', icon: <Home className="w-3.5 h-3.5" />, active: true, tab: 'mbrHomePage' },
                { id: 'author', label: 'Author', icon: <BookOpen className="w-3.5 h-3.5" />, active: false, tab: 'mbrAuthorPage' },
                { id: 'connections', label: 'Connections', icon: <Users className="w-3.5 h-3.5" />, active: false, tab: 'mbrConnections' },
                { id: 'stories', label: 'Stories', icon: <BookMarked className="w-3.5 h-3.5" />, active: false, tab: 'mbrStoryFeedPage' },
                { id: 'account', label: 'Account', icon: <User className="w-3.5 h-3.5" />, active: false, tab: 'mbrProfilePage' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    const matched = NAV_GUIDE_ITEMS.find((g) => g.id === m.id);
                    if (matched) {
                      handleSelect(matched);
                    } else if (onNavigate) {
                      onNavigate(m.tab);
                    }
                  }}
                  className={`flex-1 flex flex-col items-center justify-center py-0.5 rounded-lg transition-all cursor-pointer ${
                    m.active
                      ? 'text-white font-bold drop-shadow-[0_0_6px_rgba(255,255,255,0.45)]'
                      : 'text-slate-200 hover:text-white font-medium'
                  }`}
                >
                  <div
                    className={`p-1 rounded-md ${
                      m.active
                        ? 'bg-sky-500/35 text-sky-100 ring-1 ring-sky-300/60 shadow-[0_0_10px_rgba(56,189,248,0.45)]'
                        : ''
                    }`}
                  >
                    {m.icon}
                  </div>
                  <span className="text-[8.5px] leading-none mt-0.5 tracking-tight">{m.label}</span>
                </button>
              ))}
            </div>
            <div className="px-2.5 py-1 bg-slate-50/90 dark:bg-slate-900/50 border-t border-slate-200/70 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 text-center font-sans">
              Photos, Book, Messaging &amp; Settings are in the <strong className="text-slate-700 dark:text-slate-200">Account</strong> menu.
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {NAV_GUIDE_ITEMS.map((item, idx) => {
              const isOddLast = NAV_GUIDE_ITEMS.length % 2 === 1 && idx === NAV_GUIDE_ITEMS.length - 1;
              return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item)}
                className={`group flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-[#FDFCFB] dark:bg-slate-900/50 hover:bg-white dark:hover:bg-slate-800/80 ${item.hoverBorder} transition-all text-left cursor-pointer shadow-2xs hover:shadow-xs ${isOddLast ? 'sm:col-span-2' : ''}`}
              >
                <div className={`w-8 h-8 rounded-lg ${item.iconBg} ${item.iconColor} flex items-center justify-center shrink-0 mt-0.5 transition-transform group-hover:scale-105`}>
                  {item.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-serif text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors leading-tight">
                      {item.title}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 dark:group-hover:text-slate-300 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-sans leading-snug mt-0.5">
                    {item.description}
                  </p>
                </div>
              </button>
              );
            })}
          </div>
        </div>
      )}

      <AdminComponentTag name="SiteNavigationIntro" />

      {/* Hide Card Confirmation Dialog Modal (Portaled to document.body) */}
      {showHideConfirmDialog && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
          onClick={() => !isHidingCard && setShowHideConfirmDialog(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-5 sm:p-6 space-y-5 animate-scale-in relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                  <EyeOff className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                    Hide Explore BackStory Card?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                    Remove this navigation guide from your Home page
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHideConfirmDialog(false)}
                disabled={isHidingCard}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 font-serif leading-relaxed">
              Are you sure you want to hide the <strong>Explore BackStory</strong> navigation guide from your Home page?
            </p>

            <div className="p-3.5 bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 rounded-2xl flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-200 font-serif">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                <strong>Note:</strong> You can easily re-enable this card at any time from the <strong>My Preferences</strong> menu under <strong>My Workspace</strong>.
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowHideConfirmDialog(false)}
                disabled={isHidingCard}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmHideCard}
                disabled={isHidingCard}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs hover:shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>{isHidingCard ? 'Hiding...' : 'Hide Card'}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
