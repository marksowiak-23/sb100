/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { taskApi } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import PreferencesPageHeaderPanel from './PreferencesPageHeaderPanel';

import { 
  MbrPreferencesFeatureProps, 
  PreferencesSubTab, 
  WriterPersona, 
  FALLBACK_PERSONAS 
} from '../types';
import PreferencesHeader from './PreferencesHeader';
import PreferencesNavigationMenu from './PreferencesNavigationMenu';
import PreferencesGuidancePanel from './PreferencesGuidancePanel';
import StoryMatePersonaPanel from './StoryMatePersonaPanel';
import WorkspacePreferencesPanel from './WorkspacePreferencesPanel';
import NotificationsPreferencesPanel from './NotificationsPreferencesPanel';
import { useCoachMarks } from '@/src/features/coachMarks';

export default function MbrPreferencesFeature({ isSandbox, onClickBack, onDirtyChange }: MbrPreferencesFeatureProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotification, setSavedNotification] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { requestAutoTour } = useCoachMarks();

  useEffect(() => {
    return requestAutoTour('preferences_tour', {
      delayMs: 900,
      blocked: loading
    });
  }, [requestAutoTour, loading]);

  // Active sub-tab state: 'story-mate' or 'workspace'
  const [activeSubTab, setActiveSubTab] = useState<PreferencesSubTab>('story-mate');
  const [requirePersonaChoice, setRequirePersonaChoice] = useState<boolean>(false);
  const [personaRequiredAlert, setPersonaRequiredAlert] = useState<boolean>(false);

  const [mbrId, setMbrId] = useState<string>('9edb4311-a4bc-428a-8317-833f0f08fea1');
  const [mbrPrefId, setMbrPrefId] = useState<string | null>(null);
  const [personas, setPersonas] = useState<WriterPersona[]>([]);
  
  // Selected preference options state
  const [selectedWriterId, setSelectedWriterId] = useState<string>('');
  const [selectedTheme, setSelectedTheme] = useState<string>('System');
  const [notificationsInd, setNotificationsInd] = useState<boolean>(true);
  const [autoSaveInd, setAutoSaveInd] = useState<boolean>(true);
  const [connReqNotifyInd, setConnReqNotifyInd] = useState<boolean>(true);
  const [storyPubNotifyInd, setStoryPubNotifyInd] = useState<boolean>(true);
  const [storyLikeNotifyInd, setStoryLikeNotifyInd] = useState<boolean>(true);
  const [storyCommentNotifyInd, setStoryCommentNotifyInd] = useState<boolean>(true);
  const [supportReplyNotifyInd, setSupportReplyNotifyInd] = useState<boolean>(true);
  const [accountActivityNotifyInd, setAccountActivityNotifyInd] = useState<boolean>(true);
  const [storySparkEmailInd, setStorySparkEmailInd] = useState<boolean>(false);
  const [hideGettingStartedCard, setHideGettingStartedCard] = useState<boolean>(false);
  const [hideEasyStoryWritingCard, setHideEasyStoryWritingCard] = useState<boolean>(false);
  const [hideSiteNavigationIntroCard, setHideSiteNavigationIntroCard] = useState<boolean>(false);
  const [hideHowToAuthorCard, setHideHowToAuthorCard] = useState<boolean>(false);
  const [hideStorySparkCard, setHideStorySparkCard] = useState<boolean>(false);
  const [coachMarksDisabled, setCoachMarksDisabled] = useState<boolean>(false);
  const [completedCoachToursCount, setCompletedCoachToursCount] = useState<number>(0);
  const [resetCoachToursPending, setResetCoachToursPending] = useState<boolean>(false);
  const [fontScale, setFontScale] = useState<'standard' | 'large' | 'xlarge'>(() => {
    try {
      const saved = sessionStorage.getItem('sb_font_scale') || localStorage.getItem('sb_font_scale');
      if (saved === 'standard' || saved === 'large' || saved === 'xlarge') return saved;
    } catch {}
    return 'standard';
  });

  // Initial reference state
  const [initialPrefs, setInitialPrefs] = useState({
    selectedWriterId: '',
    selectedTheme: 'System',
    notificationsInd: true,
    autoSaveInd: true,
    connReqNotifyInd: true,
    storyPubNotifyInd: true,
    storyLikeNotifyInd: true,
    storyCommentNotifyInd: true,
    supportReplyNotifyInd: true,
    accountActivityNotifyInd: true,
    storySparkEmailInd: false,
    hideGettingStartedCard: false,
    hideEasyStoryWritingCard: false,
    hideSiteNavigationIntroCard: false,
    hideHowToAuthorCard: false,
    hideStorySparkCard: false,
    coachMarksDisabled: false,
    completedCoachToursCount: 0,
    fontScale: 'standard' as 'standard' | 'large' | 'xlarge'
  });

  // Calculate dirty states per sub-panel
  const isStoryMateDirty = useMemo(() => {
    return selectedWriterId !== initialPrefs.selectedWriterId;
  }, [selectedWriterId, initialPrefs.selectedWriterId]);

  const isWorkspaceDirty = useMemo(() => {
    return (
      selectedTheme !== initialPrefs.selectedTheme ||
      autoSaveInd !== initialPrefs.autoSaveInd ||
      hideGettingStartedCard !== initialPrefs.hideGettingStartedCard ||
      hideEasyStoryWritingCard !== initialPrefs.hideEasyStoryWritingCard ||
      hideSiteNavigationIntroCard !== initialPrefs.hideSiteNavigationIntroCard ||
      hideHowToAuthorCard !== initialPrefs.hideHowToAuthorCard ||
      hideStorySparkCard !== initialPrefs.hideStorySparkCard ||
      coachMarksDisabled !== initialPrefs.coachMarksDisabled ||
      resetCoachToursPending ||
      fontScale !== initialPrefs.fontScale
    );
  }, [selectedTheme, autoSaveInd, hideGettingStartedCard, hideEasyStoryWritingCard, hideSiteNavigationIntroCard, hideHowToAuthorCard, hideStorySparkCard, coachMarksDisabled, resetCoachToursPending, fontScale, initialPrefs]);

  const isNotificationsDirty = useMemo(() => {
    return (
      notificationsInd !== initialPrefs.notificationsInd ||
      connReqNotifyInd !== initialPrefs.connReqNotifyInd ||
      storyPubNotifyInd !== initialPrefs.storyPubNotifyInd ||
      storyLikeNotifyInd !== initialPrefs.storyLikeNotifyInd ||
      storyCommentNotifyInd !== initialPrefs.storyCommentNotifyInd ||
      supportReplyNotifyInd !== initialPrefs.supportReplyNotifyInd ||
      accountActivityNotifyInd !== initialPrefs.accountActivityNotifyInd ||
      storySparkEmailInd !== initialPrefs.storySparkEmailInd
    );
  }, [
    notificationsInd,
    connReqNotifyInd,
    storyPubNotifyInd,
    storyLikeNotifyInd,
    storyCommentNotifyInd,
    supportReplyNotifyInd,
    accountActivityNotifyInd,
    storySparkEmailInd,
    initialPrefs
  ]);

  const isDirty = useMemo(() => {
    return isStoryMateDirty || isWorkspaceDirty || isNotificationsDirty;
  }, [isStoryMateDirty, isWorkspaceDirty, isNotificationsDirty]);

  // Clean up auto-save notification timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Sync dirty state with parent handler
  useEffect(() => {
    if (onDirtyChange) {
      onDirtyChange(isDirty);
    }
  }, [isDirty, onDirtyChange]);

  // Handle unload browser protection
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  // Load preferences and writer personas on mount
  useEffect(() => {
    loadPreferences();
  }, [isSandbox]);

  const loadPreferences = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch Writer Personas
      let writerList: WriterPersona[] = [];
      try {
        if (!isSandbox) {
          writerList = await taskApi.getChWriters();
        }
      } catch (e) {
        console.warn("Could not fetch DB chWriters, using fallback personas:", e);
      }
      if (!writerList || writerList.length === 0) {
        writerList = FALLBACK_PERSONAS;
      }
      setPersonas(writerList);

      // 2. Fetch logged-in user profile ID
      let currentMbrId = '299da1e4-a233-4333-ab7c-b9ca64b6b7d4'; // Mark Sowiak default
      const storedMbr = sessionStorage.getItem('mbr');
      const userStr = sessionStorage.getItem('user');
      if (storedMbr) {
        try {
          const parsed = JSON.parse(storedMbr);
          if (parsed.mbrId) currentMbrId = parsed.mbrId;
        } catch {}
      } else if (userStr && !isSandbox) {
        try {
          const u = JSON.parse(userStr);
          const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
          if (mbrProfile && mbrProfile.mbrId) {
            currentMbrId = mbrProfile.mbrId;
          }
        } catch (e) {
          console.warn("Could not retrieve member ID, falling back to default:", e);
        }
      }
      setMbrId(currentMbrId);

      // 3. Fetch Member Preferences Record
      let prefRecord: any = null;
      if (isSandbox) {
        const saved = sessionStorage.getItem('sandbox_mbr_preferences');
        if (saved) {
          prefRecord = JSON.parse(saved);
        }
      } else {
        try {
          prefRecord = await taskApi.getMemberPreferences(currentMbrId);
        } catch (e) {
          console.log("No existing preferences record found, initializing defaults.");
        }
      }

      // Respect active applied theme from DOM or sessionStorage without mutating active theme
      const currentAppliedTheme = document.documentElement.getAttribute('data-theme') || sessionStorage.getItem('mbrPrefTheme') || sessionStorage.getItem('theme') || prefRecord?.mbrPrefTheme || 'Default';
      const activeTheme = (currentAppliedTheme === 'System' || currentAppliedTheme === 'Light') ? 'Default' : currentAppliedTheme;

      const cameFromGettingStarted =
        typeof window !== 'undefined' &&
        sessionStorage.getItem('sb_require_storymate_persona') === 'true';
      const hasSavedWriter = Boolean(prefRecord?.chWriterId);
      const mustChoosePersona = cameFromGettingStarted && !hasSavedWriter;
      if (!mustChoosePersona) {
        try {
          sessionStorage.removeItem('sb_require_storymate_persona');
        } catch {}
      }
      setRequirePersonaChoice(mustChoosePersona);
      if (mustChoosePersona) {
        setActiveSubTab('story-mate');
      }

      // Do not pre-select a default persona when the member has not chosen one yet
      const defaultWriter = hasSavedWriter ? prefRecord.chWriterId : '';
      const defaultNotif = prefRecord?.mbrPrefNotificationsInd ?? true;
      const defaultAutoSave = prefRecord?.mbrPrefAutoSaveInd ?? true;
      const defaultConnReqNotify = prefRecord?.mbrPrefConnReqNotifyInd ?? true;
      const defaultStoryPubNotify = prefRecord?.mbrPrefStoryPubNotifyInd ?? true;
      const defaultStorySparkEmail = prefRecord?.mbrPrefStorySparkEmailInd ?? false;

      let parsedJson: any = {};
      if (prefRecord?.mbrPrefJson) {
        try {
          parsedJson = typeof prefRecord.mbrPrefJson === 'string' ? JSON.parse(prefRecord.mbrPrefJson) : prefRecord.mbrPrefJson;
        } catch (e) {
          console.warn("Could not parse mbrPrefJson:", e);
        }
      }
      const defaultHideGettingStarted = Boolean(parsedJson?.hideGettingStartedCard);
      const defaultHideEasyStoryWriting = Boolean(parsedJson?.hideEasyStoryWritingCard);
      const defaultHideSiteNavigationIntro = Boolean(parsedJson?.hideSiteNavigationIntroCard);
      const defaultHideHowToAuthor = Boolean(parsedJson?.hideHowToAuthorCard);
      const defaultHideStorySpark = Boolean(parsedJson?.hideStorySparkCard);
      const defaultCoachMarksDisabled = Boolean(parsedJson?.coachMarksDisabled);
      const defaultStoryLikeNotify = parsedJson?.storyLikeNotifyInd !== false;
      const defaultStoryCommentNotify = parsedJson?.storyCommentNotifyInd !== false;
      const defaultSupportReplyNotify = parsedJson?.supportReplyNotifyInd !== false;
      const defaultAccountActivityNotify = parsedJson?.accountActivityNotifyInd !== false;
      const defaultCompletedCoachTours: string[] = Array.isArray(parsedJson?.completedCoachTours)
        ? parsedJson.completedCoachTours
        : [];
      const rawFontScale = parsedJson?.fontScale || sessionStorage.getItem('sb_font_scale') || localStorage.getItem('sb_font_scale') || 'standard';
      const defaultFontScale: 'standard' | 'large' | 'xlarge' =
        rawFontScale === 'large' || rawFontScale === 'xlarge' ? rawFontScale : 'standard';

      sessionStorage.setItem(`sb_pref_json_${currentMbrId}`, JSON.stringify(parsedJson || {}));
      sessionStorage.setItem(`sb_hide_getting_started_${currentMbrId}`, JSON.stringify(defaultHideGettingStarted));
      sessionStorage.setItem(`sb_hide_easy_story_writing_${currentMbrId}`, JSON.stringify(defaultHideEasyStoryWriting));
      sessionStorage.setItem(`sb_hide_site_nav_intro_${currentMbrId}`, JSON.stringify(defaultHideSiteNavigationIntro));
      sessionStorage.setItem(`sb_hide_howto_author_${currentMbrId}`, JSON.stringify(defaultHideHowToAuthor));
      sessionStorage.setItem(`sb_hide_story_spark_${currentMbrId}`, JSON.stringify(defaultHideStorySpark));
      sessionStorage.setItem(`sb_coach_marks_disabled_${currentMbrId}`, JSON.stringify(defaultCoachMarksDisabled));
      sessionStorage.setItem('sb_font_scale', defaultFontScale);
      localStorage.setItem('sb_font_scale', defaultFontScale);
      document.documentElement.setAttribute('data-font-scale', defaultFontScale);

      setMbrPrefId(prefRecord?.mbrPrefId || null);
      setSelectedWriterId(defaultWriter);
      setSelectedTheme(activeTheme);
      setNotificationsInd(defaultNotif);
      setAutoSaveInd(defaultAutoSave);
      setConnReqNotifyInd(defaultConnReqNotify);
      setStoryPubNotifyInd(defaultStoryPubNotify);
      setStoryLikeNotifyInd(defaultStoryLikeNotify);
      setStoryCommentNotifyInd(defaultStoryCommentNotify);
      setSupportReplyNotifyInd(defaultSupportReplyNotify);
      setAccountActivityNotifyInd(defaultAccountActivityNotify);
      setStorySparkEmailInd(defaultStorySparkEmail);
      setHideGettingStartedCard(defaultHideGettingStarted);
      setHideEasyStoryWritingCard(defaultHideEasyStoryWriting);
      setHideSiteNavigationIntroCard(defaultHideSiteNavigationIntro);
      setHideHowToAuthorCard(defaultHideHowToAuthor);
      setHideStorySparkCard(defaultHideStorySpark);
      setCoachMarksDisabled(defaultCoachMarksDisabled);
      setCompletedCoachToursCount(defaultCompletedCoachTours.length);
      setResetCoachToursPending(false);
      setFontScale(defaultFontScale);

      setInitialPrefs({
        selectedWriterId: defaultWriter,
        selectedTheme: activeTheme,
        notificationsInd: defaultNotif,
        autoSaveInd: defaultAutoSave,
        connReqNotifyInd: defaultConnReqNotify,
        storyPubNotifyInd: defaultStoryPubNotify,
        storyLikeNotifyInd: defaultStoryLikeNotify,
        storyCommentNotifyInd: defaultStoryCommentNotify,
        supportReplyNotifyInd: defaultSupportReplyNotify,
        accountActivityNotifyInd: defaultAccountActivityNotify,
        storySparkEmailInd: defaultStorySparkEmail,
        hideGettingStartedCard: defaultHideGettingStarted,
        hideEasyStoryWritingCard: defaultHideEasyStoryWriting,
        hideSiteNavigationIntroCard: defaultHideSiteNavigationIntro,
        hideHowToAuthorCard: defaultHideHowToAuthor,
        hideStorySparkCard: defaultHideStorySpark,
        coachMarksDisabled: defaultCoachMarksDisabled,
        completedCoachToursCount: defaultCompletedCoachTours.length,
        fontScale: defaultFontScale
      });

    } catch (err: any) {
      setError(`Failed to load member preferences: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // --- EXPLICIT SAVE OPERATION ---
  const savePreferencesChange = async (updates: {
    chWriterId?: string;
    mbrPrefTheme?: string;
    mbrPrefNotificationsInd?: boolean;
    mbrPrefAutoSaveInd?: boolean;
    mbrPrefConnReqNotifyInd?: boolean;
    mbrPrefStoryPubNotifyInd?: boolean;
    mbrPrefStorySparkEmailInd?: boolean;
    storyLikeNotifyInd?: boolean;
    storyCommentNotifyInd?: boolean;
    supportReplyNotifyInd?: boolean;
    accountActivityNotifyInd?: boolean;
    hideGettingStartedCard?: boolean;
    hideEasyStoryWritingCard?: boolean;
    hideSiteNavigationIntroCard?: boolean;
    hideHowToAuthorCard?: boolean;
    hideStorySparkCard?: boolean;
    coachMarksDisabled?: boolean;
    completedCoachTours?: string[];
    fontScale?: 'standard' | 'large' | 'xlarge';
  } = {}): Promise<boolean> => {
    setSaving(true);
    setError(null);

    const targetMbrId = mbrId || '299da1e4-a233-4333-ab7c-b9ca64b6b7d4';
    const newWriterId = updates.chWriterId !== undefined ? updates.chWriterId : selectedWriterId;
    const newTheme = updates.mbrPrefTheme !== undefined ? updates.mbrPrefTheme : selectedTheme;
    const newNotif = updates.mbrPrefNotificationsInd !== undefined ? updates.mbrPrefNotificationsInd : notificationsInd;
    const newAutoSave = updates.mbrPrefAutoSaveInd !== undefined ? updates.mbrPrefAutoSaveInd : autoSaveInd;
    const newConnReqNotify = updates.mbrPrefConnReqNotifyInd !== undefined ? updates.mbrPrefConnReqNotifyInd : connReqNotifyInd;
    const newStoryPubNotify = updates.mbrPrefStoryPubNotifyInd !== undefined ? updates.mbrPrefStoryPubNotifyInd : storyPubNotifyInd;
    const newStorySparkEmail = updates.mbrPrefStorySparkEmailInd !== undefined ? updates.mbrPrefStorySparkEmailInd : storySparkEmailInd;
    const newStoryLikeNotify = updates.storyLikeNotifyInd !== undefined ? updates.storyLikeNotifyInd : storyLikeNotifyInd;
    const newStoryCommentNotify = updates.storyCommentNotifyInd !== undefined ? updates.storyCommentNotifyInd : storyCommentNotifyInd;
    const newSupportReplyNotify = updates.supportReplyNotifyInd !== undefined ? updates.supportReplyNotifyInd : supportReplyNotifyInd;
    const newAccountActivityNotify = updates.accountActivityNotifyInd !== undefined ? updates.accountActivityNotifyInd : accountActivityNotifyInd;
    const newHideGettingStarted = updates.hideGettingStartedCard !== undefined ? updates.hideGettingStartedCard : hideGettingStartedCard;
    const newHideEasyStoryWriting = updates.hideEasyStoryWritingCard !== undefined ? updates.hideEasyStoryWritingCard : hideEasyStoryWritingCard;
    const newHideSiteNavigationIntro = updates.hideSiteNavigationIntroCard !== undefined ? updates.hideSiteNavigationIntroCard : hideSiteNavigationIntroCard;
    const newHideHowToAuthor = updates.hideHowToAuthorCard !== undefined ? updates.hideHowToAuthorCard : hideHowToAuthorCard;
    const newHideStorySpark = updates.hideStorySparkCard !== undefined ? updates.hideStorySparkCard : hideStorySparkCard;
    const newCoachMarksDisabled = updates.coachMarksDisabled !== undefined ? updates.coachMarksDisabled : coachMarksDisabled;
    const newFontScale = updates.fontScale !== undefined ? updates.fontScale : fontScale;
    const completedToursUpdate = updates.completedCoachTours !== undefined
      ? updates.completedCoachTours
      : (resetCoachToursPending ? [] : undefined);

    try {
      let currentJsonObj: any = {};
      const cachedJson = sessionStorage.getItem(`sb_pref_json_${targetMbrId}`);
      if (cachedJson) {
        try {
          currentJsonObj = JSON.parse(cachedJson);
        } catch {}
      }
      currentJsonObj.hideGettingStartedCard = newHideGettingStarted;
      currentJsonObj.hideEasyStoryWritingCard = newHideEasyStoryWriting;
      currentJsonObj.hideSiteNavigationIntroCard = newHideSiteNavigationIntro;
      currentJsonObj.hideHowToAuthorCard = newHideHowToAuthor;
      currentJsonObj.hideStorySparkCard = newHideStorySpark;
      currentJsonObj.coachMarksDisabled = newCoachMarksDisabled;
      currentJsonObj.fontScale = newFontScale;
      currentJsonObj.storyLikeNotifyInd = newStoryLikeNotify;
      currentJsonObj.storyCommentNotifyInd = newStoryCommentNotify;
      currentJsonObj.supportReplyNotifyInd = newSupportReplyNotify;
      currentJsonObj.accountActivityNotifyInd = newAccountActivityNotify;
      if (completedToursUpdate !== undefined) {
        currentJsonObj.completedCoachTours = completedToursUpdate;
      }

      const payload = {
        mbrId: targetMbrId,
        chWriterId: newWriterId || null,
        mbrPrefTheme: newTheme,
        mbrPrefNotificationsInd: newNotif,
        mbrPrefAutoSaveInd: newAutoSave,
        mbrPrefConnReqNotifyInd: newConnReqNotify,
        mbrPrefStoryPubNotifyInd: newStoryPubNotify,
        mbrPrefStorySparkEmailInd: newStorySparkEmail,
        mbrPrefJson: JSON.stringify(currentJsonObj)
      };

      sessionStorage.setItem('mbrPrefTheme', newTheme);
      sessionStorage.setItem('theme', newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
      document.documentElement.classList.toggle('dark', ['Dark', 'Rustic', 'Luxury', 'Tech'].includes(newTheme));
      window.dispatchEvent(new Event('theme-changed'));

      sessionStorage.setItem('sb_font_scale', newFontScale);
      localStorage.setItem('sb_font_scale', newFontScale);
      document.documentElement.setAttribute('data-font-scale', newFontScale);

      sessionStorage.setItem(`sb_pref_json_${targetMbrId}`, JSON.stringify(currentJsonObj));
      sessionStorage.setItem(`sb_hide_getting_started_${targetMbrId}`, JSON.stringify(newHideGettingStarted));
      sessionStorage.setItem(`sb_hide_easy_story_writing_${targetMbrId}`, JSON.stringify(newHideEasyStoryWriting));
      sessionStorage.setItem(`sb_hide_site_nav_intro_${targetMbrId}`, JSON.stringify(newHideSiteNavigationIntro));
      sessionStorage.setItem(`sb_hide_howto_author_${targetMbrId}`, JSON.stringify(newHideHowToAuthor));
      sessionStorage.setItem(`sb_hide_story_spark_${targetMbrId}`, JSON.stringify(newHideStorySpark));
      sessionStorage.setItem(`sb_coach_marks_disabled_${targetMbrId}`, JSON.stringify(newCoachMarksDisabled));
      window.dispatchEvent(new CustomEvent('preferences-changed', {
        detail: {
          mbrId: targetMbrId,
          hideGettingStartedCard: newHideGettingStarted,
          hideEasyStoryWritingCard: newHideEasyStoryWriting,
          hideSiteNavigationIntroCard: newHideSiteNavigationIntro,
          hideHowToAuthorCard: newHideHowToAuthor,
          hideStorySparkCard: newHideStorySpark,
          coachMarksDisabled: newCoachMarksDisabled,
          fontScale: newFontScale,
          ...(completedToursUpdate !== undefined
            ? { completedCoachTours: completedToursUpdate }
            : {})
        }
      }));

      if (isSandbox) {
        const updatedPref = { ...payload, mbrPrefId: mbrPrefId || 'sandbox-pref-id' };
        sessionStorage.setItem('sandbox_mbr_preferences', JSON.stringify(updatedPref));
        setMbrPrefId(updatedPref.mbrPrefId);
      } else {
        const res = await taskApi.saveMemberPreferences(mbrPrefId, payload);
        if (res && res.mbrPrefId) {
          setMbrPrefId(res.mbrPrefId);
          sessionStorage.setItem('mbrPreferences', JSON.stringify(res));
        }
      }

      const nextCompletedToursCount = completedToursUpdate !== undefined
        ? completedToursUpdate.length
        : completedCoachToursCount;
      setCompletedCoachToursCount(nextCompletedToursCount);
      setResetCoachToursPending(false);

      setInitialPrefs({
        selectedWriterId: newWriterId,
        selectedTheme: newTheme,
        notificationsInd: newNotif,
        autoSaveInd: newAutoSave,
        connReqNotifyInd: newConnReqNotify,
        storyPubNotifyInd: newStoryPubNotify,
        storyLikeNotifyInd: newStoryLikeNotify,
        storyCommentNotifyInd: newStoryCommentNotify,
        supportReplyNotifyInd: newSupportReplyNotify,
        accountActivityNotifyInd: newAccountActivityNotify,
        storySparkEmailInd: newStorySparkEmail,
        hideGettingStartedCard: newHideGettingStarted,
        hideEasyStoryWritingCard: newHideEasyStoryWriting,
        hideSiteNavigationIntroCard: newHideSiteNavigationIntro,
        hideHowToAuthorCard: newHideHowToAuthor,
        hideStorySparkCard: newHideStorySpark,
        coachMarksDisabled: newCoachMarksDisabled,
        completedCoachToursCount: nextCompletedToursCount,
        fontScale: newFontScale
      });

      if (onDirtyChange) {
        onDirtyChange(false);
      }

      // If the member has now chosen and saved a StoryMate persona, lift the onboarding navigation guard
      if (newWriterId) {
        try {
          sessionStorage.removeItem('sb_require_storymate_persona');
        } catch {}
        setRequirePersonaChoice(false);
        setPersonaRequiredAlert(false);
      }

      // Pulse 'Changes saved' message then fade it out
      setSavedNotification(true);
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      saveTimeoutRef.current = setTimeout(() => {
        setSavedNotification(false);
      }, 2500);

      return true;
    } catch (err: any) {
      console.error("Error saving member preferences:", err);
      setError(`Failed to save preferences: ${err.message}`);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const applyThemePreview = (theme: string) => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', ['Dark', 'Rustic', 'Luxury', 'Tech'].includes(theme));
  };

  const applyFontScalePreview = (scale: 'standard' | 'large' | 'xlarge') => {
    document.documentElement.setAttribute('data-font-scale', scale);
  };

  const handleSave = async () => {
    if (requirePersonaChoice && !selectedWriterId) {
      setPersonaRequiredAlert(true);
      setError('Please select a StoryMate AI persona before saving.');
      return;
    }
    await savePreferencesChange();
  };

  useEffect(() => {
    if (!requirePersonaChoice) return;
    const onAttemptLeave = () => {
      setActiveSubTab('story-mate');
      setPersonaRequiredAlert(true);
      setError('Please choose a StoryMate AI persona and click Save Preferences before leaving this page.');
    };
    window.addEventListener('attempt-preferences-navigation', onAttemptLeave);
    return () => {
      window.removeEventListener('attempt-preferences-navigation', onAttemptLeave);
    };
  }, [requirePersonaChoice]);

  const handleSelectSubTab = (tab: PreferencesSubTab) => {
    if (requirePersonaChoice && tab !== 'story-mate') {
      setPersonaRequiredAlert(true);
      setError('Please choose a StoryMate AI persona and click Save Preferences first.');
      return;
    }
    setActiveSubTab(tab);
  };

  const handleCancel = () => {
    if (requirePersonaChoice && !initialPrefs.selectedWriterId) {
      setPersonaRequiredAlert(true);
      setError('Please choose a StoryMate AI persona and click Save Preferences before leaving this page.');
      return;
    }
    setSelectedWriterId(initialPrefs.selectedWriterId);
    setSelectedTheme(initialPrefs.selectedTheme);
    applyThemePreview(initialPrefs.selectedTheme);
    setNotificationsInd(initialPrefs.notificationsInd);
    setAutoSaveInd(initialPrefs.autoSaveInd);
    setConnReqNotifyInd(initialPrefs.connReqNotifyInd);
    setStoryPubNotifyInd(initialPrefs.storyPubNotifyInd);
    setStoryLikeNotifyInd(initialPrefs.storyLikeNotifyInd);
    setStoryCommentNotifyInd(initialPrefs.storyCommentNotifyInd);
    setSupportReplyNotifyInd(initialPrefs.supportReplyNotifyInd);
    setAccountActivityNotifyInd(initialPrefs.accountActivityNotifyInd);
    setStorySparkEmailInd(initialPrefs.storySparkEmailInd);
    setHideGettingStartedCard(initialPrefs.hideGettingStartedCard);
    setHideEasyStoryWritingCard(initialPrefs.hideEasyStoryWritingCard);
    setHideSiteNavigationIntroCard(initialPrefs.hideSiteNavigationIntroCard);
    setHideHowToAuthorCard(initialPrefs.hideHowToAuthorCard);
    setHideStorySparkCard(initialPrefs.hideStorySparkCard);
    setCoachMarksDisabled(initialPrefs.coachMarksDisabled);
    setCompletedCoachToursCount(initialPrefs.completedCoachToursCount);
    setResetCoachToursPending(false);
    setFontScale(initialPrefs.fontScale);
    applyFontScalePreview(initialPrefs.fontScale);
    setError(null);
    if (onDirtyChange) {
      onDirtyChange(false);
    }
    if (onClickBack) {
      onClickBack();
    }
  };

  const handleSelectWriterId = (writerId: string) => {
    setSelectedWriterId(writerId);
  };

  const handleSelectTheme = (theme: string) => {
    setSelectedTheme(theme);
    applyThemePreview(theme);
  };

  const handleToggleHideGettingStartedCard = (hide: boolean) => {
    setHideGettingStartedCard(hide);
  };

  const handleToggleHideEasyStoryWritingCard = (hide: boolean) => {
    setHideEasyStoryWritingCard(hide);
  };

  const handleToggleHideSiteNavigationIntroCard = (hide: boolean) => {
    setHideSiteNavigationIntroCard(hide);
  };

  const handleToggleHideHowToAuthorCard = (hide: boolean) => {
    setHideHowToAuthorCard(hide);
  };

  const handleToggleHideStorySparkCard = (hide: boolean) => {
    setHideStorySparkCard(hide);
  };

  const handleToggleCoachMarksDisabled = (disabled: boolean) => {
    setCoachMarksDisabled(disabled);
  };

  const handleResetCoachTours = () => {
    setCoachMarksDisabled(false);
    setCompletedCoachToursCount(0);
    setResetCoachToursPending(true);
  };

  const handleSelectFontScale = (scale: 'standard' | 'large' | 'xlarge') => {
    setFontScale(scale);
    applyFontScalePreview(scale);
  };

  const handleToggleNotificationsInd = (checked: boolean) => {
    setNotificationsInd(checked);
  };

  const handleToggleConnReqNotify = (checked: boolean) => {
    setConnReqNotifyInd(checked);
  };

  const handleToggleStoryPubNotify = (checked: boolean) => {
    setStoryPubNotifyInd(checked);
  };

  const handleToggleStoryLikeNotify = (checked: boolean) => {
    setStoryLikeNotifyInd(checked);
  };

  const handleToggleStoryCommentNotify = (checked: boolean) => {
    setStoryCommentNotifyInd(checked);
  };

  const handleToggleSupportReplyNotify = (checked: boolean) => {
    setSupportReplyNotifyInd(checked);
  };

  const handleToggleAccountActivityNotify = (checked: boolean) => {
    setAccountActivityNotifyInd(checked);
  };

  return (
    <div className="w-full relative">
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          <span className="text-xs font-serif font-medium">Loading preferences...</span>
        </div>
      ) : (
        <div className="w-full space-y-4 lg:space-y-0">
          {/* Mobile Sticky Preferences Navigation Menu (pinned to bottom edge of top header) */}
          <PreferencesNavigationMenu
            variant="mobile"
            activeSubTab={activeSubTab}
            onSelectTab={handleSelectSubTab}
            isStoryMateDirty={isStoryMateDirty}
            isWorkspaceDirty={isWorkspaceDirty}
            isNotificationsDirty={isNotificationsDirty}
          />
          
          {/* --- TWO-COLUMN GRID LAYOUT --- */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6 lg:gap-8 max-w-7xl w-full mx-auto items-start">
            
            {/* LEFT COLUMN: BRAND HEADER & NAVIGATION MENU (Desktop only, sticky on scroll) */}
            <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20 lg:self-start space-y-2.5 sm:space-y-4 lg:space-y-6">
              <PreferencesPageHeaderPanel />
              <div className="hidden lg:block" data-coach-mark="preferences-nav">
                <PreferencesNavigationMenu
                  variant="desktop"
                  activeSubTab={activeSubTab}
                  onSelectTab={handleSelectSubTab}
                  isStoryMateDirty={isStoryMateDirty}
                  isWorkspaceDirty={isWorkspaceDirty}
                  isNotificationsDirty={isNotificationsDirty}
                />
              </div>
              <PreferencesGuidancePanel />
            </aside>

            {/* RIGHT COLUMN: MAIN CONTENT AREA & HEADER */}
            <main className="lg:col-span-8 xl:col-span-9 min-w-0">

              {/* Top Header Navigation with Pulsing Save Notification */}
              <PreferencesHeader
                activeSubTab={activeSubTab}
                savedNotification={savedNotification}
                saving={saving}
                error={error}
                onDismissError={() => setError(null)}
              />

              {/* Active Sub-Panel */}
              <div data-coach-mark="preferences-main-panel">
              {/* Sub-Panel 1: Story Craft Assistant Persona */}
              {activeSubTab === 'story-mate' && (
                <StoryMatePersonaPanel
                  personas={personas}
                  selectedWriterId={selectedWriterId}
                  onSelectWriterId={(id) => {
                    handleSelectWriterId(id);
                    if (personaRequiredAlert) setPersonaRequiredAlert(false);
                    if (error) setError(null);
                  }}
                  requireSelection={requirePersonaChoice}
                  selectionRequiredAlert={personaRequiredAlert}
                  isDirty={isDirty}
                  saving={saving}
                  onSave={handleSave}
                  onCancel={handleCancel}
                />
              )}

              {/* Sub-Panel 2: Workspace & UI Preferences */}
              {activeSubTab === 'workspace' && (
                <WorkspacePreferencesPanel
                  selectedTheme={selectedTheme}
                  onSelectTheme={handleSelectTheme}
                  hideGettingStartedCard={hideGettingStartedCard}
                  onToggleHideGettingStartedCard={handleToggleHideGettingStartedCard}
                  hideEasyStoryWritingCard={hideEasyStoryWritingCard}
                  onToggleHideEasyStoryWritingCard={handleToggleHideEasyStoryWritingCard}
                  hideSiteNavigationIntroCard={hideSiteNavigationIntroCard}
                  onToggleHideSiteNavigationIntroCard={handleToggleHideSiteNavigationIntroCard}
                  hideHowToAuthorCard={hideHowToAuthorCard}
                  onToggleHideHowToAuthorCard={handleToggleHideHowToAuthorCard}
                  hideStorySparkCard={hideStorySparkCard}
                  onToggleHideStorySparkCard={handleToggleHideStorySparkCard}
                  coachMarksDisabled={coachMarksDisabled}
                  onToggleCoachMarksDisabled={handleToggleCoachMarksDisabled}
                  completedCoachToursCount={completedCoachToursCount}
                  onResetCoachTours={handleResetCoachTours}
                  fontScale={fontScale}
                  onSelectFontScale={handleSelectFontScale}
                  isDirty={isDirty}
                  saving={saving}
                  onSave={handleSave}
                  onCancel={handleCancel}
                />
              )}

              {/* Sub-Panel 3: My Notifications */}
              {activeSubTab === 'notifications' && (
                <NotificationsPreferencesPanel
                  notificationsInd={notificationsInd}
                  onToggleNotificationsInd={handleToggleNotificationsInd}
                  connReqNotifyInd={connReqNotifyInd}
                  onToggleConnReqNotify={handleToggleConnReqNotify}
                  storyPubNotifyInd={storyPubNotifyInd}
                  onToggleStoryPubNotify={handleToggleStoryPubNotify}
                  storyLikeNotifyInd={storyLikeNotifyInd}
                  onToggleStoryLikeNotify={handleToggleStoryLikeNotify}
                  storyCommentNotifyInd={storyCommentNotifyInd}
                  onToggleStoryCommentNotify={handleToggleStoryCommentNotify}
                  supportReplyNotifyInd={supportReplyNotifyInd}
                  onToggleSupportReplyNotify={handleToggleSupportReplyNotify}
                  accountActivityNotifyInd={accountActivityNotifyInd}
                  onToggleAccountActivityNotify={handleToggleAccountActivityNotify}
                  storySparkEmailInd={storySparkEmailInd}
                  onToggleStorySparkEmail={(enabled) => setStorySparkEmailInd(enabled)}
                  isDirty={isDirty}
                  saving={saving}
                  onSave={handleSave}
                  onCancel={handleCancel}
                />
              )}
              </div>

            </main>

          </div>

        </div>
      )}

      <AdminComponentTag name="MbrPreferencesFeature" />
    </div>
  );
}
