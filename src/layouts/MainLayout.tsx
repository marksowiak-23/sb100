/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { User, ChevronDown, ChevronUp, BookOpen, BookMarked, BookText, Shield, Home, Users, Images, MessageSquare, Bell, CheckCircle2, MessageCircle, Menu, X, LogOut } from 'lucide-react';
import { taskApi, resolveMediaUrl, mbrMessageApi, MbrMessageView, mbrNotificationApi } from '@/src/services/api';
import { userManager } from '@/src/services/userManager';
import { getAdminImpersonationInfo, AdminImpersonationInfo } from '@/src/services/adminSsoAuth';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import NotificationsDropdown, { loadSandboxNotifications } from '@/src/components/NotificationsDropdown';
import { useSessionTimeout } from '@/src/hooks/useSessionTimeout';
import { useCompanyName } from '@/src/hooks/useCompanyName';

const SessionTimeoutPanel = React.lazy(() => import('@/src/components/sessionTimeoutPanel'));
const TermsModelPanel = React.lazy(() => import('@/src/components/termsModelPanel'));
const AboutModelPanel = React.lazy(() => import('@/src/components/aboutModelPanel'));
const PrivacyModelPanel = React.lazy(() => import('@/src/components/privacyModelPanel'));

// Restrict values for the tab parameter.
type TabType =
  | 'workspace'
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
  | 'mbrStoryPage'
  | 'sbMbrStoryPage'
  | 'mbrAuthorPage'
  | 'sbMbrAuthorPage'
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
  | 'mbrPhotoBook'
  | 'sbMbrPhotoBook'
  | 'photoBook'
  | 'mbrStoryBookGenerator'
  | 'sbMbrStoryBookGenerator'
  | 'mbrLogonPage'
  | 'sbMbrLogon'
  | 'mbrRegistrationPage'
  | 'sbMbrRegister'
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

// Define the interface (contract) for the props this component expects to receive.
// React components receive data from their parent component via "props" (properties).
interface MainLayoutProps {
  // The value of the active tab.
  activeTab: TabType;
  // A callback function supplied by the parent to update its state when a tab is clicked.
  setActiveTab: (tab: TabType) => void;
  // State representing sandbox environment vs live DB.
  isSandbox: boolean;
  // The child components to render within the layout.
  children: React.ReactNode;
}

/**
 * MainLayout Component
 * Serves as the structural wrapper (shell) for the application.
 * It displays the top navigation header and bottom status footer while displaying nested screen contents in the center.
 */
