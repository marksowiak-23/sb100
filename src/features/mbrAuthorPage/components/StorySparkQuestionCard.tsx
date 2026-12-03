/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Lightbulb,
  Sparkles,
  X,
  ChevronRight,
  EyeOff
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { userManager } from '@/src/services/userManager';
import { taskApi, eventApi, TopicSpark } from '@/src/services/api';
import SparkQuestionModal from './SparkQuestionModal';

interface StorySparkQuestionCardProps {
  topicId: string;
  topicTitle: string;
  isSandbox?: boolean;
  className?: string;
  onSelectIdea: (ideaQuestion: string, spark?: TopicSpark) => void;
}

export default function StorySparkQuestionCard({
  topicId,
  topicTitle,
  isSandbox = false,
  className = '',
  onSelectIdea
}: StorySparkQuestionCardProps) {
  const [activeMbrId, setActiveMbrId] = useState<string | null>(() => {
    const mbr = userManager.getStoredMember();
    return mbr?.mbrId || null;
  });

  const [isHiddenByPref, setIsHiddenByPref] = useState<boolean>(() => {
    const mbr = userManager.getStoredMember();
    if (mbr?.mbrId) {
      try {
        const cached = sessionStorage.getItem(`sb_hide_story_spark_${mbr.mbrId}`);
        if (cached !== null) return JSON.parse(cached) === true;
      } catch {}
    }
    return false;
  });

  const [isSparkModalOpen, setIsSparkModalOpen] = useState(false);
  const [showHideConfirmDialog, setShowHideConfirmDialog] = useState(false);
  const [isHidingCard, setIsHidingCard] = useState(false);

  // Close hide confirm dialog on Escape key (SparkQuestionModal handles its own Escape via useModalA11y)
  useEffect(() => {
    if (!showHideConfirmDialog) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowHideConfirmDialog(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showHideConfirmDialog]);

  // Check hideStorySparkCard preference from member record & listen for preference changes
  useEffect(() => {
    let isMounted = true;

    const checkStorySparkPref = async () => {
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
              mbr = parsed;
              mbrId = parsed.mbrId;
            } catch {}
          }
        }

        if (!mbrId) return;

        if (isMounted) {
          setActiveMbrId(mbrId);
        }

        let preferences: any = null;
        if (isSandbox || !userManager.getToken()) {
          const saved = sessionStorage.getItem('sandbox_mbr_preferences');
          if (saved) {
            try {
              preferences = JSON.parse(saved);
            } catch {}
          }
        } else {
          try {
            preferences = await taskApi.getMemberPreferences(mbrId);
          } catch {}
        }

        let parsedPrefJson: any = {};
        if (preferences?.mbrPrefJson) {
          try {
            parsedPrefJson =
              typeof preferences.mbrPrefJson === 'string'
                ? JSON.parse(preferences.mbrPrefJson)
                : preferences.mbrPrefJson;
          } catch {}
        }

        const isHidden = Boolean(parsedPrefJson?.hideStorySparkCard);
        sessionStorage.setItem(`sb_hide_story_spark_${mbrId}`, JSON.stringify(isHidden));

        if (isMounted) {
          setIsHiddenByPref(isHidden);
        }
      } catch (err) {
        console.warn('Could not check story spark preference:', err);
      }
    };

    checkStorySparkPref();

    const handleUserSwitched = () => {
      checkStorySparkPref();
    };
    window.addEventListener('user-switched', handleUserSwitched);

    const handlePreferencesChanged = (e: any) => {
      const detailMbrId = e?.detail?.mbrId;
      if (!activeMbrId || !detailMbrId || detailMbrId === activeMbrId) {
        if (e?.detail?.hideStorySparkCard !== undefined) {
          setIsHiddenByPref(Boolean(e.detail.hideStorySparkCard));
        }
      }
    };
    window.addEventListener('preferences-changed', handlePreferencesChanged);

    return () => {
      isMounted = false;
      window.removeEventListener('user-switched', handleUserSwitched);
      window.removeEventListener('preferences-changed', handlePreferencesChanged);
    };
  }, [activeMbrId, isSandbox]);

  const handleSelectSparkQuestion = (question: string, spark?: TopicSpark) => {
    setIsSparkModalOpen(false);
    if (!isSandbox && userManager.getToken()) {
      const actorId = activeMbrId || userManager.getStoredMember()?.mbrId || undefined;
      eventApi
        .logEvent({
          eventSiteCd: 'SB',
          eventActorId: actorId,
          eventActorTypeCd: 'MBR',
          eventCd: 'STORY_SPARK_IDEA_SELECT',
          eventDetail: `Member chose Question Spark idea "${spark?.sparkTitle || question}" in topic '${topicTitle || 'Question Spark'}'`,
          eventTagValue: {
            sparkId: spark?.sparkId || null,
            sparkTitle: spark?.sparkTitle || null,
            sparkQuestion: question,
            topicId,
            topicTitle: topicTitle || 'Question Spark',
            source: 'StorySparkQuestionCard'
          }
        })
        .catch((err) => console.warn('Could not log STORY_SPARK_IDEA_SELECT event:', err));
    }
    onSelectIdea(question, spark);
  };

  const handleConfirmHideCard = async () => {
    setIsHidingCard(true);
    try {
      let mbr = userManager.getStoredMember();
      let mbrId = activeMbrId || mbr?.mbrId;

      if (!mbrId) {
        try {
          const u = await userManager.getCurrentUser();
          if (u.success && u.member?.mbrId) {
            mbrId = u.member.mbrId;
          } else if (u.user?.user_id) {
            const fetched = await taskApi.getMemberByUserId(u.user.user_id);
            mbrId = fetched?.mbrId;
          }
        } catch {}
      }

      if (mbrId) {
        let currentPref: any = null;
        if (isSandbox || !userManager.getToken()) {
          const saved = sessionStorage.getItem('sandbox_mbr_preferences');
          if (saved) {
            try {
              currentPref = JSON.parse(saved);
            } catch {}
          }
        } else {
          try {
            currentPref = await taskApi.getMemberPreferences(mbrId);
          } catch {}
        }

        let currentJsonObj: Record<string, any> = {};
        if (currentPref?.mbrPrefJson) {
          try {
            currentJsonObj =
              typeof currentPref.mbrPrefJson === 'string'
                ? JSON.parse(currentPref.mbrPrefJson)
                : { ...currentPref.mbrPrefJson };
          } catch {}
        } else {
          const cachedJson = sessionStorage.getItem(`sb_pref_json_${mbrId}`);
          if (cachedJson) {
            try {
              currentJsonObj = JSON.parse(cachedJson);
            } catch {}
          }
        }
        currentJsonObj.hideStorySparkCard = true;

        const payload = {
          mbrId,
          chWriterId: currentPref?.chWriterId || null,
          mbrPrefTheme: currentPref?.mbrPrefTheme || 'System',
          mbrPrefNotificationsInd: currentPref?.mbrPrefNotificationsInd ?? true,
          mbrPrefAutoSaveInd: currentPref?.mbrPrefAutoSaveInd ?? true,
          mbrPrefJson: JSON.stringify(currentJsonObj)
        };

        sessionStorage.setItem(`sb_pref_json_${mbrId}`, JSON.stringify(currentJsonObj));
        sessionStorage.setItem(`sb_hide_story_spark_${mbrId}`, JSON.stringify(true));

        if (isSandbox || !userManager.getToken()) {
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
              hideStorySparkCard: true
            }
          })
        );
      }

      setIsHiddenByPref(true);
      setShowHideConfirmDialog(false);
    } catch (err) {
      console.error('Failed to hide story spark question card:', err);
      setIsHiddenByPref(true);
      setShowHideConfirmDialog(false);
    } finally {
      setIsHidingCard(false);
    }
  };

  if (isHiddenByPref) {
    return null;
  }

  const displayTopic = topicTitle && topicTitle !== 'Section' ? topicTitle : 'Question Spark';

  return (
    <>
      {/* --- COMPACT 1-2 LINE STORY SPARK QUESTION CARD BANNER --- */}
      <div
        onClick={() => setIsSparkModalOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsSparkModalOpen(true);
          }
        }}
        title={`Browse Question Spark writing ideas for ${displayTopic}`}
        className={`relative group bg-gradient-to-r from-indigo-50/90 via-amber-50/60 to-amber-50/90 dark:from-indigo-950/40 dark:via-slate-900 dark:to-amber-950/30 hover:from-indigo-100/80 hover:via-amber-50 hover:to-amber-100/80 border border-indigo-200/80 dark:border-indigo-800/60 hover:border-indigo-300 rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 shadow-2xs hover:shadow-xs transition-all cursor-pointer select-none ${className}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
          {/* Left Icon & 1-2 Line Prompt */}
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-300/60 dark:border-amber-700/60 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0 mt-0.5 sm:mt-0 group-hover:scale-105 transition-transform">
              <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            </div>

            <div className="min-w-0 flex flex-col items-start gap-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-700/60 uppercase tracking-wider shrink-0">
                <Sparkles className="w-2.5 h-2.5" />
                Story Spark
              </span>
              <p className="text-xs font-serif font-medium text-slate-700 dark:text-slate-200 leading-snug">
                <span className="font-bold text-slate-900 dark:text-white">Need a writing idea for {displayTopic}?</span>{' '}
                Pick a spark prompt to launch a new story draft.
              </p>
            </div>
          </div>

          {/* Right Action Buttons: Hide Card & Story Ideas */}
          <div className="shrink-0 flex items-center justify-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowHideConfirmDialog(true);
              }}
              title="Hide Story Spark card"
              className="px-2 py-1 sm:px-2.5 text-slate-500 hover:text-indigo-900 dark:text-slate-400 dark:hover:text-indigo-200 hover:bg-indigo-100/60 dark:hover:bg-slate-800 rounded-xl transition-all flex items-center gap-1 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <EyeOff className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300" />
              <span>Hide Card</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsSparkModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-[11px] font-sans font-bold rounded-xl shadow-2xs transition-all cursor-pointer whitespace-nowrap"
            >
              <Lightbulb className="w-3 h-3" />
              <span>Story Ideas</span>
              <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>

        <AdminComponentTag name="StorySparkQuestionCard" />
      </div>

      {/* --- SPARK QUESTION MODAL --- */}
      <SparkQuestionModal
        isOpen={isSparkModalOpen}
        onClose={() => setIsSparkModalOpen(false)}
        onSelectQuestion={handleSelectSparkQuestion}
      />

      {/* --- HIDE CARD CONFIRMATION DIALOG MODAL --- */}
      {showHideConfirmDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
          onClick={() => setShowHideConfirmDialog(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-5 animate-scale-in relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
                  <EyeOff className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                    Hide Story Spark Card?
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
                    Remove this writing ideas banner above the Story Editor
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowHideConfirmDialog(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-300 font-serif leading-relaxed">
              Are you sure you want to hide the <strong>Story Spark Card</strong> above the Story Editor?
            </p>

            <div className="p-3.5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200 font-serif">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Note:</strong> You can reactivate this card at any time via <strong>My Preferences</strong> (<code>mbrPreferences</code>) under <strong>Workspace &amp; UI Preferences → Display &amp; Card Preferences</strong>.
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowHideConfirmDialog(false)}
                disabled={isHidingCard}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleConfirmHideCard}
                disabled={isHidingCard}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs hover:shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>{isHidingCard ? 'Hiding...' : 'Hide Card'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
