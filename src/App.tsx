/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Import the React library along with hooks we need.
// - useState: Used to store and update dynamic data (state) that triggers 
//             component re-renders when updated.
// - useEffect: Used to run side effects (fetching data, setting timers, etc.) 
//              outside of rendering.
import React, { useState, useEffect, Suspense, lazy } from 'react';

// Import animation tools from motion. AnimatePresence is used to animate components when they are unmounted/removed.
import { motion, AnimatePresence } from 'motion/react';
import { AlertTriangle, Wrench, X } from 'lucide-react';

import { taskApi, sysConfigApi, storySparkEmailApi, topicSparkApi, HealthCheckResponse } from '@/src/services/api';
import { MaintenanceScreen } from '@/src/components/MaintenanceScreen';
import ExplorePageIntroModal from '@/src/components/ExplorePageIntroModal';
import { userManager } from '@/src/services/userManager';
import {
  consumeGoogleOAuthCallbackParams,
  isGoogleOAuthCallbackUrl,
  GOOGLE_OAUTH_ERROR_STORAGE_KEY
} from '@/src/services/googleAuth';
import {
  consumeAppleOAuthCallbackParams,
  isAppleOAuthCallbackUrl,
  APPLE_OAUTH_ERROR_STORAGE_KEY
} from '@/src/services/appleAuth';
import {
  consumeAdminSsoTicket,
  isAdminSsoCallbackUrl,
  getAdminImpersonationInfo,
} from '@/src/services/adminSsoAuth';
import { analytics } from '@/src/services/analytics';
import { sessionReplayService } from '@/src/services/sessionReplayService';
import { loadSoundConfig } from '@/src/services/soundService';

// Eagerly loaded landing layout & public page (keeps initial Public Page bundle lean)
import MainLayout from '@/src/layouts/MainLayout';
import { PublicPageFeature } from '@/src/features/publicPage';
import { DynamicPanelSlot } from '@/src/components/DynamicPanelSlot';
import type { ProfileSubTab } from '@/src/features/mbrProfilePage/components/ProfileNavigationMenu';
import type { AccountSubTab } from '@/src/features/mbrAccountPage/components/AccountNavigationMenu';

// Code-split all non-landing feature pages so Public Page visitors never download admin/book/editor bundles upfront
const ConnectionSettings = lazy(() => import('@/src/features/adminConnectionsPage').then((m) => ({ default: m.ConnectionSettings })));
const AccountLookup = lazy(() => import('@/src/features/adminUserAdminPage').then((m) => ({ default: m.AccountLookup })));
const MbrHomePageFeature = lazy(() => import('@/src/features/mbrHomePage').then((m) => ({ default: m.MbrHomePageFeature })));
const MbrStoryFeedPageFeature = lazy(() => import('@/src/features/mbrStoryFeedPage').then((m) => ({ default: m.MbrStoryFeedPageFeature })));
const MbrStoryPageFeature = lazy(() => import('@/src/features/mbrStoryPage').then((m) => ({ default: m.MbrStoryPageFeature })));
const StoryPageFeature = lazy(() => import('@/src/features/storyPage').then((m) => ({ default: m.StoryPageFeature })));
const MbrAuthorPageFeature = lazy(() => import('@/src/features/mbrAuthorPage').then((m) => ({ default: m.MbrAuthorPageFeature })));
const MbrLogonPageFeature = lazy(() => import('@/src/features/mbrLogonPage').then((m) => ({ default: m.MbrLogonPageFeature })));
const MbrRegistrationPageFeature = lazy(() => import('@/src/features/mbrRegistrationPage').then((m) => ({ default: m.MbrRegistrationPageFeature })));
const MbrProfileFeature = lazy(() => import('@/src/features/mbrProfilePage').then((m) => ({ default: m.MbrProfileFeature })));
const MbrPreferencesFeature = lazy(() => import('@/src/features/mbrPreferencesPage').then((m) => ({ default: m.MbrPreferencesFeature })));
const MbrPrivacyFeature = lazy(() => import('@/src/features/mbrPrivacySettingsPage').then((m) => ({ default: m.MbrPrivacyFeature })));
const MbrConnectionFeature = lazy(() => import('@/src/features/mbrConnectionPage').then((m) => ({ default: m.MbrConnectionFeature })));
const MbrMailFeature = lazy(() => import('@/src/features/mbrMailPage').then((m) => ({ default: m.MbrMailFeature })));
const DbAdminFeature = lazy(() => import('@/src/features/adminDbPage').then((m) => ({ default: m.DbAdminFeature })));
const AdminCacheManagement = lazy(() => import('@/src/features/adminCachePage').then((m) => ({ default: m.AdminCacheManagement })));
const AdminMediaManagement = lazy(() => import('@/src/features/adminMediaPage').then((m) => ({ default: m.AdminMediaManagement })));
const AdminPropertiesFeature = lazy(() => import('@/src/features/adminProperties').then((m) => ({ default: m.AdminPropertiesFeature })));
const AdminPanelsFeature = lazy(() => import('@/src/features/adminPanelsPage').then((m) => ({ default: m.AdminPanelsFeature })));
const AdminUserAIUsageFeature = lazy(() => import('@/src/features/adminUserAIUsagePage').then((m) => ({ default: m.AdminUserAIUsageFeature })));
const AdminTopicSparksFeature = lazy(() => import('@/src/features/adminTopicSparksPage').then((m) => ({ default: m.AdminTopicSparksFeature })));
const MbrStoryBookGeneratorFeature = lazy(() => import('@/src/features/mbrStoryBookGenerator').then((m) => ({ default: m.MbrStoryBookGeneratorFeature })));
const MbrPhotoBookFeature = lazy(() => import('@/src/features/mbrPhotoBook').then((m) => ({ default: m.MbrPhotoBookFeature })));
const MbrAccountFeature = lazy(() => import('@/src/features/mbrAccountPage').then((m) => ({ default: m.MbrAccountFeature })));
const MbrSecurityFeature = lazy(() => import('@/src/features/mbrSecurityPage').then((m) => ({ default: m.MbrSecurityFeature })));
const MbrHelpFeature = lazy(() => import('@/src/features/mbrHelpPage').then((m) => ({ default: m.MbrHelpFeature })));


// Define a TypeScript type to restrict activeTab to only these string values.
type TabType =
  | 'workspace'
  | 'mbrStoryBookGenerator'
  | 'sbMbrStoryBookGenerator'
  | 'mbrPhotoBook'
  | 'sbMbrPhotoBook'
  | 'photoBook'
  | 'adminConnectionsPage'
  | 'admin-connections'
  | 'settings'
  | 'adminUserAdminPage'
  | 'adminAccountsPage'
  | 'admin-accounts'
  | 'account-settings'
  | 'publicPage'
  | 'sbPublicPage'
  | 'mbrHomePage'
  | 'sbMbrHomePage'
  | 'mbrStoryFeedPage'
  | 'sbMbrStoryFeedPage'
  | 'storyPage'
  | 'sbStoryPage'
  | 'mbrStoryPage'
  | 'sbMbrStoryPage'
  | 'mbrAuthorPage'
  | 'sbMbrAuthorPage'
  | 'mbrLogonPage'
  | 'sbMbrLogon'
  | 'mbrRegistrationPage'
  | 'sbMbrRegister'
  | 'mbrProfilePage'
  | 'mbrProfile'
  | 'mbrPreferencesPage'
  | 'mbrPreferences'
  | 'mbrPrivacySettingsPage'
  | 'mbrPrivacy'
  | 'mbrAccountPage'
  | 'mbrAccount'
  | 'mbrSecurityPage'
  | 'mbrHelpPage'
  | 'mbrConnectionPage'
  | 'mbrConnections'
  | 'mbrMailPage'
  | 'adminDbPage'
  | 'admin-db'
  | 'adminTopicSparksPage'
  | 'topicSparksAdmin'
  | 'admin-topic-sparks'
  | 'adminUserAIUsagePage'
  | 'admin-user-ai-usage'
  | 'adminCachePage'
  | 'adminCacheManagement'
  | 'adminMediaPage'
  | 'adminMedia'
  | 'adminPanelsPage'
  | 'adminProperties'
  | 'adminSystemProperties';