export default function MainLayout({
  activeTab,
  setActiveTab: onSelectTab,
  isSandbox,
  children
}: MainLayoutProps) {
  const scrollToPageTop = React.useCallback((behavior: ScrollBehavior = 'instant') => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior });
    }
    if (behavior === 'instant' && typeof document !== 'undefined') {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, []);

  const setActiveTab = React.useCallback(
    (tab: TabType) => {
      if (tab === activeTab) {
        // Re-clicking the active tab smoothly scrolls back to top without flashing
        scrollToPageTop('smooth');
        return;
      }
      // Do NOT scroll here; App.tsx resets scroll in AnimatePresence.onExitComplete
      // after the current page finishes fading out so the old page never jumps.
      onSelectTab(tab);
    },
    [activeTab, onSelectTab, scrollToPageTop]
  );

  const [isDropdownOpen, setDropdownOpen] = React.useState(false);
  const companyName = useCompanyName();
  const [mailUnreadCount, setMailUnreadCount] = React.useState(0);
  const [notifUnreadCount, setNotifUnreadCount] = React.useState(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = React.useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isMobileNotificationsOpen, setIsMobileNotificationsOpen] = React.useState(false);
  const [impersonationInfo, setImpersonationInfo] = React.useState<AdminImpersonationInfo | null>(() => getAdminImpersonationInfo());

  React.useEffect(() => {
    const syncImpersonation = () => setImpersonationInfo(getAdminImpersonationInfo());
    window.addEventListener('admin-impersonation-changed', syncImpersonation);
    return () => window.removeEventListener('admin-impersonation-changed', syncImpersonation);
  }, []);
  const [isMobileAccountOpen, setIsMobileAccountOpen] = React.useState(false);
  const [isMobileAdminOpen, setIsMobileAdminOpen] = React.useState(false);
  const easterEggTapRef = React.useRef<{ count: number; lastTap: number }>({ count: 0, lastTap: 0 });

  const handleFooterSecretTap = () => {
    const now = Date.now();
    if (now - easterEggTapRef.current.lastTap > 2500) {
      easterEggTapRef.current.count = 1;
    } else {
      easterEggTapRef.current.count += 1;
    }
    easterEggTapRef.current.lastTap = now;
    if (easterEggTapRef.current.count >= 5) {
      easterEggTapRef.current.count = 0;
      window.dispatchEvent(new CustomEvent('storybook-easter-egg'));
    }
  };
  const [isTermsOpen, setIsTermsOpen] = React.useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = React.useState(false);
  const [isAboutOpen, setIsAboutOpen] = React.useState(false);
  const [profilePic, setProfilePic] = React.useState<string | null>(null);
  const [userName, setUserName] = React.useState<string>('BackStory Member');
  const [invitationCount, setInvitationCount] = React.useState<number>(0);

  // Automatically close mobile menu if window is resized to desktop size
  React.useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileMenuOpen(false);
        setIsMobileNotificationsOpen(false);
        setIsMobileAccountOpen(false);
        setIsMobileAdminOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Lock background scroll & support Escape when mobile drawer or account sheet is open
  React.useEffect(() => {
    if (!isMobileMenuOpen && !isMobileAccountOpen && !isDropdownOpen && !isNotificationsOpen) return;
    const isModalSheetOpen = isMobileMenuOpen || isMobileAccountOpen;
    const prevOverflow = document.body.style.overflow;
    if (isModalSheetOpen) {
      document.body.style.overflow = 'hidden';
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
        setIsMobileAccountOpen(false);
        setDropdownOpen(false);
        setIsNotificationsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      if (isModalSheetOpen) {
        document.body.style.overflow = prevOverflow;
      }
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileMenuOpen, isMobileAccountOpen, isDropdownOpen, isNotificationsOpen]);

  const isPublicView =
    activeTab === 'publicPage' ||
    activeTab === 'sbPublicPage' ||
    activeTab === 'mbrLogonPage' ||
    activeTab === 'sbMbrLogon' ||
    activeTab === 'mbrRegistrationPage' ||
    activeTab === 'sbMbrRegister';

  const [, setAuthRevision] = React.useState(0);
  React.useEffect(() => {
    const onAuthChanged = () => setAuthRevision((r) => r + 1);
    window.addEventListener('sb-auth-changed', onAuthChanged);
    return () => window.removeEventListener('sb-auth-changed', onAuthChanged);
  }, []);

  const isMemberLoggedIn = Boolean(
    sessionStorage.getItem('user') ||
    sessionStorage.getItem('sb_current_mbr')
  );

  // Live Mail Unread Badge
  React.useEffect(() => {
    if (!isMemberLoggedIn) {
      setMailUnreadCount(0);
      return;
    }
    let mounted = true;
    const fetchMailSummary = async () => {
      if (isSandbox) {
        try {
          const raw = sessionStorage.getItem('sb_sandbox_mbr_mail');
          if (raw) {
            const items: MbrMessageView[] = JSON.parse(raw);
            const inbox = items.filter((m) => m.viewerRole !== 'SENDER' && !m.isDeletedFlag && !m.isArchivedFlag);
            if (mounted) {
              setMailUnreadCount(inbox.filter((m) => !m.isReadFlag).length);
            }
          }
        } catch {}
        return;
      }
      try {
        const summary = await mbrMessageApi.getUnreadSummary();
        if (mounted) {
          setMailUnreadCount(summary?.unreadCount || 0);
        }
      } catch {
        // Ignore transient network errors in header badge
      }
    };
    void fetchMailSummary();
    let lastFocusFetch = Date.now();
    const onRefresh = () => {
      lastFocusFetch = Date.now();
      void fetchMailSummary();
    };
    const onFocusRefresh = () => {
      if (Date.now() - lastFocusFetch < 15000) return;
      lastFocusFetch = Date.now();
      void fetchMailSummary();
    };
    window.addEventListener('mbr-mail-updated', onRefresh);
    window.addEventListener('user-switched', onRefresh);
    window.addEventListener('focus', onFocusRefresh);
    return () => {
      mounted = false;
      window.removeEventListener('mbr-mail-updated', onRefresh);
      window.removeEventListener('user-switched', onRefresh);
      window.removeEventListener('focus', onFocusRefresh);
    };
  }, [isMemberLoggedIn, isSandbox]);

  // Poll live member notification unread count (30s interval when tab visible + event listeners)
  React.useEffect(() => {
    if (!isMemberLoggedIn) {
      setNotifUnreadCount(0);
      return;
    }
    let mounted = true;
    const fetchNotifSummary = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      if (isSandbox) {
        try {
          const all = loadSandboxNotifications().filter((n) => !n.mbrNotifDismissedInd);
          if (mounted) {
            setNotifUnreadCount(all.filter((n) => !n.mbrNotifReadInd).length);
          }
        } catch {}
        return;
      }
      try {
        const summary = await mbrNotificationApi.getSummary();
        if (mounted) {
          setNotifUnreadCount(summary?.unreadCount || 0);
        }
      } catch {
        // Ignore transient network errors in header badge
      }
    };

    void fetchNotifSummary();
    let lastNotifFocusFetch = Date.now();
    const intervalId = window.setInterval(() => void fetchNotifSummary(), 30000);
    const onRefresh = () => {
      lastNotifFocusFetch = Date.now();
      void fetchNotifSummary();
    };
    const onFocusRefresh = () => {
      if (Date.now() - lastNotifFocusFetch < 15000) return;
      lastNotifFocusFetch = Date.now();
      void fetchNotifSummary();
    };
    window.addEventListener('notifications-updated', onRefresh);
    window.addEventListener('connections-updated', onRefresh);
    window.addEventListener('user-switched', onRefresh);
    window.addEventListener('focus', onFocusRefresh);
    return () => {
      mounted = false;
      window.clearInterval(intervalId);
      window.removeEventListener('notifications-updated', onRefresh);
      window.removeEventListener('connections-updated', onRefresh);
      window.removeEventListener('user-switched', onRefresh);
      window.removeEventListener('focus', onFocusRefresh);
    };
  }, [isMemberLoggedIn, isSandbox]);

  const isAdminUser = React.useMemo(() => {
    try {
      if (sessionStorage.getItem('sb_current_adm')) return true;
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        const role = String(u?.role || u?.user_role || '').toLowerCase();
        if (role === 'admin' || role === 'administrator' || u?.is_admin === true) return true;
      }
    } catch {}
    return false;
  }, [activeTab]);

  const handleSessionTimeout = React.useCallback(() => {
    userManager.userLogout();
    setProfilePic(null);
    setUserName('BackStory Member');
    setActiveTab('publicPage');
    setDropdownOpen(false);
    setIsMobileMenuOpen(false);
    setIsMobileAccountOpen(false);
  }, [setActiveTab]);

  const {
    isWarningOpen,
    remainingSeconds,
    renewSession
  } = useSessionTimeout({
    isLoggedIn: isMemberLoggedIn,
    onTimeout: handleSessionTimeout,
    defaultTimeoutMinutes: 30
  });

  // Trigger clean logout immediately if any authenticated API call returns an unrecoverable 401
  React.useEffect(() => {
    if (!isMemberLoggedIn || isSandbox) return;
    const onSessionExpired = () => {
      handleSessionTimeout();
    };
    window.addEventListener('session-expired', onSessionExpired);
    return () => {
      window.removeEventListener('session-expired', onSessionExpired);
    };
  }, [isMemberLoggedIn, isSandbox, handleSessionTimeout]);

  React.useEffect(() => {
    const loadProfilePic = async () => {
      const userStr = sessionStorage.getItem('user');
      const storedMbr = sessionStorage.getItem('sb_current_mbr');
      if (!userStr && !storedMbr) {
        setProfilePic(null);
        return;
      }
      try {
        if (storedMbr) {
          const parsed = JSON.parse(storedMbr);
          if (parsed.mbrFirstName) {
            setUserName(`${parsed.mbrFirstName} ${parsed.mbrLastName || ''}`.trim());
          }
          if (parsed.mbrProfilePic) {
            setProfilePic(resolveMediaUrl(parsed.mbrProfilePic));
          }
        }
        if (userStr) {
          const u = JSON.parse(userStr);
          if (isSandbox) {
            const savedMbr = sessionStorage.getItem('sandbox_mbr');
            if (savedMbr) {
              const mbr = JSON.parse(savedMbr);
              setProfilePic(mbr.mbrProfilePic || null);
              if (mbr.mbrFirstName) setUserName(`${mbr.mbrFirstName} ${mbr.mbrLastName || ''}`.trim());
            } else {
              setProfilePic('/assets/avatars/default_avatar_female_1.jpg');
            }
          } else {
            const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
            if (mbrProfile) {
              if (mbrProfile.mbrFirstName) setUserName(`${mbrProfile.mbrFirstName} ${mbrProfile.mbrLastName || ''}`.trim());
              const cachedPic = sessionStorage.getItem(`session_pic_${mbrProfile.mbrId}`);
              const resolved = resolveMediaUrl(cachedPic || mbrProfile.mbrProfilePic);
              setProfilePic(resolved || null);
            }
          }
        }
      } catch (e) {
        console.warn("Could not retrieve profile pic for header:", e);
      }
    };
    
    loadProfilePic();
  }, [isSandbox, activeTab]);

  const loadInvitationCount = React.useCallback(async () => {
    try {
      const userStr = sessionStorage.getItem('user');
      const storedMbr = sessionStorage.getItem('sb_current_mbr');
      if (!userStr && !storedMbr && isPublicView) {
        setInvitationCount(0);
        return;
      }

      let currentMbrId = 'e20986fa-0fb9-4081-ae5d-35bc8f504df0'; // fallback
      if (storedMbr) {
        try {
          const parsed = JSON.parse(storedMbr);
          if (parsed.mbrId) currentMbrId = parsed.mbrId;
        } catch {}
      } else if (userStr) {
        try {
          const u = JSON.parse(userStr);
          const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
          if (mbrProfile && mbrProfile.mbrId) {
            currentMbrId = mbrProfile.mbrId;
          }
        } catch {}
      }

      if (isSandbox) {
        const rawContactsStr = sessionStorage.getItem(`sandbox_mbr_contacts_${currentMbrId}`);
        if (rawContactsStr) {
          const rawContacts: any[] = JSON.parse(rawContactsStr);
          const pending = rawContacts.filter(c => (c.mbrContactMbrId === currentMbrId || c.mbrId !== currentMbrId) && c.mbrContactResponseInd !== 1);
          setInvitationCount(pending.length);
        } else {
          // Default initial mock invitations for Sandbox
          setInvitationCount(2);
        }
      } else {
        const incoming = await taskApi.getMemberContactsByRecipient(currentMbrId);
        const pending = (incoming || []).filter(c => c.mbrContactResponseInd !== 1);
        setInvitationCount(pending.length);
      }
    } catch (e) {
      console.warn("Could not load contact invitation count:", e);
    }
  }, [isSandbox, isPublicView]);

  React.useEffect(() => {
    loadInvitationCount();

    const handleUpdate = () => {
      loadInvitationCount();
    };

    window.addEventListener('invitations-updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);
    return () => {
      window.removeEventListener('invitations-updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
    };
  }, [loadInvitationCount]);

  const handleLogoClick = () => {
    setIsMobileMenuOpen(false);
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      setActiveTab('mbrHomePage');
    } else {
      setActiveTab('publicPage');
    }
  };

  // Determine current page mobile header icon and title for main menu pages (Home, Stories, Author, Connections)
  const getMobileHeaderBranding = () => {
    switch (activeTab) {
      case 'mbrHomePage':
      case 'sbMbrHomePage':
        return {
          icon: <Home className="w-4 h-4 text-white" />,
          title: 'Home',
          gradient: 'from-blue-600 to-indigo-500'
        };
      case 'mbrStoryFeedPage':
      case 'sbMbrStoryFeedPage':
      case 'mbrStoryPage':
      case 'sbMbrStoryPage':
        return {
          icon: <BookMarked className="w-4 h-4 text-white" />,
          title: 'Stories',
          gradient: 'from-indigo-600 to-blue-500'
        };
      case 'mbrAuthorPage':
      case 'sbMbrAuthorPage':
        return {
          icon: <BookOpen className="w-4 h-4 text-white" />,
          title: 'Author',
          gradient: 'from-amber-600 to-orange-500'
        };
      case 'mbrConnections':
      case 'mbrConnectionPage':
        return {
          icon: <Users className="w-4 h-4 text-white" />,
          title: 'Connections',
          gradient: 'from-emerald-600 to-teal-500'
        };
      case 'mbrMailPage':
        return {
          icon: <MessageSquare className="w-4 h-4 text-white" />,
          title: 'Messaging',
          gradient: 'from-blue-600 to-sky-500'
        };
      case 'mbrPhotoBook':
      case 'sbMbrPhotoBook':
      case 'photoBook':
        return {
          icon: <BookOpen className="w-4 h-4 text-white" />,
          title: 'My Photo Book',
          gradient: 'from-amber-600 to-rose-500'
        };
      case 'mbrSecurityPage':
        return {
          icon: <Shield className="w-4 h-4 text-white" />,
          title: 'My Security',
          gradient: 'from-indigo-600 to-blue-500'
        };
      case 'mbrHelpPage':
        return {
          icon: <BookOpen className="w-4 h-4 text-white" />,
          title: 'Help Center',
          gradient: 'from-blue-600 to-cyan-500'
        };
      default:
        return {
          icon: <BookOpen className="w-4 h-4 text-white" />,
          title: null,
          gradient: 'from-blue-600 to-indigo-500'
        };
    }
  };

  const mobileBranding = getMobileHeaderBranding();

  return (
    <div
      id="app-container"
      className="min-h-screen w-full flex flex-col bg-[#FAF8F5] text-slate-800 font-sans overflow-x-clip relative"
    >
      {/* Skip to Main Content link for keyboard & screen-reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-blue-600 focus:text-white focus:font-semibold focus:text-sm focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Sticky Top Chrome Wrapper (stacks simulation banner cleanly above header without overlap) */}
      <div className="sticky top-0 z-40 w-full">
      {/* Persistent Operations Member Simulation Banner */}
      {impersonationInfo && (
        <div
          role="status"
          className="surface-dark w-full bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 text-white px-3 sm:px-6 py-2 shadow-md border-b border-amber-400/40 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-4 h-4 shrink-0 text-amber-100" />
            <span className="font-sans font-bold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-full bg-black/20 shrink-0">
              Operations Simulation
            </span>
            <span className="truncate font-serif">
              Viewing as <strong>{impersonationInfo.targetName || userName}</strong>
              {impersonationInfo.targetEmail ? ` (${impersonationInfo.targetEmail})` : ''}
              {impersonationInfo.admName || impersonationInfo.admEmail
                ? ` · Started by ${impersonationInfo.admName || impersonationInfo.admEmail}`
                : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              userManager.exitAdminSimulation();
              setProfilePic(null);
              setUserName('BackStory Member');
              setActiveTab('publicPage');
              try {
                window.close();
              } catch {}
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-sans font-bold text-[11px] transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Exit Simulation</span>
          </button>
        </div>
      )}

      {/* --- HEADER SECTION --- */}
      <header
        id="app-header"
        className="surface-dark h-16 px-3 sm:px-4 lg:px-6 xl:px-8 bg-[#0F1B35] border-b border-slate-900 shadow-md"
      >
        <div className="max-w-7xl w-full h-full mx-auto flex items-center justify-between gap-2">
        {/* Logo and branding */}
        <button
          type="button"
          onClick={handleLogoClick}
          className="flex items-center gap-2 sm:gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer group focus:outline-none shrink-0 mr-1 xl:mr-4"
          title={isMemberLoggedIn ? "Go to Member Home" : "Go to Home"}
        >
          <div className={`w-8 h-8 bg-gradient-to-tr ${mobileBranding.gradient} rounded-xl flex items-center justify-center border border-blue-400/20 shadow-md shadow-blue-500/10 group-hover:scale-105 transition-transform shrink-0`}>
            {/* Desktop icon */}
            <span className="hidden lg:flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-white" />
            </span>
            {/* Mobile dynamic page menu icon */}
            <span className="flex lg:hidden items-center justify-center">
              {mobileBranding.icon}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="font-serif font-black text-lg sm:text-xl tracking-tight text-white flex items-center gap-0.5 group-hover:opacity-95 transition-opacity whitespace-nowrap leading-none">
              back<span className="text-blue-400 font-sans font-light">story</span>
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1"></span>
            </span>
            {/* Desktop Tagline (hidden at 1024-1279px to prevent nav crowding) */}
            <span className="hidden xl:block text-[10px] font-sans font-semibold text-amber-400 tracking-wide mt-0.5 whitespace-nowrap leading-tight">
              Live it. Write it. Share it.
            </span>
            {/* Mobile Tagline / Current Page Name */}
            <span className="block lg:hidden text-xs sm:text-sm font-bold text-amber-400 tracking-wide mt-0.5 whitespace-nowrap leading-tight">
              {mobileBranding.title || 'Live it. Write it. Share it.'}
            </span>
          </div>
        </button>


        {/* --- HEADER CONTROLS --- */}
        <div className="flex items-center gap-2 sm:gap-6 h-full shrink-0">
          {/* --- LOGGED-IN HEADER NAVIGATION (Home, My Network, Stories, Messaging, Notifications, Me) --- */}
          {isMemberLoggedIn ? (
            <>
              {/* Desktop Navigation (>= lg screens: 1024px+) */}
              <nav className="hidden lg:flex items-center h-full gap-0.5 lg:gap-1 xl:gap-3">
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('mbrHomePage');
                setDropdownOpen(false);
                setIsNotificationsOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center min-w-[52px] sm:min-w-[64px] px-2 relative transition-all cursor-pointer group ${
                activeTab === 'mbrHomePage' || activeTab === 'sbMbrHomePage'
                  ? 'text-white border-b-2 border-white font-bold'
                  : 'text-slate-200 hover:text-white border-b-2 border-transparent font-medium'
              }`}
              title="Member Home"
            >
              <Home className="w-5 h-5 mb-0.5 group-hover:scale-105 transition-transform" />
              <span className="text-[11px] font-sans tracking-tight leading-none">Home</span>
            </button>

            {/* 2. Author */}
            <button
              type="button"
              data-coach-mark="nav-author"
              onClick={() => {
                try {
                  sessionStorage.removeItem('sb_author_active_section');
                  Object.keys(sessionStorage).forEach((k) => {
                    if (k.startsWith('sb_author_index_stories_cache_') || k.startsWith('sb_mbr_stats_cache_')) {
                      sessionStorage.removeItem(k);
                    }
                  });
                } catch {}
                setActiveTab('mbrAuthorPage');
                window.dispatchEvent(new CustomEvent('author-navigate-section', { detail: { section: '', refresh: true } }));
                window.dispatchEvent(new CustomEvent('stories-updated'));
                window.dispatchEvent(new CustomEvent('stats-updated'));
                setDropdownOpen(false);
                setIsNotificationsOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center min-w-[52px] sm:min-w-[64px] px-2 relative transition-all cursor-pointer group ${
                activeTab === 'mbrAuthorPage' || activeTab === 'sbMbrAuthorPage'
                  ? 'text-white border-b-2 border-white font-bold'
                  : 'text-slate-200 hover:text-white border-b-2 border-transparent font-medium'
              }`}
              title="Author Page"
            >
              <BookOpen className="w-5 h-5 mb-0.5 group-hover:scale-105 transition-transform" />
              <span className="text-[11px] font-sans tracking-tight leading-none">Author</span>
            </button>

            {/* 3. Photos */}
            <button
              type="button"
              data-coach-mark="nav-photos"
              onClick={() => {
                setActiveTab('mbrPhotoBook');
                setDropdownOpen(false);
                setIsNotificationsOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center min-w-[52px] sm:min-w-[64px] px-2 relative transition-all cursor-pointer group ${
                activeTab === 'mbrPhotoBook' || activeTab === 'sbMbrPhotoBook' || activeTab === 'photoBook'
                  ? 'text-white border-b-2 border-white font-bold'
                  : 'text-slate-200 hover:text-white border-b-2 border-transparent font-medium'
              }`}
              title="My Photo Book"
            >
              <Images className="w-5 h-5 mb-0.5 group-hover:scale-105 transition-transform" />
              <span className="text-[11px] font-sans tracking-tight leading-none">Photos</span>
            </button>

            {/* 4. Book */}
            <button
              type="button"
              data-coach-mark="nav-book"
              onClick={() => {
                setActiveTab('mbrStoryBookGenerator');
                setDropdownOpen(false);
                setIsNotificationsOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center min-w-[52px] sm:min-w-[64px] px-2 relative transition-all cursor-pointer group ${
                activeTab === 'mbrStoryBookGenerator' || activeTab === 'sbMbrStoryBookGenerator'
                  ? 'text-white border-b-2 border-white font-bold'
                  : 'text-slate-200 hover:text-white border-b-2 border-transparent font-medium'
              }`}
              title="Story Book Generator"
            >
              <BookText className="w-5 h-5 mb-0.5 group-hover:scale-105 transition-transform" />
              <span className="text-[11px] font-sans tracking-tight leading-none">Book</span>
            </button>

            {/* 5. Connections */}
            <button
              type="button"
              data-coach-mark="nav-connections"
              onClick={() => {
                setActiveTab('mbrConnections');
                setDropdownOpen(false);
                setIsNotificationsOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center min-w-[52px] sm:min-w-[64px] px-2 relative transition-all cursor-pointer group ${
                activeTab === 'mbrConnections'
                  ? 'text-white border-b-2 border-white font-bold'
                  : 'text-slate-200 hover:text-white border-b-2 border-transparent font-medium'
              }`}
              title={invitationCount > 0 ? `Connections & Groups (${invitationCount} pending invitation${invitationCount > 1 ? 's' : ''})` : "Connections & Groups"}
            >
              <div className="relative">
                <Users className="w-5 h-5 mb-0.5 group-hover:scale-105 transition-transform" />
                {invitationCount > 0 && (
                  <span
                    className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 bg-rose-600 text-white font-mono text-[9.5px] font-bold rounded-full flex items-center justify-center ring-2 ring-[#0F1B35] shadow-xs"
                    title={`${invitationCount} pending invitation${invitationCount > 1 ? 's' : ''} waiting for you`}
                  >
                    {invitationCount > 99 ? '99+' : invitationCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-sans tracking-tight leading-none">Connections</span>
            </button>

            {/* 4. Stories */}
            <button
              type="button"
              data-coach-mark="nav-stories"
              onClick={() => {
                setActiveTab('mbrStoryFeedPage');
                setDropdownOpen(false);
                setIsNotificationsOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center min-w-[52px] sm:min-w-[64px] px-2 relative transition-all cursor-pointer group ${
                activeTab === 'mbrStoryFeedPage' || activeTab === 'sbMbrStoryFeedPage'
                  ? 'text-white border-b-2 border-white font-bold'
                  : 'text-slate-200 hover:text-white border-b-2 border-transparent font-medium'
              }`}
              title="Stories Feed"
            >
              <BookMarked className="w-5 h-5 mb-0.5 group-hover:scale-105 transition-transform" />
              <span className="text-[11px] font-sans tracking-tight leading-none">Stories</span>
            </button>

            {/* 3 & 4. Messaging + Notifications group */}
            <div className="flex items-center h-full gap-0.5 sm:gap-2 md:gap-4" data-coach-mark="nav-comms">
            {/* 3. Messaging */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('mbrMailPage');
                setIsNotificationsOpen(false);
                setDropdownOpen(false);
              }}
              className={`h-full flex flex-col items-center justify-center min-w-[52px] sm:min-w-[64px] px-2 relative transition-all cursor-pointer group ${
                activeTab === 'mbrMailPage'
                  ? 'text-white border-b-2 border-white font-bold'
                  : 'text-slate-200 hover:text-white border-b-2 border-transparent font-medium'
              }`}
              title={mailUnreadCount > 0 ? `Messaging (${mailUnreadCount} unread)` : 'Messaging'}
            >
              <div className="relative">
                <MessageSquare className="w-5 h-5 mb-0.5 group-hover:scale-105 transition-transform" />
                {mailUnreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 bg-amber-400 text-slate-950 text-[10px] font-mono font-bold rounded-full flex items-center justify-center ring-2 ring-[#0F1B35]">
                    {mailUnreadCount > 99 ? '99+' : mailUnreadCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] font-sans tracking-tight leading-none">Messaging</span>
            </button>

            {/* 4. Notifications */}
            <div className="relative h-full flex items-center">
              <button
                type="button"
                onClick={() => {
                  setIsNotificationsOpen(!isNotificationsOpen);
                  setDropdownOpen(false);
                }}
                className={`h-full flex flex-col items-center justify-center min-w-[52px] sm:min-w-[64px] px-2 relative transition-all cursor-pointer group ${
                  isNotificationsOpen
                    ? 'text-white border-b-2 border-white font-bold'
                    : 'text-slate-200 hover:text-white border-b-2 border-transparent font-medium'
                }`}
                title={notifUnreadCount > 0 ? `Notifications (${notifUnreadCount} unread)` : 'Notifications'}
              >
                <div className="relative">
                  <Bell className="w-5 h-5 mb-0.5 group-hover:scale-105 transition-transform" />
                  {notifUnreadCount > 0 && (
                    <span
                      className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 bg-rose-600 text-white font-mono text-[9.5px] font-bold rounded-full flex items-center justify-center ring-2 ring-[#0F1B35] shadow-xs"
                      title={`${notifUnreadCount} unread notification${notifUnreadCount === 1 ? '' : 's'}`}
                    >
                      {notifUnreadCount > 99 ? '99+' : notifUnreadCount}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-sans tracking-tight leading-none">Notifications</span>
              </button>

              {/* Facebook-Style Notifications Popover Panel */}
              <NotificationsDropdown
                isOpen={isNotificationsOpen}
                isSandbox={isSandbox}
                onClose={() => setIsNotificationsOpen(false)}
                onNavigateTab={(tab) => {
                  setActiveTab(tab as TabType);
                  setIsNotificationsOpen(false);
                  setDropdownOpen(false);
                }}
                onUnreadCountChange={setNotifUnreadCount}
                variant="popover"
              />
            </div>
            </div>

            {/* 5. Me / Account Dropdown */}
            <div className="relative h-full flex items-center pl-1 sm:pl-2 border-l border-slate-800/80" data-coach-mark="nav-me">
              <button
                type="button"
                aria-expanded={isDropdownOpen}
                aria-haspopup="menu"
                onClick={() => {
                  setDropdownOpen(!isDropdownOpen);
                  setIsNotificationsOpen(false);
                }}
                className={`h-full flex flex-col items-center justify-center min-w-[48px] xl:min-w-[58px] px-1.5 xl:px-2 relative transition-all cursor-pointer group ${
                  isDropdownOpen || ['mbrProfilePage', 'mbrProfile', 'mbrAccountPage', 'mbrAccount', 'mbrSecurityPage', 'mbrHelpPage', 'mbrPreferencesPage', 'mbrPreferences', 'mbrPrivacySettingsPage', 'mbrPrivacy', 'mbrConnectionPage', 'mbrConnections'].includes(activeTab)
                    ? 'text-white border-b-2 border-white font-bold'
                    : 'text-slate-200 hover:text-white border-b-2 border-transparent font-medium'
                }`}
                title="Account Menu"
              >
                <div className="w-5 h-5 rounded-full overflow-hidden border border-slate-500 mb-0.5 flex items-center justify-center bg-slate-800 shrink-0 group-hover:border-white transition-colors">
                  {profilePic ? (
                    <img
                      src={profilePic}
                      alt="Me"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-3 h-3 text-slate-200" />
                  )}
                </div>
                <span className="text-[11px] font-sans tracking-tight leading-none flex items-center gap-0.5">
                  Me <ChevronDown className={`w-2.5 h-2.5 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                </span>
              </button>

              {isDropdownOpen && (
                <>
                  {/* Backdrop overlay for closing on click outside */}
                  <div
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setDropdownOpen(false)}
                  />
                  <div role="menu" aria-label="Account menu" className="surface-dark absolute right-0 top-16 w-52 bg-[#0F1B35] border border-slate-800 rounded-2xl shadow-2xl z-50 py-2 overflow-hidden">
                    {/* User Mini Card */}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('mbrProfilePage');
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2.5 border-b border-slate-800 mb-1 hover:bg-white/5 transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-700 bg-slate-900 shrink-0 flex items-center justify-center">
                          {profilePic ? (
                            <img src={profilePic} alt="User" className="w-full h-full object-cover" />
                          ) : (
                            <User className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-white truncate font-serif">{userName}</h4>
                          <p className="text-[10px] text-blue-400 group-hover:text-blue-300 transition-colors">View & Edit Profile →</p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('mbrProfilePage');
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        activeTab === 'mbrProfilePage' || activeTab === 'mbrProfile'
                          ? 'bg-white/10 text-white font-bold'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      My Profile
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('mbrAccountPage');
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        activeTab === 'mbrAccountPage' || activeTab === 'mbrAccount'
                          ? 'bg-white/10 text-white font-bold'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      My Credits
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('mbrSecurityPage');
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        activeTab === 'mbrSecurityPage'
                          ? 'bg-white/10 text-white font-bold'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      My Security
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('mbrPreferencesPage');
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        activeTab === 'mbrPreferencesPage' || activeTab === 'mbrPreferences'
                          ? 'bg-white/10 text-white font-bold'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      My Preferences
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('mbrPrivacySettingsPage');
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        activeTab === 'mbrPrivacySettingsPage' || activeTab === 'mbrPrivacy'
                          ? 'bg-white/10 text-white font-bold'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      My Privacy
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setActiveTab('mbrHelpPage');
                        setDropdownOpen(false);
                      }}
                      className={`w-full text-left border-t border-slate-800 mt-1 px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
                        activeTab === 'mbrHelpPage'
                          ? 'bg-white/10 text-white font-bold'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      Help
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsAboutOpen(true);
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer transition-colors"
                    >
                      About
                    </button>
                    
                    {/* Logout Action Option */}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        userManager.userLogout();
                        setProfilePic(null);
                        setUserName('BackStory Member');
                        setActiveTab('publicPage');
                        setDropdownOpen(false);
                      }}
                      className="w-full text-left border-t border-slate-800 mt-1 px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-950/20 hover:text-rose-300 cursor-pointer transition-colors"
                    >
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Mobile Hamburger Toggle Button */}
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(!isMobileMenuOpen);
              setDropdownOpen(false);
              setIsNotificationsOpen(false);
            }}
            className="flex lg:hidden items-center justify-center w-10 h-10 rounded-xl text-slate-200 hover:text-white hover:bg-white/10 active:bg-white/15 transition-all cursor-pointer focus:outline-none relative"
            aria-label="Toggle navigation menu"
            title="Menu"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6 text-white" />
            ) : (
              <Menu className="w-6 h-6 text-slate-200" />
            )}
            {(() => {
              const totalMobileUnread = invitationCount + notifUnreadCount + mailUnreadCount;
              return totalMobileUnread > 0 && !isMobileMenuOpen ? (
                <span
                  className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 bg-rose-600 text-white font-mono text-[9px] font-bold rounded-full flex items-center justify-center ring-2 ring-[#0F1B35]"
                  title={`${totalMobileUnread} unread alerts, messages, or invitations`}
                >
                  {totalMobileUnread > 99 ? '99+' : totalMobileUnread}
                </span>
              ) : null;
            })()}
          </button>
        </>
        ) : (
          /* Public Header Navigation */
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 whitespace-nowrap">
            <button
              type="button"
              onClick={() => setActiveTab('mbrLogonPage')}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-serif font-bold text-slate-300 hover:text-white hover:bg-white/5 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('mbrRegistrationPage')}
              className="px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs font-serif font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs hover:shadow transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              Sign Up
            </button>
          </div>
        )}
        </div>
        </div>
      </header>
      </div>

      {/* --- MOBILE DROPDOWN HAMBURGER MENU --- */}
      {isMemberLoggedIn && isMobileMenuOpen && (
        <>
          {/* Backdrop Overlay */}
          <div
            className="fixed inset-0 top-16 bg-black/60 backdrop-blur-xs z-40 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Dropdown Menu Container */}
          <div className="fixed top-16 left-0 right-0 max-h-[calc(100dvh-4rem)] overflow-y-auto bg-[#0F1B35] border-b border-slate-800 shadow-2xl z-50 p-4 pb-24 lg:hidden flex flex-col gap-3">
            {/* User Profile Banner Card */}
            <div
              onClick={() => {
                setActiveTab('mbrProfilePage');
                setIsMobileMenuOpen(false);
              }}
              className="flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 transition-colors cursor-pointer"
            >
              <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-blue-400/40 bg-slate-900 shrink-0 flex items-center justify-center">
                {profilePic ? (
                  <img src={profilePic} alt="User" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white truncate font-serif">{userName}</h4>
                  <span className="text-[9px] uppercase font-mono tracking-wider font-semibold text-blue-400 bg-blue-500/15 px-2 py-0.5 rounded-full border border-blue-500/20">Member</span>
                </div>
                <p className="text-[11px] text-blue-300">View & Edit Profile →</p>
              </div>
            </div>

            {/* Quick Actions (Messaging & Notifications) */}
            <div className="grid grid-cols-2 gap-2">
              {/* Mobile Messaging Action */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('mbrMailPage');
                  setIsMobileMenuOpen(false);
                  setIsMobileNotificationsOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'mbrMailPage'
                    ? 'bg-blue-600/30 border-blue-500/50 text-white'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-blue-400" />
                  <span>Messaging</span>
                </div>
                {mailUnreadCount > 0 && (
                  <span className="px-1.5 py-0.2 text-[9.5px] font-mono font-bold bg-amber-400 text-slate-950 rounded-full">
                    {mailUnreadCount > 99 ? '99+' : mailUnreadCount}
                  </span>
                )}
              </button>

              {/* Mobile Notifications Action */}
              <button
                type="button"
                onClick={() => setIsMobileNotificationsOpen(!isMobileNotificationsOpen)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  isMobileNotificationsOpen
                    ? 'bg-rose-600/30 border-rose-500/50 text-white'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-rose-400" />
                  <span>Alerts</span>
                </div>
                {notifUnreadCount > 0 && (
                  <span className="px-1.5 py-0.2 text-[9.5px] font-mono font-bold bg-rose-600 text-white rounded-full">
                    {notifUnreadCount > 99 ? '99+' : notifUnreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* Expanded Mobile Notifications Drawer Panel */}
            {isMobileNotificationsOpen && (
              <NotificationsDropdown
                isOpen={isMobileNotificationsOpen}
                isSandbox={isSandbox}
                onClose={() => setIsMobileNotificationsOpen(false)}
                onNavigateTab={(tab) => {
                  setActiveTab(tab as TabType);
                  setIsMobileNotificationsOpen(false);
                  setIsMobileMenuOpen(false);
                }}
                onUnreadCountChange={setNotifUnreadCount}
                variant="mobile"
              />
            )}

            {/* Account Settings Section */}
            <div className="space-y-1 pt-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-2 py-1 font-semibold">Account & Settings</div>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('mbrPhotoBook');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                  activeTab === 'mbrPhotoBook' || activeTab === 'sbMbrPhotoBook' || activeTab === 'photoBook'
                    ? 'bg-white/10 text-white font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>My Photos</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('mbrStoryBookGenerator');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                  activeTab === 'mbrStoryBookGenerator' || activeTab === 'sbMbrStoryBookGenerator'
                    ? 'bg-white/10 text-white font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>My Book</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('mbrHelpPage');
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer flex items-center justify-between ${
                  activeTab === 'mbrHelpPage'
                    ? 'bg-white/10 text-white font-bold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span>Help</span>
              </button>
            </div>

            {/* Administrator Tools (Collapsible - Admin users only) */}
            {isAdminUser && (
            <div className="space-y-1 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsMobileAdminOpen(!isMobileAdminOpen)}
                className="w-full flex items-center justify-between px-3.5 py-2 text-xs font-bold text-slate-300 hover:text-white cursor-pointer rounded-xl hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-blue-400" />
                  <span>Administrator Tools</span>
                </div>
                {isMobileAdminOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                )}
              </button>

              {isMobileAdminOpen && (
                <div className="pl-4 border-l border-slate-700/60 ml-3 space-y-0.5 py-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('adminUserAdminPage');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      activeTab === 'adminUserAdminPage' || activeTab === 'adminAccountsPage' || activeTab === 'admin-accounts' || activeTab === 'account-settings'
                        ? 'bg-white/10 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    User Administration
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('adminUserAIUsagePage');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      activeTab === 'adminUserAIUsagePage' || activeTab === 'admin-user-ai-usage'
                        ? 'bg-white/10 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    User AI Usage
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('adminConnectionsPage');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      activeTab === 'adminConnectionsPage' || activeTab === 'admin-connections' || activeTab === 'settings'
                        ? 'bg-white/10 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    Connection Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('adminDbPage');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      activeTab === 'adminDbPage' || activeTab === 'admin-db'
                        ? 'bg-white/10 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    Database Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('adminTopicSparksPage');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      activeTab === 'adminTopicSparksPage' || activeTab === 'topicSparksAdmin' || activeTab === 'admin-topic-sparks'
                        ? 'bg-white/10 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    Topic Sparks Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('adminCachePage');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      activeTab === 'adminCachePage' || activeTab === 'adminCacheManagement'
                        ? 'bg-white/10 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    Cache Management
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('adminMediaPage');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      activeTab === 'adminMediaPage' || activeTab === 'adminMedia'
                        ? 'bg-white/10 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    Media Storage Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('adminPanelsPage');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      activeTab === 'adminPanelsPage'
                        ? 'bg-white/10 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    Messaging Panels
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('adminProperties');
                      setIsMobileMenuOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
                      activeTab === 'adminProperties' || activeTab === 'adminSystemProperties'
                        ? 'bg-white/10 text-white font-bold'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    System Properties
                  </button>
                </div>
              )}
            </div>
            )}

            {/* Logout Option */}
            <div className="pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  userManager.userLogout();
                  setProfilePic(null);
                  setUserName('BackStory Member');
                  setActiveTab('publicPage');
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600/10 hover:bg-rose-600/20 text-rose-400 hover:text-rose-300 font-semibold text-xs border border-rose-500/20 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* --- MAIN PORTVIEW (Content Injection Area) --- */}
      {/* We render {children} here. React inserts whatever children elements were nested within the layout container. */}
      <main id="main-content" tabIndex={-1} className={`flex-grow flex flex-col items-center justify-start pt-2.5 sm:pt-6 md:pt-8 ${isMemberLoggedIn ? 'pb-28 lg:pb-16' : 'pb-16'} px-1.5 sm:px-4 md:px-12 max-w-7xl w-full mx-auto focus:outline-none`}>
        {children}
      </main>

      {/* --- FOOTER STATUS BAR --- */}
      <footer
        id="app-footer"
        className={`surface-dark min-h-12 py-2.5 sm:py-0 bg-[#2E2C2A] text-slate-300 px-4 sm:px-6 md:px-8 border-t border-[#3E3C3A] ${
          isMemberLoggedIn ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="max-w-7xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1">
          <span
            onClick={handleFooterSecretTap}
            className="cursor-default select-none text-center sm:text-left"
            title={`BackStory — Developed by ${companyName}`}
          >
            &copy; {new Date().getFullYear()} BackStory &bull; Developed by {companyName}
          </span>
          <div className="flex items-center gap-3 sm:border-l sm:border-slate-700 sm:pl-4 text-[11px]">
            <button
              type="button"
              id="footer-terms-btn"
              onClick={() => setIsTermsOpen(true)}
              className="text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Terms
            </button>
            <button
              type="button"
              id="footer-privacy-btn"
              onClick={() => setIsPrivacyOpen(true)}
              className="text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              id="footer-about-btn"
              onClick={() => setIsAboutOpen(true)}
              className="text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              About
            </button>
          </div>
        </div>
        {import.meta.env.DEV && (
          <div className="hidden sm:flex items-center gap-2 text-slate-400">
            <span>dev</span>
            <div className="w-2.5 h-2.5 bg-blue-500/20 rounded-full flex items-center justify-center">
              <div className="w-1 h-1 bg-blue-400 rounded-full"></div>
            </div>
          </div>
        )}
        </div>
      </footer>

      {/* --- LOCKED MOBILE BOTTOM FOOTER (POST-LOGIN) --- */}
      {isMemberLoggedIn && (
        <nav
          id="locked-mobile-footer"
          className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-[#0F1B35]/95 backdrop-blur-md border-t border-slate-800 shadow-[0_-4px_20px_rgba(0,0,0,0.35)] px-2 py-1 pb-[max(env(safe-area-inset-bottom),0.35rem)]"
          aria-label="Mobile Bottom Navigation"
        >
          <div className="flex items-center justify-around max-w-lg mx-auto">
            {/* 1. Home */}
            <button
              type="button"
              onClick={() => {
                setActiveTab('mbrHomePage');
                setIsMobileAccountOpen(false);
                setIsMobileMenuOpen(false);
              }}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer ${
                activeTab === 'mbrHomePage' || activeTab === 'sbMbrHomePage'
                  ? 'text-white font-bold drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]'
                  : 'text-slate-200 hover:text-white font-medium'
              }`}
              title="Home"
            >
              <div className={`p-1 rounded-lg transition-all ${activeTab === 'mbrHomePage' || activeTab === 'sbMbrHomePage' ? 'bg-sky-500/35 text-sky-100 ring-1 ring-sky-300/60 shadow-[0_0_12px_rgba(56,189,248,0.45)] scale-105' : ''}`}>
                <Home className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5 leading-none">Home</span>
            </button>

            {/* 2. Author */}
            <button
              type="button"
              data-coach-mark="nav-author"
              onClick={() => {
                try {
                  sessionStorage.removeItem('sb_author_active_section');
                  Object.keys(sessionStorage).forEach((k) => {
                    if (k.startsWith('sb_author_index_stories_cache_') || k.startsWith('sb_mbr_stats_cache_')) {
                      sessionStorage.removeItem(k);
                    }
                  });
                } catch {}
                setActiveTab('mbrAuthorPage');
                window.dispatchEvent(new CustomEvent('author-navigate-section', { detail: { section: '', refresh: true } }));
                window.dispatchEvent(new CustomEvent('stories-updated'));
                window.dispatchEvent(new CustomEvent('stats-updated'));
                setIsMobileAccountOpen(false);
                setIsMobileMenuOpen(false);
              }}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer ${
                activeTab === 'mbrAuthorPage' || activeTab === 'sbMbrAuthorPage'
                  ? 'text-white font-bold drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]'
                  : 'text-slate-200 hover:text-white font-medium'
              }`}
              title="Author Page"
            >
              <div className={`p-1 rounded-lg transition-all ${activeTab === 'mbrAuthorPage' || activeTab === 'sbMbrAuthorPage' ? 'bg-amber-500/35 text-amber-100 ring-1 ring-amber-300/60 shadow-[0_0_12px_rgba(251,191,36,0.45)] scale-105' : ''}`}>
                <BookOpen className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5 leading-none">Author</span>
            </button>

            {/* 3. Connections */}
            <button
              type="button"
              data-coach-mark="nav-connections"
              onClick={() => {
                setActiveTab('mbrConnections');
                setIsMobileAccountOpen(false);
                setIsMobileMenuOpen(false);
              }}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer relative ${
                activeTab === 'mbrConnections' || activeTab === 'mbrConnectionPage'
                  ? 'text-white font-bold drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]'
                  : 'text-slate-200 hover:text-white font-medium'
              }`}
              title={invitationCount > 0 ? `Connections (${invitationCount} pending)` : "Connections"}
            >
              <div className={`p-1 rounded-lg transition-all relative ${activeTab === 'mbrConnections' || activeTab === 'mbrConnectionPage' ? 'bg-emerald-500/35 text-emerald-100 ring-1 ring-emerald-300/60 shadow-[0_0_12px_rgba(52,211,153,0.45)] scale-105' : ''}`}>
                <Users className="w-5 h-5" />
                {invitationCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 bg-rose-600 text-white font-mono text-[8.5px] font-bold rounded-full flex items-center justify-center ring-1 ring-[#0F1B35]"
                  >
                    {invitationCount > 99 ? '99+' : invitationCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] tracking-tight mt-0.5 leading-none">Connections</span>
            </button>

            {/* 4. Stories */}
            <button
              type="button"
              data-coach-mark="nav-stories"
              onClick={() => {
                setActiveTab('mbrStoryFeedPage');
                setIsMobileAccountOpen(false);
                setIsMobileMenuOpen(false);
              }}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer ${
                activeTab === 'mbrStoryFeedPage' || activeTab === 'sbMbrStoryFeedPage' || activeTab === 'mbrStoryPage' || activeTab === 'sbMbrStoryPage'
                  ? 'text-white font-bold drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]'
                  : 'text-slate-200 hover:text-white font-medium'
              }`}
              title="Stories Feed"
            >
              <div className={`p-1 rounded-lg transition-all ${activeTab === 'mbrStoryFeedPage' || activeTab === 'sbMbrStoryFeedPage' || activeTab === 'mbrStoryPage' || activeTab === 'sbMbrStoryPage' ? 'bg-indigo-500/35 text-indigo-100 ring-1 ring-indigo-300/60 shadow-[0_0_12px_rgba(129,140,248,0.45)] scale-105' : ''}`}>
                <BookMarked className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5 leading-none">Stories</span>
            </button>

            {/* 5. Account */}
            <button
              type="button"
              onClick={() => {
                setIsMobileAccountOpen(!isMobileAccountOpen);
                setIsMobileMenuOpen(false);
              }}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer relative ${
                isMobileAccountOpen || ['mbrMailPage', 'mbrProfilePage', 'mbrProfile', 'mbrPhotoBook', 'sbMbrPhotoBook', 'photoBook', 'mbrAccountPage', 'mbrAccount', 'mbrSecurityPage', 'mbrPreferencesPage', 'mbrPreferences', 'mbrPrivacySettingsPage', 'mbrPrivacy', 'mbrHelpPage'].includes(activeTab)
                  ? 'text-white font-bold drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]'
                  : 'text-slate-200 hover:text-white font-medium'
              }`}
              title="Account"
            >
              <div className={`p-1 rounded-lg transition-all relative ${
                isMobileAccountOpen || ['mbrMailPage', 'mbrProfilePage', 'mbrProfile', 'mbrPhotoBook', 'sbMbrPhotoBook', 'photoBook', 'mbrAccountPage', 'mbrAccount', 'mbrSecurityPage', 'mbrPreferencesPage', 'mbrPreferences', 'mbrPrivacySettingsPage', 'mbrPrivacy', 'mbrHelpPage'].includes(activeTab)
                  ? 'bg-sky-500/35 text-sky-100 ring-1 ring-sky-300/60 shadow-[0_0_12px_rgba(56,189,248,0.45)] scale-105'
                  : ''
              }`}>
                {profilePic ? (
                  <div className="w-5 h-5 rounded-full overflow-hidden border border-slate-200 flex items-center justify-center bg-slate-800">
                    <img src={profilePic} alt="Account" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <User className="w-5 h-5" />
                )}
              </div>
              <span className="text-[10px] tracking-tight mt-0.5 leading-none">Account</span>
            </button>
          </div>
        </nav>
      )}

      {/* Mobile Account Bottom Sheet Modal */}
      {isMemberLoggedIn && isMobileAccountOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden flex flex-col justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMobileAccountOpen(false)}
          />
          {/* Sheet Content */}
          <div className="relative z-10 bg-[#0F1B35] border-t border-slate-800 rounded-t-3xl shadow-2xl p-4 pb-[max(env(safe-area-inset-bottom),1rem)] max-h-[82dvh] flex flex-col animate-in slide-in-from-bottom duration-200">
            <div className="w-10 h-1 bg-slate-700 rounded-full mx-auto mb-3" />
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-blue-400" />
                <h3 className="font-serif font-bold text-sm text-white">Account</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileAccountOpen(false)}
                aria-label="Close Account menu"
                className="p-2 -mr-1 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 py-3 overflow-y-auto">
              {/* User Profile Banner Card */}
              <div
                onClick={() => {
                  setActiveTab('mbrProfilePage');
                  setIsMobileAccountOpen(false);
                }}
                className="flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-blue-400/40 bg-slate-900 shrink-0 flex items-center justify-center">
                  {profilePic ? (
                    <img src={profilePic} alt="User" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-white truncate font-serif">{userName}</h4>
                    <span className="text-[9px] uppercase font-mono tracking-wider font-semibold text-blue-400 bg-blue-500/15 px-2 py-0.5 rounded-full border border-blue-500/20">Member</span>
                  </div>
                  <p className="text-[11px] text-blue-300">View & Edit Profile →</p>
                </div>
              </div>

              {/* Account Navigation Options */}
              <div className="space-y-1">
                <div
                  onClick={() => {
                    setActiveTab('mbrProfilePage');
                    setIsMobileAccountOpen(false);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                    activeTab === 'mbrProfilePage' || activeTab === 'mbrProfile'
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  My Profile
                </div>
                <div
                  onClick={() => {
                    setActiveTab('mbrAccountPage');
                    setIsMobileAccountOpen(false);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                    activeTab === 'mbrAccountPage' || activeTab === 'mbrAccount'
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  My Credits
                </div>
                <div
                  onClick={() => {
                    setActiveTab('mbrSecurityPage');
                    setIsMobileAccountOpen(false);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                    activeTab === 'mbrSecurityPage'
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  My Security
                </div>
                <div
                  onClick={() => {
                    setActiveTab('mbrPreferencesPage');
                    setIsMobileAccountOpen(false);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                    activeTab === 'mbrPreferencesPage' || activeTab === 'mbrPreferences'
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  My Preferences
                </div>
                <div
                  onClick={() => {
                    setActiveTab('mbrPrivacySettingsPage');
                    setIsMobileAccountOpen(false);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                    activeTab === 'mbrPrivacySettingsPage' || activeTab === 'mbrPrivacy'
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  My Privacy
                </div>
                <div
                  onClick={() => {
                    setActiveTab('mbrHelpPage');
                    setIsMobileAccountOpen(false);
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                    activeTab === 'mbrHelpPage'
                      ? 'bg-white/10 text-white font-bold'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  Help
                </div>
                <div
                  onClick={() => {
                    setIsAboutOpen(true);
                    setIsMobileAccountOpen(false);
                  }}
                  className="px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-300 hover:bg-white/5 hover:text-white cursor-pointer transition-colors"
                >
                  About
                </div>
              </div>

              {/* Logout Option */}
              <div className="pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    userManager.userLogout();
                    setProfilePic(null);
                    setUserName('BackStory Member');
                    setActiveTab('publicPage');
                    setIsMobileAccountOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600/10 hover:bg-rose-600/20 text-rose-400 hover:text-rose-300 font-semibold text-xs border border-rose-500/20 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Session Inactivity Timeout Warning Modal (lazy-loaded when open) */}
      {isWarningOpen && isMemberLoggedIn && (
        <React.Suspense fallback={null}>
          <SessionTimeoutPanel
            isOpen={isWarningOpen && isMemberLoggedIn}
            remainingSeconds={remainingSeconds}
            onRenew={renewSession}
            onLogout={handleSessionTimeout}
          />
        </React.Suspense>
      )}

      {/* Terms of Service Modal Dialog (lazy-loaded when open) */}
      {isTermsOpen && (
        <React.Suspense fallback={null}>
          <TermsModelPanel
            isOpen={isTermsOpen}
            onClose={() => setIsTermsOpen(false)}
          />
        </React.Suspense>
      )}

      {/* Privacy Policy Modal Dialog (lazy-loaded when open) */}
      {isPrivacyOpen && (
        <React.Suspense fallback={null}>
          <PrivacyModelPanel
            isOpen={isPrivacyOpen}
            onClose={() => setIsPrivacyOpen(false)}
          />
        </React.Suspense>
      )}

      {/* About Modal Dialog (lazy-loaded when open) */}
      {isAboutOpen && (
        <React.Suspense fallback={null}>
          <AboutModelPanel
            isOpen={isAboutOpen}
            onClose={() => setIsAboutOpen(false)}
          />
        </React.Suspense>
      )}

      <AdminComponentTag name="MainLayout" />
    </div>
  );
}
