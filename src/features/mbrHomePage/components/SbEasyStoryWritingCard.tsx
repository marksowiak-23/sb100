/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles,
  Feather,
  MessageSquare,
  Wand2,
  CheckCircle2,
  ArrowRight,
  Bot,
  EyeOff,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { userManager } from '@/src/services/userManager';
import { taskApi } from '@/src/services/api';

interface SbEasyStoryWritingCardProps {
  onClickAuthorPage?: (initialPrompt?: string) => void;
}

export default function SbEasyStoryWritingCard({ onClickAuthorPage }: SbEasyStoryWritingCardProps) {
  const [activeMbrId, setActiveMbrId] = useState<string | null>(() => {
    const mbr = userManager.getStoredMember();
    return mbr?.mbrId || null;
  });

  const [isHiddenByPref, setIsHiddenByPref] = useState<boolean>(() => {
    const mbr = userManager.getStoredMember();
    if (mbr?.mbrId) {
      try {
        const cached = sessionStorage.getItem(`sb_hide_easy_story_writing_${mbr.mbrId}`);
        if (cached !== null) return JSON.parse(cached) === true;
      } catch {}
    }
    return false;
  });

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const mbr = userManager.getStoredMember();
    if (mbr?.mbrId) {
      try {
        const savedCollapsed = localStorage.getItem(`sb_easy_story_writing_collapsed_${mbr.mbrId}`);
        if (savedCollapsed !== null) return JSON.parse(savedCollapsed) === true;
      } catch {}
    }
    return false;
  });

  const [showHideConfirmDialog, setShowHideConfirmDialog] = useState<boolean>(false);
  const [isHidingCard, setIsHidingCard] = useState<boolean>(false);

  // Sync collapsed state to member-scoped localStorage (skip initial mount)
  const hasMountedCollapsed = useRef(false);
  useEffect(() => {
    if (!hasMountedCollapsed.current) {
      hasMountedCollapsed.current = true;
      return;
    }
    if (!activeMbrId || isHiddenByPref) return;
    try {
      localStorage.setItem(`sb_easy_story_writing_collapsed_${activeMbrId}`, JSON.stringify(isCollapsed));
    } catch {}
  }, [isCollapsed, activeMbrId, isHiddenByPref]);

  // Load hide/collapse preference for active member and react to user/preference switches
  useEffect(() => {
    let isMounted = true;

    const loadCardPrefs = async () => {
      try {
        let mbr = userManager.getStoredMember();
        let mbrId = mbr?.mbrId;

        if (!mbrId) {
          try {
            const u = await userManager.getCurrentUser();
            if (u.success && u.member?.mbrId) {
              mbr = u.member;
              mbrId = u.member.mbrId;
            } else if (u.user?.user_id) {
              mbr = await taskApi.getMemberByUserId(u.user.user_id);
              mbrId = mbr?.mbrId;
            }
          } catch {}
        }

        if (!mbrId) {
          const sandbox = sessionStorage.getItem('sandbox_mbr');
          if (sandbox) {
            try {
              const parsed = JSON.parse(sandbox);
              mbrId = parsed?.mbrId;
            } catch {}
          }
        }

        if (!mbrId) {
          if (isMounted) {
            setIsHiddenByPref(false);
            setIsCollapsed(false);
          }
          return;
        }

        if (isMounted) {
          setActiveMbrId(mbrId);
        }

        // Load collapsed preference for this member
        try {
          const savedCollapsed = localStorage.getItem(`sb_easy_story_writing_collapsed_${mbrId}`);
          if (savedCollapsed !== null && isMounted) {
            setIsCollapsed(JSON.parse(savedCollapsed) === true);
          }
        } catch {}

        // Load hidden preference (Sandbox or Live DB)
        const isSandbox = !userManager.getToken();
        let parsedPrefJson: any = {};

        if (isSandbox) {
          try {
            const sbPrefRaw = sessionStorage.getItem('sandbox_mbr_preferences');
            if (sbPrefRaw) {
              const sbPref = JSON.parse(sbPrefRaw);
              if (sbPref?.mbrPrefJson) {
                parsedPrefJson =
                  typeof sbPref.mbrPrefJson === 'string'
                    ? JSON.parse(sbPref.mbrPrefJson)
                    : sbPref.mbrPrefJson;
              }
            }
          } catch {}
        } else {
          try {
            const cachedJson = sessionStorage.getItem(`sb_pref_json_${mbrId}`);
            if (cachedJson) {
              parsedPrefJson = JSON.parse(cachedJson);
            } else {
              const pref = await taskApi.getMemberPreferences(mbrId);
              if (pref?.mbrPrefJson) {
                parsedPrefJson =
                  typeof pref.mbrPrefJson === 'string'
                    ? JSON.parse(pref.mbrPrefJson)
                    : pref.mbrPrefJson;
              }
            }
          } catch {}
        }

        const isHidden = Boolean(parsedPrefJson?.hideEasyStoryWritingCard);
        try {
          sessionStorage.setItem(`sb_hide_easy_story_writing_${mbrId}`, JSON.stringify(isHidden));
        } catch {}

        if (isMounted) {
          setIsHiddenByPref(isHidden);
        }
      } catch {}
    };

    void loadCardPrefs();

    const handleUserSwitched = () => {
      void loadCardPrefs();
    };
    window.addEventListener('user-switched', handleUserSwitched);

    const handlePreferencesChanged = (e: any) => {
      const detailMbrId = e?.detail?.mbrId;
      if (!activeMbrId || !detailMbrId || detailMbrId === activeMbrId) {
        if (e?.detail?.hideEasyStoryWritingCard !== undefined) {
          setIsHiddenByPref(Boolean(e.detail.hideEasyStoryWritingCard));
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
      const mbrId = activeMbrId || userManager.getStoredMember()?.mbrId;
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
            currentJsonObj =
              typeof currentPref.mbrPrefJson === 'string'
                ? JSON.parse(currentPref.mbrPrefJson)
                : currentPref.mbrPrefJson;
          } catch {}
        } else {
          try {
            const cachedJson = sessionStorage.getItem(`sb_pref_json_${mbrId}`);
            if (cachedJson) currentJsonObj = JSON.parse(cachedJson);
          } catch {}
        }

        currentJsonObj.hideEasyStoryWritingCard = true;

        const payload = {
          mbrId,
          chWriterId: currentPref?.chWriterId || null,
          mbrPrefTheme: currentPref?.mbrPrefTheme || 'System',
          mbrPrefNotificationsInd: currentPref?.mbrPrefNotificationsInd ?? true,
          mbrPrefAutoSaveInd: currentPref?.mbrPrefAutoSaveInd ?? true,
          mbrPrefJson: JSON.stringify(currentJsonObj),
        };

        try {
          sessionStorage.setItem(`sb_pref_json_${mbrId}`, JSON.stringify(currentJsonObj));
          sessionStorage.setItem(`sb_hide_easy_story_writing_${mbrId}`, JSON.stringify(true));
        } catch {}

        if (isSandbox) {
          sessionStorage.setItem(
            'sandbox_mbr_preferences',
            JSON.stringify({ ...payload, mbrPrefId: currentPref?.mbrPrefId || 'sandbox-pref-id' })
          );
        } else {
          await taskApi.saveMemberPreferences(currentPref?.mbrPrefId || null, payload);
        }

        window.dispatchEvent(
          new CustomEvent('preferences-changed', {
            detail: {
              mbrId,
              hideEasyStoryWritingCard: true,
            },
          })
        );
      }

      setIsHiddenByPref(true);
      setShowHideConfirmDialog(false);
    } catch (err) {
      console.error('Failed to hide Easy Story Writing card:', err);
      setIsHiddenByPref(true);
      setShowHideConfirmDialog(false);
    } finally {
      setIsHidingCard(false);
    }
  };

  if (isHiddenByPref) {
    return null;
  }

  const steps = [
    {
      num: '1',
      title: 'Feed Short Statements',
      desc: 'No need to author long paragraphs! Just share bullet points, quick memories, or short statements about a moment in your life.',
      icon: <MessageSquare className="w-3.5 h-3.5 text-blue-600" />,
      badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      num: '2',
      title: 'StoryMate Drafts the Story',
      desc: 'Your AI assistant instantly weaves your thoughts into a rich, engaging, and heartfelt narrative draft.',
      icon: <Wand2 className="w-3.5 h-3.5 text-purple-600" />,
      badgeBg: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    {
      num: '3',
      title: 'Review & Correct with Ease',
      desc: 'Tell StoryMate to tweak details, adjust the tone, or add names. Review and publish when you love the draft.',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
      badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  return (
    <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all overflow-hidden">
      {/* Top Signature Gold & Amber Gradient Line */}
      <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600" />

      {/* Top Folder Tab Title Header */}
      <div
        className={`bg-[#FFFDF7] dark:bg-slate-900/60 ${
          isCollapsed ? '' : 'border-b border-amber-100/80 dark:border-slate-800'
        } flex items-center justify-between gap-2 px-3 sm:px-4 py-2`}
      >
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-950 dark:text-amber-200 min-w-0">
          <Feather className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span className="tracking-tight text-xs sm:text-[13px] font-bold text-[#78350F] dark:text-amber-200 truncate">
            Easy Story Writing
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowHideConfirmDialog(true)}
            title="Hide Easy Story Writing card from Home page"
            className="px-2 py-1 text-slate-500 hover:text-amber-800 hover:bg-amber-50/80 rounded-xl transition-all flex items-center gap-1 text-[11px] font-medium cursor-pointer whitespace-nowrap"
          >
            <EyeOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Hide</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsCollapsed((prev) => {
                const next = !prev;
                const targetMbrId = activeMbrId || userManager.getStoredMember()?.mbrId;
                if (targetMbrId) {
                  try {
                    localStorage.setItem(
                      `sb_easy_story_writing_collapsed_${targetMbrId}`,
                      JSON.stringify(next)
                    );
                  } catch {}
                }
                return next;
              });
            }}
            title={isCollapsed ? 'Expand Easy Story Writing card' : 'Collapse Easy Story Writing card'}
            className="p-1 sm:px-2 sm:py-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors flex items-center gap-1 text-[11px] font-medium cursor-pointer whitespace-nowrap"
          >
            <span className="hidden sm:inline">{isCollapsed ? 'Expand' : 'Collapse'}</span>
            {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Subtitle Section */}
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Easy Story Writing
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 font-serif leading-relaxed">
              Writing your life stories is effortless when you team up with your personal AI co-writer.
            </p>
          </div>

          {/* 3 Step Flow */}
          <div className="space-y-2.5">
            {steps.map((s) => (
              <div
                key={s.num}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 hover:border-slate-200 transition-colors"
              >
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-xs font-bold shrink-0 border mt-0.5 ${s.badgeBg}`}
                >
                  {s.num}
                </span>
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    {s.title}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug font-serif">
                    {s.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Example Mini Box */}
          <div className="p-3 bg-gradient-to-br from-amber-50/60 to-yellow-50/40 dark:from-amber-950/30 dark:to-yellow-950/20 rounded-xl border border-amber-200/60 dark:border-amber-800/50 space-y-2 text-xs font-serif">
            <div className="flex items-center gap-1.5 text-amber-900 dark:text-amber-300 font-semibold text-[11px] uppercase tracking-wider">
              <Bot className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              Quick Example
            </div>
            <div className="space-y-1.5 pl-1 text-[11px] leading-relaxed">
              <p className="text-slate-700 dark:text-slate-300 italic">
                <strong className="text-slate-900 dark:text-white not-italic">You say:</strong> &ldquo;I grew up near Lake Michigan in the 70s. We used to build sandcastles with my brother every summer.&rdquo;
              </p>
              <p className="text-amber-950 dark:text-amber-100 bg-amber-100/50 dark:bg-amber-900/30 p-2 rounded-lg border border-amber-200/40 dark:border-amber-800/40">
                <strong className="text-amber-900 dark:text-amber-200 not-italic">StoryMate creates:</strong> &ldquo;Summer afternoons on the shores of Lake Michigan were filled with laughter and sun-soaked adventures...&rdquo;
              </p>
            </div>
          </div>

          {/* Action Button */}
          <button
            type="button"
            onClick={() => {
              if (onClickAuthorPage) {
                onClickAuthorPage();
              }
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-semibold shadow-xs hover:shadow transition-all group cursor-pointer"
          >
            <Feather className="w-3.5 h-3.5" />
            <span>Try StoryMate in Author Studio</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      )}

      <AdminComponentTag name="SbEasyStoryWritingCard" />

      {/* Hide Card Confirmation Dialog Modal */}
      {showHideConfirmDialog &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
            onClick={() => !isHidingCard && setShowHideConfirmDialog(false)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-5 animate-scale-in relative"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                    <EyeOff className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                      Hide Easy Story Writing Card?
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                      Remove this guide card from your Home page
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowHideConfirmDialog(false)}
                  disabled={isHidingCard}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300 font-serif leading-relaxed">
                Are you sure you want to hide the <strong>Easy Story Writing</strong> card from your Home page?
              </p>

              <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 font-serif">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs hover:shadow-sm transition-all cursor-pointer disabled:opacity-50"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{isHidingCard ? 'Hiding...' : 'Hide Card'}</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