interface NavigationOptions {
  selectedMemberId?: string;
  selectedStoryId?: string | null;
  targetStoryMemberId?: string | null;
  logonType?: 'Google' | 'Apple';
  replace?: boolean;
  skipHistory?: boolean;
}

interface InitialNavState {
  tab: TabType;
  selectedMemberId: string;
  selectedStoryId: string | null;
  targetStoryMemberId: string | null;
  logonType: 'Google' | 'Apple';
}

const getInitialNavState = (): InitialNavState => {
  const defaultState: InitialNavState = {
    tab: 'publicPage',
    selectedMemberId: 'm1',
    selectedStoryId: null,
    targetStoryMemberId: null,
    logonType: 'Google',
  };

  try {
    const isUserLoggedIn = Boolean(
      sessionStorage.getItem('user') ||
      sessionStorage.getItem('sb_current_mbr')
    );

    let savedTab: TabType | null = null;
    let savedMemberId: string | undefined = undefined;
    let savedStoryId: string | null | undefined = undefined;
    let savedTargetMemberId: string | null | undefined = undefined;
    let savedLogonType: ('Google' | 'Apple') | undefined = undefined;

    const histState = window.history.state;
    if (histState && histState.tab) {
      savedTab = histState.tab;
      savedMemberId = histState.selectedMemberId;
      savedStoryId = histState.selectedStoryId;
      savedTargetMemberId = histState.targetStoryMemberId;
      savedLogonType = histState.logonType;
    } else {
      const storedNav = sessionStorage.getItem('sb_active_nav');
      if (storedNav) {
        const parsed = JSON.parse(storedNav);
        if (parsed && parsed.tab) {
          savedTab = parsed.tab;
          savedMemberId = parsed.selectedMemberId;
          savedStoryId = parsed.selectedStoryId;
          savedTargetMemberId = parsed.targetStoryMemberId;
          savedLogonType = parsed.logonType;
        }
      }
    }

    if (isUserLoggedIn && typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlTab = urlParams.get('tab') as TabType | null;
      if (urlTab === 'mbrAccountPage' || urlTab === 'mbrAccount') {
        return {
          tab: 'mbrAccountPage',
          selectedMemberId: savedMemberId || 'm1',
          selectedStoryId: savedStoryId ?? null,
          targetStoryMemberId: savedTargetMemberId ?? null,
          logonType: savedLogonType || 'Google',
        };
      }
      if (urlTab === 'mbrPreferencesPage' || urlTab === 'mbrPreferences') {
        return {
          tab: 'mbrPreferencesPage',
          selectedMemberId: savedMemberId || 'm1',
          selectedStoryId: savedStoryId ?? null,
          targetStoryMemberId: savedTargetMemberId ?? null,
          logonType: savedLogonType || 'Google',
        };
      }
    }

    if (savedTab) {
      if (isUserLoggedIn) {
        // If logged in and saved tab was a sign-in or sign-up page, redirect to member home
        if (
          savedTab === 'mbrLogonPage' ||
          savedTab === 'sbMbrLogon' ||
          savedTab === 'mbrRegistrationPage' ||
          savedTab === 'sbMbrRegister'
        ) {
          savedTab = 'mbrHomePage';
        }
        return {
          tab: savedTab,
          selectedMemberId: savedMemberId || 'm1',
          selectedStoryId: savedStoryId ?? null,
          targetStoryMemberId: savedTargetMemberId ?? null,
          logonType: savedLogonType || 'Google',
        };
      } else {
        // If not logged in and attempted a member-only tab, default to publicPage
        const memberOnlyTabs: TabType[] = [
          'mbrHomePage',
          'sbMbrHomePage',
          'mbrStoryFeedPage',
          'sbMbrStoryFeedPage',
          'mbrAuthorPage',
          'sbMbrAuthorPage',
          'mbrProfilePage',
          'mbrProfile',
          'mbrPreferencesPage',
          'mbrPreferences',
          'mbrPrivacySettingsPage',
          'mbrPrivacy',
          'mbrAccountPage',
          'mbrAccount',
          'mbrSecurityPage',
          'mbrHelpPage',
          'mbrConnectionPage',
          'mbrConnections',
          'mbrMailPage',
        ];
        if (memberOnlyTabs.includes(savedTab)) {
          return defaultState;
        }
        return {
          tab: savedTab,
          selectedMemberId: savedMemberId || 'm1',
          selectedStoryId: savedStoryId ?? null,
          targetStoryMemberId: savedTargetMemberId ?? null,
          logonType: savedLogonType || 'Google',
        };
      }
    }

    if (isUserLoggedIn) {
      return {
        ...defaultState,
        tab: 'mbrHomePage',
      };
    }
  } catch (err) {
    console.warn('Error reading saved navigation state:', err);
  }

  return defaultState;
};

// Module-level singleton promises so React StrictMode double-invoked mount effects
// share the exact same OAuth exchange request without dropping the splash screen.
let _inFlightGoogleLoginPromise: Promise<Awaited<ReturnType<typeof userManager.loginWithGoogle>>> | null = null;
let _inFlightAppleLoginPromise: Promise<Awaited<ReturnType<typeof userManager.loginWithApple>>> | null = null;
let _inFlightAdminSsoPromise: Promise<Awaited<ReturnType<typeof userManager.loginWithAdminSso>>> | null = null;

export default function App() {
  // --- STATE DEFINITIONS ---
  // Restore navigation state if user is logged in and refreshing the page
  const [initialNavState] = useState<InitialNavState>(getInitialNavState);
  const [activeTab, setActiveTab] = useState<TabType>(initialNavState.tab);
  const [previousTab, setPreviousTab] = useState<TabType>(initialNavState.tab);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(initialNavState.selectedMemberId);
  const [selectedStoryId, setSelectedStoryId] = useState<string | null>(initialNavState.selectedStoryId);
  const [targetStoryMemberId, setTargetStoryMemberId] = useState<string | null>(initialNavState.targetStoryMemberId);
  const [logonType, setLogonType] = useState<'Google' | 'Apple'>(initialNavState.logonType);
  
  // Tracks whether the health check network request is currently active.
  const [loading, setLoading] = useState(true);
  
  // Holds any error message strings if backend communication fails.
  const [error, setError] = useState<string | null>(null);
  
  // Stores raw status info returned from the health API endpoint.
  const [apiHealth, setApiHealth] = useState<HealthCheckResponse | null>(null);
  
  // Flag indicating if we are running against mock local data (isSandbox === true) 
  // or a real backend API (isSandbox === false).
  const [isSandbox, setIsSandbox] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('sb_sandbox_maintenance_mode') === 'true';
    } catch {
      return false;
    }
  });
  const [maintenanceModeMsg, setMaintenanceModeMsg] = useState<string>(() => {
    try {
      return sessionStorage.getItem('sb_sandbox_maintenance_mode_msg') || 'Please check back in a few minutes.';
    } catch {
      return 'Please check back in a few minutes.';
    }
  });
  const [checkingMaintenance, setCheckingMaintenance] = useState(false);
  const [maintenanceChecked, setMaintenanceChecked] = useState(false);
  const [completingOAuthProvider, setCompletingOAuthProvider] = useState<'Google' | 'Apple' | 'AdminSSO' | null>(() => {
    if (isGoogleOAuthCallbackUrl()) return 'Google';
    if (isAppleOAuthCallbackUrl()) return 'Apple';
    if (isAdminSsoCallbackUrl()) return 'AdminSSO';
    return null;
  });
  const [authVersion, setAuthVersion] = useState(0);
  const [isProfileDirty, setIsProfileDirty] = useState(false);
  const [profileInitialSubTab, setProfileInitialSubTab] = useState<ProfileSubTab>('profile');
  const [accountInitialSubTab, setAccountInitialSubTab] = useState<AccountSubTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const creditType = params.get('credit_type');
      if (creditType === 'voice') return 'voice-credits';
      if (creditType === 'story') return 'story-credits';
      const storedReturnTab = sessionStorage.getItem('sb_account_return_subtab');
      if (storedReturnTab === 'voice-credits' || storedReturnTab === 'story-credits') {
        return storedReturnTab;
      }
    }
    return 'story-credits';
  });
  const [isConnectionsDirty, setIsConnectionsDirty] = useState(false);
  const [showAppDiscardModal, setShowAppDiscardModal] = useState(false);
  const [pendingTab, setPendingTab] = useState<TabType | null>(null);
  const [sparkUnsubNotice, setSparkUnsubNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Handle ?unsubscribeSpark=<token> and ?sparkId=<uuid> email deep links on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const unsubToken = params.get('unsubscribeSpark');
    const sparkId = params.get('sparkId');

    if (unsubToken) {
      params.delete('unsubscribeSpark');
      const nextSearch = params.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`);
      storySparkEmailApi
        .unsubscribe(unsubToken)
        .then((res) => {
          setSparkUnsubNotice({
            type: 'success',
            message: res.message || 'You have been unsubscribed from Weekly Story Spark Emails.',
          });
        })
        .catch((err) => {
          setSparkUnsubNotice({
            type: 'error',
            message: err?.message || 'Could not process your unsubscribe link. Please update your preference under My Preferences.',
          });
        });
    }

    if (sparkId) {
      try {
        sessionStorage.setItem('sb_pending_spark_id', sparkId);
      } catch {}
      params.delete('sparkId');
      const nextSearch = params.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`);
    }
  }, []);

  // Consume pending ?sparkId=<uuid> deep link once logged in and open Author page pre-seeded with that prompt
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isLoggedIn = Boolean(sessionStorage.getItem('user') || sessionStorage.getItem('sb_token'));
    if (!isLoggedIn) return;
    let pendingSparkId: string | null = null;
    try {
      pendingSparkId = sessionStorage.getItem('sb_pending_spark_id');
    } catch {}
    if (!pendingSparkId) return;

    try {
      sessionStorage.removeItem('sb_pending_spark_id');
    } catch {}

    let cancelled = false;
    (async () => {
      try {
        const [match, topics] = await Promise.all([
          topicSparkApi.getTopicSpark(pendingSparkId),
          taskApi.getTopics(),
        ]);
        if (cancelled || !match) return;
        const matchedTopic = (topics || []).find((t: any) => t.topicId === match.topicId);
        const topicName = matchedTopic?.topicName || matchedTopic?.topicFullName || 'Other';
        const storyTitle = match.sparkTitle || 'My Story';
        const promptText = match.sparkQuestion || '';

        sessionStorage.setItem('sb_author_active_section', topicName);
        sessionStorage.setItem(
          'sb_pending_new_story',
          JSON.stringify({
            topic: topicName,
            derivedTopicName: topicName,
            storyTitle,
            storyContent: '',
            promptSuggestion: promptText,
            anchorTopic: topicName,
            anchorReference: promptText,
          })
        );
        applyNavigation('mbrAuthorPage');
        setTimeout(() => {
          window.dispatchEvent(
            new CustomEvent('author-navigate-section', {
              detail: { section: topicName, prompt: promptText },
            })
          );
          window.dispatchEvent(
            new CustomEvent('initiate-trivia-story', {
              detail: {
                topic: topicName,
                derivedTopicName: topicName,
                storyTitle,
                storyContent: '',
                promptSuggestion: promptText,
                anchorTopic: topicName,
                anchorReference: promptText,
              },
            })
          );
        }, 350);
      } catch (err) {
        console.warn('Could not open deep-linked Story Spark:', err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authVersion]);

  const applyNavigation = (newTab: TabType, options?: NavigationOptions) => {
    setActiveTab((currentTab) => {
      if (newTab !== currentTab) {
        setPreviousTab(currentTab);
      }
      return newTab;
    });

    const nextSelectedMemberId = options?.selectedMemberId !== undefined ? options.selectedMemberId : selectedMemberId;
    let nextSelectedStoryId = options?.selectedStoryId !== undefined ? options.selectedStoryId : selectedStoryId;
    if (options?.selectedStoryId === undefined && newTab !== 'storyPage' && newTab !== 'mbrStoryPage' && newTab !== 'sbMbrStoryPage') {
      nextSelectedStoryId = null;
    }

    let nextTargetStoryMemberId = options?.targetStoryMemberId !== undefined ? options.targetStoryMemberId : targetStoryMemberId;
    if (
      options?.targetStoryMemberId === undefined &&
      newTab !== 'mbrRegistrationPage' &&
      newTab !== 'sbMbrRegister' &&
      newTab !== 'mbrStoryPage' &&
      newTab !== 'sbMbrStoryPage' &&
      newTab !== 'mbrLogonPage' &&
      newTab !== 'sbMbrLogon'
    ) {
      nextTargetStoryMemberId = null;
    }

    const nextLogonType = options?.logonType || logonType;

    if (options?.selectedMemberId !== undefined) {
      setSelectedMemberId(options.selectedMemberId);
    }
    if (options?.selectedStoryId !== undefined) {
      setSelectedStoryId(options.selectedStoryId);
    } else if (newTab !== 'storyPage' && newTab !== 'mbrStoryPage' && newTab !== 'sbMbrStoryPage') {
      setSelectedStoryId(null);
    }
    if (options?.targetStoryMemberId !== undefined) {
      setTargetStoryMemberId(options.targetStoryMemberId);
    } else if (
      newTab !== 'mbrRegistrationPage' &&
      newTab !== 'sbMbrRegister' &&
      newTab !== 'mbrStoryPage' &&
      newTab !== 'sbMbrStoryPage' &&
      newTab !== 'mbrLogonPage' &&
      newTab !== 'sbMbrLogon'
    ) {
      setTargetStoryMemberId(null);
    }
    if (options?.logonType) {
      setLogonType(options.logonType);
    }

    const stateObj = {
      tab: newTab,
      selectedMemberId: nextSelectedMemberId,
      selectedStoryId: nextSelectedStoryId,
      targetStoryMemberId: nextTargetStoryMemberId,
      logonType: nextLogonType
    };

    try {
      sessionStorage.setItem('sb_active_nav', JSON.stringify(stateObj));
    } catch (e) {
      console.warn('Could not persist navigation state to sessionStorage:', e);
    }

    if (!options?.skipHistory) {
      if (options?.replace) {
        window.history.replaceState(stateObj, '', window.location.href);
      } else {
        window.history.pushState(stateObj, '', window.location.href);
      }
    }
  };

  const navigateTo = (newTab: TabType, options?: NavigationOptions) => {
    if (
      (activeTab === 'mbrPreferences' || activeTab === 'mbrPreferencesPage') &&
      newTab !== 'mbrPreferences' &&
      newTab !== 'mbrPreferencesPage' &&
      newTab !== 'publicPage' &&
      sessionStorage.getItem('sb_require_storymate_persona') === 'true'
    ) {
      window.dispatchEvent(new CustomEvent('attempt-preferences-navigation', { detail: { targetTab: newTab } }));
      return;
    }
    if ((activeTab === 'mbrProfile' || activeTab === 'mbrProfilePage') && isProfileDirty && newTab !== 'mbrProfile' && newTab !== 'mbrProfilePage') {
      window.dispatchEvent(new CustomEvent('attempt-profile-navigation', { detail: { targetTab: newTab } }));
      return;
    }
    if ((activeTab === 'mbrConnections' || activeTab === 'mbrConnectionPage') && isConnectionsDirty && newTab !== 'mbrConnections' && newTab !== 'mbrConnectionPage') {
      window.dispatchEvent(new CustomEvent('attempt-connection-navigation', { detail: { targetTab: newTab } }));
      return;
    }

    if (newTab !== 'mbrProfile' && newTab !== 'mbrProfilePage') {
      setProfileInitialSubTab('profile');
    }
    if (newTab !== 'mbrAccount' && newTab !== 'mbrAccountPage') {
      setAccountInitialSubTab('story-credits');
    }

    applyNavigation(newTab, options);
  };

  const forceNavigateAway = (targetTab?: TabType) => {
    setIsProfileDirty(false);
    setIsConnectionsDirty(false);
    setShowAppDiscardModal(false);
    const dest = (targetTab && targetTab !== 'mbrProfile' && targetTab !== 'mbrProfilePage' && targetTab !== 'mbrConnections' && targetTab !== 'mbrConnectionPage' && targetTab !== 'mbrPreferences' && targetTab !== 'mbrPreferencesPage') 
      ? targetTab 
      : (previousTab && previousTab !== 'mbrProfile' && previousTab !== 'mbrProfilePage' && previousTab !== 'mbrConnections' && previousTab !== 'mbrConnectionPage' && previousTab !== 'mbrPreferences' && previousTab !== 'mbrPreferencesPage' ? previousTab : 'mbrHomePage');
    applyNavigation(dest);
  };

  const handleTabChange = (newTab: TabType) => {
    navigateTo(newTab);
  };

  // --- SIDE EFFECTS (useEffect) ---
  // useEffect runs after the component renders on the screen.
  // The second argument is a dependency array:
  // - [] (Empty array): Tells React to run this effect EXACTLY ONCE, when the component initially mounts (loads).
  useEffect(() => {
    // Initialize Google Tag Manager & Google Analytics 4
    analytics.init();

    // Initialize Customer Support Session Replay if member is authenticated (skip during Ops simulation)
    if (!getAdminImpersonationInfo() && !isAdminSsoCallbackUrl()) {
      sessionReplayService.init().catch(() => {});
    }

    loadHealth();

    // Handle same-window Google, Apple, and Operations Admin SSO redirect callbacks
    let isEffectActive = true;
    const googleCallback = consumeGoogleOAuthCallbackParams();
    const appleCallback = !googleCallback ? consumeAppleOAuthCallbackParams() : null;
    const adminSsoTicket = !googleCallback && !appleCallback ? consumeAdminSsoTicket() : null;

    if (googleCallback) {
      if (googleCallback.error) {
        try {
          sessionStorage.setItem(GOOGLE_OAUTH_ERROR_STORAGE_KEY, googleCallback.error);
        } catch {}
        applyNavigation((googleCallback.returnTab as TabType) || 'publicPage', { skipHistory: true });
        setCompletingOAuthProvider(null);
      } else if (googleCallback.code) {
        setCompletingOAuthProvider('Google');
        if (!_inFlightGoogleLoginPromise) {
          _inFlightGoogleLoginPromise = userManager.loginWithGoogle({
            code: googleCallback.code,
            code_verifier: googleCallback.codeVerifier,
            redirect_uri: googleCallback.redirectUri,
          });
        }
        _inFlightGoogleLoginPromise
          .then((result) => {
            if (!isEffectActive) return;
            if (result.success && result.user) {
              try {
                sessionStorage.setItem('user', JSON.stringify(result.user));
              } catch {}
              sessionReplayService.init(result.member?.mbrId).catch(() => {});
              if (googleCallback.targetStoryMemberId) {
                applyNavigation('mbrStoryPage', {
                  selectedMemberId: googleCallback.targetStoryMemberId,
                  targetStoryMemberId: null,
                  replace: true,
                });
              } else {
                applyNavigation('mbrHomePage', { replace: true });
              }
            } else {
              try {
                sessionStorage.setItem(
                  GOOGLE_OAUTH_ERROR_STORAGE_KEY,
                  result.error || 'Google Sign-In failed. Please try again.'
                );
              } catch {}
              applyNavigation((googleCallback.returnTab as TabType) || 'publicPage', { skipHistory: true });
            }
          })
          .catch((err: any) => {
            if (!isEffectActive) return;
            try {
              sessionStorage.setItem(
                GOOGLE_OAUTH_ERROR_STORAGE_KEY,
                err?.message || 'Google Sign-In failed. Please try again.'
              );
            } catch {}
            applyNavigation((googleCallback.returnTab as TabType) || 'publicPage', { skipHistory: true });
          })
          .finally(() => {
            if (!isEffectActive) return;
            setCompletingOAuthProvider(null);
          });
      } else {
        setCompletingOAuthProvider(null);
      }
    } else if (appleCallback) {
      if (appleCallback.error) {
        try {
          sessionStorage.setItem(APPLE_OAUTH_ERROR_STORAGE_KEY, appleCallback.error);
        } catch {}
        applyNavigation((appleCallback.returnTab as TabType) || 'publicPage', { skipHistory: true });
        setCompletingOAuthProvider(null);
      } else if (appleCallback.ticket) {
        setCompletingOAuthProvider('Apple');
        if (!_inFlightAppleLoginPromise) {
          _inFlightAppleLoginPromise = userManager.loginWithApple(appleCallback.ticket);
        }
        _inFlightAppleLoginPromise
          .then((result) => {
            if (!isEffectActive) return;
            if (result.success && result.user) {
              try {
                sessionStorage.setItem('user', JSON.stringify(result.user));
              } catch {}
              sessionReplayService.init(result.member?.mbrId).catch(() => {});
              if (appleCallback.targetStoryMemberId) {
                applyNavigation('mbrStoryPage', {
                  selectedMemberId: appleCallback.targetStoryMemberId,
                  targetStoryMemberId: null,
                  replace: true,
                });
              } else {
                applyNavigation('mbrHomePage', { replace: true });
              }
            } else {
              try {
                sessionStorage.setItem(
                  APPLE_OAUTH_ERROR_STORAGE_KEY,
                  result.error || 'Apple Sign-In failed. Please try again.'
                );
              } catch {}
              applyNavigation((appleCallback.returnTab as TabType) || 'publicPage', { skipHistory: true });
            }
          })
          .catch((err: any) => {
            if (!isEffectActive) return;
            try {
              sessionStorage.setItem(
                APPLE_OAUTH_ERROR_STORAGE_KEY,
                err?.message || 'Apple Sign-In failed. Please try again.'
              );
            } catch {}
            applyNavigation((appleCallback.returnTab as TabType) || 'publicPage', { skipHistory: true });
          })
          .finally(() => {
            if (!isEffectActive) return;
            setCompletingOAuthProvider(null);
          });
      } else {
        setCompletingOAuthProvider(null);
      }
    } else if (adminSsoTicket) {
      setCompletingOAuthProvider('AdminSSO');
      if (!_inFlightAdminSsoPromise) {
        _inFlightAdminSsoPromise = userManager.loginWithAdminSso(adminSsoTicket);
      }
      _inFlightAdminSsoPromise
        .then((result) => {
          if (!isEffectActive) return;
          if (result.success && result.user) {
            try {
              sessionStorage.setItem('user', JSON.stringify(result.user));
            } catch {}
            applyNavigation('mbrHomePage', { replace: true });
          } else {
            applyNavigation('publicPage', { skipHistory: true });
          }
        })
        .catch(() => {
          if (!isEffectActive) return;
          applyNavigation('publicPage', { skipHistory: true });
        })
        .finally(() => {
          if (!isEffectActive) return;
          setCompletingOAuthProvider(null);
        });
    } else {
      setCompletingOAuthProvider(null);
    }

    // 1. Initialize browser history state and session storage for current initial view if not already present
    const currentState = window.history.state;
    const initialObj = {
      tab: activeTab,
      selectedMemberId,
      selectedStoryId,
      targetStoryMemberId,
      logonType
    };

    if (!currentState || !currentState.tab) {
      window.history.replaceState(
        initialObj,
        '',
        window.location.href
      );
    }
    if (!sessionStorage.getItem('sb_active_nav')) {
      try {
        sessionStorage.setItem('sb_active_nav', JSON.stringify(initialObj));
      } catch {}
    }

    // 2. Popstate listener: handles browser Back and Forward navigation within BackStory
    const handlePopState = (event: PopStateEvent) => {
      if (sessionStorage.getItem('sb_require_storymate_persona') === 'true') {
        const stayState = { tab: 'mbrPreferencesPage' as TabType };
        window.history.pushState(stayState, '', window.location.href);
        window.dispatchEvent(new CustomEvent('attempt-preferences-navigation', { detail: { targetTab: event.state?.tab } }));
        return;
      }
      const state = event.state;
      if (state && state.tab) {
        setIsProfileDirty(false);
        setIsConnectionsDirty(false);
        setShowAppDiscardModal(false);

        try {
          sessionStorage.setItem('sb_active_nav', JSON.stringify(state));
        } catch {}

        applyNavigation(state.tab, {
          selectedMemberId: state.selectedMemberId,
          selectedStoryId: state.selectedStoryId,
          targetStoryMemberId: state.targetStoryMemberId,
          logonType: state.logonType,
          skipHistory: true
        });
      } else {
        // Fallback to public landing page if popping past initial entry
        applyNavigation('publicPage', { skipHistory: true });
      }
    };

    window.addEventListener('popstate', handlePopState);

    // Periodically re-check backend health if initially in Sandbox mode
    const healthInterval = setInterval(() => {
      void loadSoundConfig();
      taskApi.checkHealth()
        .then((health) => {
          if (health?.status === 'healthy') {
            setApiHealth(health);
            setIsSandbox(false);
            if (typeof health.maintenance_mode === 'boolean') {
              setMaintenanceMode(health.maintenance_mode);
            }
            if (typeof health.maintenance_mode_msg === 'string' && health.maintenance_mode_msg.trim()) {
              setMaintenanceModeMsg(health.maintenance_mode_msg);
            }
            clearInterval(healthInterval);
          }
        })
        .catch(() => {
          // Backend not ready yet, continue in Sandbox mode
        });
    }, 3000);

    // Synchronize application color theme (Default, Dark, Ocean, Forest, etc.)
    const applyGlobalTheme = () => {
      const savedTheme = sessionStorage.getItem('mbrPrefTheme') || sessionStorage.getItem('theme') || 'Default';
      document.documentElement.setAttribute('data-theme', savedTheme);
      document.documentElement.classList.toggle('dark', ['Dark', 'Rustic', 'Luxury', 'Tech'].includes(savedTheme));
    };

    applyGlobalTheme();
    // Fetch and apply the authenticated user's workspace theme preference from backend/session
    userManager.applyUserThemePreference();

    const handleUserSwitched = () => {
      applyGlobalTheme();
      userManager.applyUserThemePreference();
      setAuthVersion((v) => v + 1);
    };

    const handleMaintenanceChanged = (e: Event) => {
      const custom = e as CustomEvent<{ enabled?: boolean; message?: string }>;
      if (typeof custom.detail?.enabled === 'boolean') {
        setMaintenanceMode(custom.detail.enabled);
      }
      if (typeof custom.detail?.message === 'string') {
        setMaintenanceModeMsg(custom.detail.message.trim() || 'Please check back in a few minutes.');
      }
    };

    window.addEventListener('theme-changed', applyGlobalTheme);
    window.addEventListener('storage', applyGlobalTheme);
    window.addEventListener('user-switched', handleUserSwitched);
    window.addEventListener('maintenance-mode-changed', handleMaintenanceChanged);
    return () => {
      isEffectActive = false;
      clearInterval(healthInterval);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('theme-changed', applyGlobalTheme);
      window.removeEventListener('storage', applyGlobalTheme);
      window.removeEventListener('user-switched', handleUserSwitched);
      window.removeEventListener('maintenance-mode-changed', handleMaintenanceChanged);
    };
  }, []);

  // Google Analytics & GTM: Track virtual page views on SPA view/tab changes
  useEffect(() => {
    const tabName = activeTab || 'workspace';
    const virtualPath = `/${tabName}`;
    const formattedTitle = `BackStory — ${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`;
    analytics.pageView(virtualPath, formattedTitle);
  }, [activeTab]);

  // Helper function to query the backend health check endpoint.
  const loadHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      // Attempt to hit the health check route.
      const health = await taskApi.checkHealth();
      setApiHealth(health);
      setIsSandbox(false); // Successfully reached the backend server.
      if (typeof health.maintenance_mode === 'boolean') {
        setMaintenanceMode(health.maintenance_mode);
        try { sessionStorage.setItem('sb_sandbox_maintenance_mode', String(health.maintenance_mode)); } catch {}
      }
      if (typeof health.maintenance_mode_msg === 'string' && health.maintenance_mode_msg.trim()) {
        setMaintenanceModeMsg(health.maintenance_mode_msg);
        try { sessionStorage.setItem('sb_sandbox_maintenance_mode_msg', health.maintenance_mode_msg); } catch {}
      }
    } catch (err: any) {
      // If the backend fails or times out, we catch the exception and fall back to sandbox mode.
      console.warn("Backend API not reachable, falling back to Sandbox Mode:", err);
      setIsSandbox(true);
      setApiHealth({ status: 'offline', database: 'disconnected' });
    } finally {
      setLoading(false); // Done checking health.
      setMaintenanceChecked(true);
    }
  };

  const handleReadStory = (storyIdOrMemberId: string, authorMemberId?: string) => {
    if (authorMemberId) {
      const isAlreadyOnStoryPage = activeTab === 'storyPage';
      navigateTo('storyPage', {
        selectedStoryId: storyIdOrMemberId,
        selectedMemberId: authorMemberId
      });
      if (isAlreadyOnStoryPage) {
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      }
      return;
    }
    if (activeTab === 'publicPage' || activeTab === 'sbPublicPage') {
      navigateTo('mbrRegistrationPage', {
        selectedMemberId: storyIdOrMemberId,
        targetStoryMemberId: storyIdOrMemberId,
        selectedStoryId: null
      });
    } else {
      navigateTo('mbrStoryPage', {
        selectedMemberId: storyIdOrMemberId,
        targetStoryMemberId: null,
        selectedStoryId: null
      });
    }
  };

  useEffect(() => {
    const handleStoryEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ memberId: string }>;
      if (customEvent.detail?.memberId) {
        handleReadStory(customEvent.detail.memberId);
      }
    };
    const handleProfileEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ subTab?: ProfileSubTab }>;
      setProfileInitialSubTab(customEvent.detail?.subTab || 'profile');
      handleTabChange('mbrProfilePage');
    };
    const handleStoryBookGeneratorEvent = () => {
      navigateTo('mbrStoryBookGenerator');
    };
    const handlePhotoBookEvent = () => {
      navigateTo('mbrPhotoBook');
    };
    const handleAccountEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ subTab?: AccountSubTab }>;
      setAccountInitialSubTab(customEvent.detail?.subTab || 'story-credits');
      handleTabChange('mbrAccountPage');
    };
    const handleNavigateTab = (e: Event) => {
      const customEvent = e as CustomEvent<{ tab: TabType }>;
      if (customEvent.detail?.tab) {
        handleTabChange(customEvent.detail.tab);
      }
    };
    window.addEventListener('open-member-story', handleStoryEvent);
    window.addEventListener('open-member-profile', handleProfileEvent);
    window.addEventListener('open-storybook-generator', handleStoryBookGeneratorEvent);
    window.addEventListener('open-photo-book', handlePhotoBookEvent);
    window.addEventListener('open-member-account', handleAccountEvent);
    window.addEventListener('navigate-tab', handleNavigateTab);
    return () => {
      window.removeEventListener('open-member-story', handleStoryEvent);
      window.removeEventListener('open-member-profile', handleProfileEvent);
      window.removeEventListener('open-storybook-generator', handleStoryBookGeneratorEvent);
      window.removeEventListener('open-photo-book', handlePhotoBookEvent);
      window.removeEventListener('open-member-account', handleAccountEvent);
      window.removeEventListener('navigate-tab', handleNavigateTab);
    };
  }, [activeTab]);

  const isAdminUser = React.useMemo(() => {
    try {
      if (sessionStorage.getItem('sb_current_adm')) return true;
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        const role = String(u?.role || u?.user_role || '').toLowerCase();
        const userType = String(u?.user_typeCd || '').toUpperCase();
        if (
          role === 'admin' ||
          role === 'administrator' ||
          userType === 'ADMIN' ||
          userType === 'SUPPORT' ||
          userType === 'SUPERADMIN' ||
          u?.is_admin === true
        ) {
          return true;
        }
      }
    } catch {}
    return false;
  }, [activeTab, authVersion]);

  const handleCheckMaintenance = async () => {
    setCheckingMaintenance(true);
    try {
      const [modeCfg, msgCfg] = await Promise.all([
        sysConfigApi.getSysConfigByTag('MAINTENANCE_MODE'),
        sysConfigApi.getSysConfigByTag('MAINTENANCE_MODE_MSG').catch(() => null),
      ]);
      setMaintenanceMode(String(modeCfg?.configValue || '').trim().toLowerCase() === 'true');
      if (msgCfg?.configValue && msgCfg.configValue.trim()) {
        setMaintenanceModeMsg(msgCfg.configValue.trim());
      }
    } catch {
      await loadHealth();
    } finally {
      setCheckingMaintenance(false);
    }
  };

  if (
    !maintenanceChecked &&
    !isAdminUser &&
    activeTab !== 'mbrLogonPage' &&
    activeTab !== 'sbMbrLogon'
  ) {
    return (
      <div
        className="min-h-screen bg-[#F6F3ED] flex items-center justify-center"
        aria-busy="true"
        aria-label="Loading BackStory"
      />
    );
  }

  if (
    maintenanceMode &&
    !isAdminUser &&
    activeTab !== 'mbrLogonPage' &&
    activeTab !== 'sbMbrLogon'
  ) {
    return (
      <MaintenanceScreen
        onRefresh={handleCheckMaintenance}
        onAdminSignIn={() => navigateTo('mbrLogonPage')}
        isChecking={checkingMaintenance}
        message={maintenanceModeMsg}
      />
    );
  }

  if (completingOAuthProvider) {
    return (
      <div className="min-h-screen w-full bg-[#F8F6F2] flex items-center justify-center p-6">
        <div className="bg-white border border-[#EFECE7] rounded-3xl px-8 py-7 shadow-xl flex flex-col items-center gap-3.5 text-center max-w-xs w-full">
          <div className="w-9 h-9 rounded-full border-3 border-blue-600 border-t-transparent animate-spin" />
          <p className="font-serif text-base font-bold text-slate-900">
            {completingOAuthProvider === 'AdminSSO'
              ? 'Launching Member Simulation...'
              : `Signing in with ${completingOAuthProvider}...`}
          </p>
          <p className="text-xs text-slate-500 font-serif">Preparing your BackStory workspace</p>
        </div>
      </div>
    );
  }

  // --- RENDERING (JSX) ---
  // App.tsx returns JSX (HTML-like syntax inside Javascript).
  // We compose MainLayout as our primary shell structure, then render the appropriate 
  // screen inside it.
  return (
    <MainLayout
      activeTab={activeTab}
      setActiveTab={handleTabChange}
      isSandbox={isSandbox}
    >
      {maintenanceMode && isAdminUser && (
        <div className="w-full bg-amber-500 text-slate-950 px-4 py-2 text-xs sm:text-sm font-serif font-semibold flex flex-wrap items-center justify-center gap-3 shadow-xs">
          <span className="inline-flex items-center gap-1.5">
            <Wrench className="w-4 h-4 shrink-0" />
            <span>Maintenance Mode is ACTIVE — regular members currently see the maintenance screen.</span>
          </span>
          <button
            type="button"
            onClick={() => handleTabChange('adminProperties')}
            className="px-3 py-1 rounded-lg bg-slate-900 text-amber-300 hover:bg-slate-800 text-xs font-bold transition-colors cursor-pointer"
          >
            Manage Properties
          </button>
        </div>
      )}
      <DynamicPanelSlot location="GLOBAL_TOP" compact className="max-w-7xl mx-auto px-4 pt-3" />
      {/* App-level Unsaved Changes Discard Modal when navigating via top nav tabs */}
      <AnimatePresence>
        {showAppDiscardModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white border border-[#EFECE7] rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl space-y-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAppDiscardModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="font-serif font-bold text-lg text-slate-800">Unsaved Profile Changes</h3>
                <p className="text-xs text-slate-500 font-serif leading-relaxed">
                  You have modified fields on your member profile settings. If you navigate to another page now, your changes will be discarded.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAppDiscardModal(false)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold font-sans transition-all cursor-pointer"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAppDiscardModal(false);
                    setIsProfileDirty(false);
                    if (pendingTab) {
                      applyNavigation(pendingTab);
                      setPendingTab(null);
                    }
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold font-sans transition-all cursor-pointer shadow-xs"
                >
                  Discard & Leave
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* AnimatePresence coordinates transition effects between our screens. */}
      {/* mode="wait" ensures the old screen completes its fade-out before the new one fades in. */}
      {/* onExitComplete resets scroll to top ONLY after the old screen has faded out and unmounted. */}
      <Suspense
        fallback={
          <div className="w-full py-20 flex flex-col items-center justify-center gap-3 text-slate-500 font-serif text-sm">
            <div className="w-7 h-7 rounded-full border-2 border-amber-800/30 border-t-amber-800 animate-spin" />
            <span>Loading page...</span>
          </div>
        }
      >
      <AnimatePresence
        mode="wait"
        onExitComplete={() => {
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
          }
          if (typeof document !== 'undefined') {
            document.documentElement.scrollTop = 0;
            document.body.scrollTop = 0;
          }
        }}
      >
        {/* If the active tab is 'adminConnectionsPage', 'admin-connections' or legacy 'settings', render connection configurations */}
        {(activeTab === 'adminConnectionsPage' || activeTab === 'admin-connections' || activeTab === 'settings') && (
          <motion.div
            key="adminConnectionsPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full flex justify-center"
          >
            <ConnectionSettings isSandbox={isSandbox} />
          </motion.div>
        )}

        {/* If the active tab is 'adminUserAdminPage', 'adminAccountsPage', 'admin-accounts' or legacy 'account-settings', render the user database search UI */}
        {(activeTab === 'adminUserAdminPage' || activeTab === 'adminAccountsPage' || activeTab === 'admin-accounts' || activeTab === 'account-settings') && (
          <motion.div
            key="adminUserAdminPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full flex justify-center"
          >
            <AccountLookup isSandbox={isSandbox} setActiveTab={handleTabChange} />
          </motion.div>
        )}

        {/* If the active tab is 'publicPage' or legacy 'sbPublicPage', render the three-column memoir layout */}
        {(activeTab === 'publicPage' || activeTab === 'sbPublicPage') && (
          <motion.div
            key="publicPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <DynamicPanelSlot location="PUBLIC_HERO" className="max-w-6xl mx-auto px-4 pt-4" />
            <PublicPageFeature
              setActiveTab={(tab) => {
                navigateTo(tab, { targetStoryMemberId: null });
              }}
              onClickReadStory={handleReadStory}
              onSelectLogonType={(type) => {
                navigateTo('mbrLogonPage', { logonType: type, targetStoryMemberId: null });
              }}
            />
          </motion.div>
        )}

        {/* If the active tab is 'mbrHomePage' or legacy 'sbMbrHomePage', render the home page dashboard */}
        {(activeTab === 'mbrHomePage' || activeTab === 'sbMbrHomePage') && (
          <motion.div
            key="mbrHomePage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <DynamicPanelSlot location="MBR_HOME_TOP" className="max-w-6xl mx-auto px-4 pt-4" />
            <MbrHomePageFeature
              onClickReadStory={handleReadStory}
              onClickReadFeedStory={(storyId, authorMbrId) => {
                navigateTo('storyPage', {
                  selectedStoryId: storyId,
                  selectedMemberId: authorMbrId
                });
              }}
              onClickAuthorPage={(initialPrompt, section, trivia) => {
                const targetSection = section || 'Other';
                sessionStorage.setItem('sb_author_active_section', targetSection);
                if (trivia) {
                  const derivedTopicName = trivia.derivedTopicName || trivia.anchorTopic || 'Flashback';
                  const derivedStoryTitle = trivia.headline || trivia.storyTitle || derivedTopicName;
                  const derivedContent = trivia.storyContent || trivia.promptSuggestion || '';
                  const derivedPrompt = trivia.promptSuggestion || trivia.storyContent || trivia.headline || '';

                  sessionStorage.setItem('sb_pending_new_story', JSON.stringify({
                    topic: targetSection,
                    derivedTopicName,
                    storyTitle: derivedStoryTitle,
                    storyContent: derivedContent,
                    promptSuggestion: derivedPrompt,
                    anchorTopic: trivia.anchorTopic || derivedTopicName,
                    anchorReference: trivia.anchorReference || ''
                  }));
                }
                navigateTo('mbrAuthorPage');
                setTimeout(() => {
                  window.dispatchEvent(new CustomEvent('author-navigate-section', {
                    detail: {
                      section: targetSection,
                      prompt: initialPrompt,
                      trivia
                    }
                  }));
                  if (trivia) {
                    const derivedTopicName = trivia.derivedTopicName || trivia.anchorTopic || 'Flashback';
                    const derivedStoryTitle = trivia.headline || trivia.storyTitle || derivedTopicName;
                    window.dispatchEvent(new CustomEvent('initiate-trivia-story', {
                      detail: {
                        section: targetSection,
                        derivedTopicName,
                        storyTitle: derivedStoryTitle,
                        storyContent: trivia.storyContent || trivia.promptSuggestion || '',
                        promptSuggestion: trivia.promptSuggestion || trivia.storyContent || '',
                        trivia
                      }
                    }));
                  }
                }, 100);
              }}
              onNavigate={(tab) => {
                navigateTo(tab as any);
              }}
            />
          </motion.div>
        )}

        {/* If the active tab is 'mbrStoryFeedPage' or legacy 'sbMbrStoryFeedPage', render the member story feed */}
        {(activeTab === 'mbrStoryFeedPage' || activeTab === 'sbMbrStoryFeedPage') && (
          <motion.div
            key="mbrStoryFeedPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <DynamicPanelSlot location="MBR_FEED_TOP" className="max-w-6xl mx-auto px-4 pt-4" />
            <MbrStoryFeedPageFeature
              isSandbox={isSandbox}
              onClickReadStory={(storyId, authorMbrId) => {
                navigateTo('storyPage', {
                  selectedStoryId: storyId,
                  selectedMemberId: authorMbrId
                });
              }}
              onClickViewAuthor={(authorMbrId) => {
                navigateTo('mbrStoryPage', {
                  selectedMemberId: authorMbrId
                });
              }}
              onClickAuthorPage={() => {
                navigateTo('mbrAuthorPage');
              }}
            />
          </motion.div>
        )}

        {/* If the active tab is 'storyPage' or legacy 'sbStoryPage', render the single story reader page */}
        {(activeTab === 'storyPage' || activeTab === 'sbStoryPage') && (
          <motion.div
            key="storyPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <StoryPageFeature
              storyId={selectedStoryId}
              memberId={selectedMemberId}
              isSandbox={isSandbox}
              onClickBack={() => {
                if (previousTab && previousTab !== 'storyPage') {
                  navigateTo(previousTab);
                } else {
                  navigateTo('mbrStoryFeedPage');
                }
              }}
              onClickViewAuthorStorybook={(authorId) => {
                navigateTo('mbrStoryPage', {
                  selectedMemberId: authorId
                });
              }}
            />
          </motion.div>
        )}

        {/* If the active tab is 'mbrStoryPage' or legacy 'sbMbrStoryPage', render the member story biography page */}
        {(activeTab === 'mbrStoryPage' || activeTab === 'sbMbrStoryPage') && (
          <motion.div
            key="mbrStoryPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrStoryPageFeature
              memberId={selectedMemberId}
              previousTab={previousTab}
              initialSection="Profile"
              onClickReadStory={(storyId, authorMbrId) => {
                navigateTo('storyPage', {
                  selectedStoryId: storyId,
                  selectedMemberId: authorMbrId
                });
              }}
              onClickBack={() => {
                if (previousTab && previousTab !== 'mbrStoryPage' && previousTab !== 'sbMbrStoryPage') {
                  navigateTo(previousTab);
                } else {
                  navigateTo('mbrHomePage');
                }
              }}
            />
          </motion.div>
        )}

        {/* If the active tab is 'mbrAuthorPage' or legacy 'sbMbrAuthorPage', render the member co-writer workspace */}
        {(activeTab === 'mbrAuthorPage' || activeTab === 'sbMbrAuthorPage') && (
          <motion.div
            key="mbrAuthorPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <DynamicPanelSlot location="MBR_AUTHOR_TOP" className="max-w-6xl mx-auto px-4 pt-4" />
            <MbrAuthorPageFeature
              isSandbox={isSandbox}
              onClickBack={() => navigateTo('mbrHomePage')}
              onClickAuthorProfile={() => handleTabChange('mbrProfilePage')}
              onOpenStoryBookGenerator={() => navigateTo('mbrStoryBookGenerator')}
              onOpenPhotoBook={() => navigateTo('mbrPhotoBook')}
            />
          </motion.div>
        )}
        {/* If the active tab is 'mbrStoryBookGenerator', render the member StoryBook Generator studio */}
        {(activeTab === 'mbrStoryBookGenerator' || activeTab === 'sbMbrStoryBookGenerator') && (
          <motion.div
            key="mbrStoryBookGenerator-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrStoryBookGeneratorFeature
              isSandbox={isSandbox}
              onClickBack={() => navigateTo('mbrAuthorPage')}
            />
          </motion.div>
        )}
        {/* If the active tab is 'mbrPhotoBook', render the member Photo Book studio */}
        {(activeTab === 'mbrPhotoBook' || activeTab === 'sbMbrPhotoBook' || activeTab === 'photoBook') && (
          <motion.div
            key="mbrPhotoBook-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrPhotoBookFeature
              isSandbox={isSandbox}
              onClickBack={() => navigateTo('mbrAuthorPage')}
            />
          </motion.div>
        )}
        {/* If the active tab is 'mbrLogonPage' or legacy 'sbMbrLogon', render the secure logon screen */}
        {(activeTab === 'mbrLogonPage' || activeTab === 'sbMbrLogon') && (
          <motion.div
            key="mbrLogonPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrLogonPageFeature
              setActiveTab={handleTabChange}
              targetStoryMemberId={targetStoryMemberId}
            />
          </motion.div>
        )}
        {/* If the active tab is 'mbrRegistrationPage' or legacy 'sbMbrRegister', render the member registration screen */}
        {(activeTab === 'mbrRegistrationPage' || activeTab === 'sbMbrRegister') && (
          <motion.div
            key="mbrRegistrationPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrRegistrationPageFeature
              setActiveTab={handleTabChange}
              targetStoryMemberId={targetStoryMemberId}
            />
          </motion.div>
        )}
        {/* If the active tab is 'mbrProfilePage' or legacy 'mbrProfile', render the member profile editing screen */}
        {(activeTab === 'mbrProfilePage' || activeTab === 'mbrProfile') && (
          <motion.div
            key="mbrProfilePage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <DynamicPanelSlot location="MBR_PROFILE_TOP" className="max-w-6xl mx-auto px-4 pt-4" />
            <MbrProfileFeature
              isSandbox={isSandbox}
              onClickBack={(targetTab?: TabType) => forceNavigateAway(targetTab)}
              onDirtyChange={setIsProfileDirty}
              initialSubTab={profileInitialSubTab}
            />
          </motion.div>
        )}
        {/* If the active tab is 'mbrPreferencesPage' or legacy 'mbrPreferences', render the member preferences settings screen */}
        {(activeTab === 'mbrPreferencesPage' || activeTab === 'mbrPreferences') && (
          <motion.div
            key="mbrPreferencesPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrPreferencesFeature
              isSandbox={isSandbox}
              onClickBack={() => forceNavigateAway()}
              onDirtyChange={setIsProfileDirty}
            />
          </motion.div>
        )}
        {/* If the active tab is 'mbrPrivacySettingsPage' or legacy 'mbrPrivacy', render the member privacy & permissions settings screen */}
        {(activeTab === 'mbrPrivacySettingsPage' || activeTab === 'mbrPrivacy') && (
          <motion.div
            key="mbrPrivacySettingsPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrPrivacyFeature
              isSandbox={isSandbox}
              onClickBack={() => forceNavigateAway()}
              onDirtyChange={setIsProfileDirty}
            />
          </motion.div>
        )}
        {/* If the active tab is 'mbrAccountPage' or legacy 'mbrAccount', render the member account & credit ledger screen */}
        {(activeTab === 'mbrAccountPage' || activeTab === 'mbrAccount') && (
          <motion.div
            key="mbrAccountPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <DynamicPanelSlot location="MBR_ACCOUNT_TOP" className="max-w-6xl mx-auto px-4 pt-4" />
            <MbrAccountFeature
              isSandbox={isSandbox}
              onClickBack={() => forceNavigateAway()}
              initialSubTab={accountInitialSubTab}
            />
          </motion.div>
        )}

        {/* Member Security & MFA screen (My Username/Email, My Trusted Devices, My Password) */}
        {activeTab === 'mbrSecurityPage' && (
          <motion.div
            key="mbrSecurityPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrSecurityFeature isSandbox={isSandbox} />
          </motion.div>
        )}

        {/* Member Help Center screen */}
        {activeTab === 'mbrHelpPage' && (
          <motion.div
            key="mbrHelpPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrHelpFeature isSandbox={isSandbox} onNavigateTab={(tab) => handleTabChange(tab as TabType)} />
          </motion.div>
        )}
        {/* If the active tab is 'mbrConnectionPage' or legacy 'mbrConnections', render the member connections & group assignment screen */}
        {(activeTab === 'mbrConnectionPage' || activeTab === 'mbrConnections') && (
          <motion.div
            key="mbrConnectionPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <DynamicPanelSlot location="MBR_CONNECTIONS_TOP" className="max-w-6xl mx-auto px-4 pt-4" />
            <MbrConnectionFeature
              isSandbox={isSandbox}
              onClickBack={() => forceNavigateAway()}
              onDirtyChange={setIsConnectionsDirty}
              onNavigate={handleTabChange}
              onClickReadStory={handleReadStory}
            />
          </motion.div>
        )}
        {/* Member Mail (Private Member-to-Member Messaging Center) */}
        {activeTab === 'mbrMailPage' && (
          <motion.div
            key="mbrMailPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <MbrMailFeature
              isSandbox={isSandbox}
              onClickBack={() => forceNavigateAway()}
            />
          </motion.div>
        )}
        {/* If the active tab is 'adminDbPage' or legacy 'admin-db', render the Database Administration CRUD Center */}
        {(activeTab === 'adminDbPage' || activeTab === 'admin-db') && (
          <motion.div
            key="adminDbPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <DbAdminFeature isSandbox={isSandbox} />
          </motion.div>
        )}
        {/* If the active tab is 'adminTopicSparksPage' or 'topicSparksAdmin', render the Topic Sparks Questions Admin Feature */}
        {(activeTab === 'adminTopicSparksPage' || activeTab === 'topicSparksAdmin' || activeTab === 'admin-topic-sparks') && (
          <motion.div
            key="adminTopicSparksPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <AdminTopicSparksFeature />
          </motion.div>
        )}
        {/* If the active tab is 'adminUserAIUsagePage' or 'admin-user-ai-usage', render the AI Token & Compute Analytics Feature */}
        {(activeTab === 'adminUserAIUsagePage' || activeTab === 'admin-user-ai-usage') && (
          <motion.div
            key="adminUserAIUsagePage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <AdminUserAIUsageFeature isSandbox={isSandbox} />
          </motion.div>
        )}
        {/* If the active tab is 'adminCachePage' or legacy 'adminCacheManagement', render the Admin Cache Management Page */}

        {(activeTab === 'adminCachePage' || activeTab === 'adminCacheManagement') && (
          <motion.div
            key="adminCachePage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <AdminCacheManagement isSandbox={isSandbox} />
          </motion.div>
        )}
        {/* If the active tab is 'adminMediaPage' or legacy 'adminMedia', render the Admin Media Management Page */}
        {(activeTab === 'adminMediaPage' || activeTab === 'adminMedia') && (
          <motion.div
            key="adminMediaPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <AdminMediaManagement isSandbox={isSandbox} />
          </motion.div>
        )}
        {/* Dynamic Site Messaging Panels Admin Console */}
        {activeTab === 'adminPanelsPage' && (
          <motion.div
            key="adminPanelsPage-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <AdminPanelsFeature isSandbox={isSandbox} />
          </motion.div>
        )}
        {/* If the active tab is 'adminProperties' or legacy 'adminSystemProperties', render the Dynamic System Properties Page */}
        {(activeTab === 'adminProperties' || activeTab === 'adminSystemProperties') && (
          <motion.div
            key="adminProperties-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.4 }}
            className="w-full"
          >
            <AdminPropertiesFeature />
          </motion.div>
        )}
      </AnimatePresence>
      </Suspense>
      <ExplorePageIntroModal activeTab={activeTab} />
      {sparkUnsubNotice && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:max-w-md z-[120] rounded-2xl border shadow-xl px-4 py-3.5 flex items-start gap-3 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700">
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-bold ${sparkUnsubNotice.type === 'success' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
              {sparkUnsubNotice.type === 'success' ? 'Email Preference Updated' : 'Unsubscribe Error'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
              {sparkUnsubNotice.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSparkUnsubNotice(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </MainLayout>
  );

}
