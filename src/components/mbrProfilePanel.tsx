import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Home, Compass, Briefcase, GraduationCap, Calendar, Heart, Loader2, ChevronDown, ChevronUp, BookOpen, Images, ChevronLeft, ChevronRight, X, Edit3, Save, Users, UserCheck, UserPlus, Clock, User } from 'lucide-react';
import { taskApi, mbrStatApi, mbrSettingsApi, resolveMediaUrl, MbrMedia, MbrStat, MbrSettings, isAudioMedia } from '@/src/services/api';
import { MEMBER_STORIES } from '@/src/features/publicPage/constants/memberData';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { useMemberCredits } from '@/src/services/creditBalanceService';

const MbrPhotoGalleryPanel = lazy(() => import('@/src/components/mbrPhotoGalleryPanel'));
const MbrConnectPanel = lazy(() => import('@/src/components/mbrConnectPanel'));
const ExhaustedCreditsModal = lazy(() => import('@/src/components/ExhaustedCreditsModal'));

export interface MbrProfilePanelProps {
  key?: React.Key;
  isSandbox?: boolean;
  profile?: any;
  memberId?: string;
  readOnly?: boolean;
  isConnected?: boolean;
  connectionGrpName?: string;
  isRequestSent?: boolean;
  viewerMbrId?: string | null;
  showConnectButton?: boolean;
  showReadStoryButton?: boolean;
  onConnectSuccess?: () => void;
  onClickReadStory?: (memberId: string) => void;
  onClickAuthorProfile?: () => void;
  enableHeaderStoryLink?: boolean;
  defaultCollapseIntro?: boolean;
  defaultCollapseDetails?: boolean;
  ignoreCollapseStorage?: boolean;
  clampIntroduction?: boolean;
  maxIntroLines?: number;
  /** Short-circuits per-card viewer/connection/privacy lookups on the public feed */
  publicFeedMode?: boolean;
  /** Optional pre-fetched credit exhaustion flag from parent list (avoids N per-card /mbr-accts calls) */
  hasExhaustedCredits?: boolean;
  /** Optional pre-resolved author->viewer assigned group ID from parent (avoids duplicate connection lookups) */
  assignedGrpId?: string | null;
  /** Disable the Photo Gallery button when the member has no profile gallery photos to view */
  disableEmptyPhotoGallery?: boolean;
}

export type SbMbrProfilePanelProps = MbrProfilePanelProps;
export type mbrProfilePanelProps = MbrProfilePanelProps;

const PROFILE_SWR_TTL_MS = 60_000;

interface CachedProfilePanelData {
  ts: number;
  profile?: any;
  mbrStat?: MbrStat | null;
  settings?: MbrSettings | null;
}

function readProfilePanelCache(mbrId?: string | null): CachedProfilePanelData | null {
  if (!mbrId) return null;
  try {
    const raw = sessionStorage.getItem(`sb_profile_panel_cache_${mbrId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedProfilePanelData;
    if (!parsed || Date.now() - (parsed.ts || 0) > PROFILE_SWR_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeProfilePanelCache(mbrId: string, patch: Partial<CachedProfilePanelData>): void {
  if (!mbrId) return;
  try {
    const existing = readProfilePanelCache(mbrId) || { ts: Date.now() };
    const next: CachedProfilePanelData = {
      ...existing,
      ...patch,
      ts: Date.now()
    };
    sessionStorage.setItem(`sb_profile_panel_cache_${mbrId}`, JSON.stringify(next));
  } catch {}
}

function readProfilePrivsCache(viewerId?: string | null, targetMbrId?: string | null): boolean | null {
  if (!targetMbrId) return null;
  try {
    const raw = sessionStorage.getItem(`sb_profile_privs_cache_${viewerId || 'anon'}_${targetMbrId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { ts: number; allowed: boolean };
    if (!parsed || Date.now() - (parsed.ts || 0) > PROFILE_SWR_TTL_MS) return null;
    return typeof parsed.allowed === 'boolean' ? parsed.allowed : null;
  } catch {
    return null;
  }
}

function writeProfilePrivsCache(viewerId: string | null | undefined, targetMbrId: string, allowed: boolean): void {
  if (!targetMbrId) return;
  try {
    sessionStorage.setItem(
      `sb_profile_privs_cache_${viewerId || 'anon'}_${targetMbrId}`,
      JSON.stringify({ ts: Date.now(), allowed })
    );
  } catch {}
}

// Deduplicate concurrent getMemberById requests across parent + MbrProfilePanel
const inflightMemberById = new Map<string, Promise<any>>();
function getDeduplicatedMemberById(targetId: string): Promise<any> {
  const existing = inflightMemberById.get(targetId);
  if (existing) return existing;
  const p = taskApi.getMemberById(targetId).finally(() => {
    inflightMemberById.delete(targetId);
  });
  inflightMemberById.set(targetId, p);
  return p;
}

let cachedGlobalGroupsPromise: Promise<any[]> | null = null;
function getCachedGroupsGlobal(): Promise<any[]> {
  if (!cachedGlobalGroupsPromise) {
    cachedGlobalGroupsPromise = taskApi.getGroupsGlobal().catch(() => {
      cachedGlobalGroupsPromise = null;
      return [];
    });
  }
  return cachedGlobalGroupsPromise;
}

function MbrProfilePanelBase({
  isSandbox = false,
  profile: propProfile,
  memberId,
  readOnly = false,
  isConnected: propIsConnected,
  connectionGrpName: propConnectionGrpName,
  isRequestSent: propIsRequestSent,
  viewerMbrId: propViewerMbrId,
  showConnectButton = true,
  showReadStoryButton = true,
  onConnectSuccess,
  onClickReadStory,
  onClickAuthorProfile,
  enableHeaderStoryLink = false,
  defaultCollapseIntro = false,
  defaultCollapseDetails = false,
  ignoreCollapseStorage = false,
  clampIntroduction = false,
  maxIntroLines = 8,
  publicFeedMode = false,
  hasExhaustedCredits: propHasExhaustedCredits,
  assignedGrpId: propAssignedGrpId,
  disableEmptyPhotoGallery = false,
}: MbrProfilePanelProps) {

  const initialTargetMbrId = propProfile?.mbrId || memberId || null;
  const initialSwrCache = useMemo(
    () => (isSandbox ? null : readProfilePanelCache(initialTargetMbrId)),
    [isSandbox, initialTargetMbrId]
  );

  const [loading, setLoading] = useState<boolean>(() => !propProfile && !initialSwrCache?.profile);
  const [profile, setProfile] = useState<any>(() => {
    const base = propProfile || initialSwrCache?.profile || null;
    if (!base) return null;
    const cachedPic = base.mbrId ? sessionStorage.getItem(`session_pic_${base.mbrId}`) : null;
    return {
      ...base,
      mbrProfilePic: resolveMediaUrl(cachedPic || base.mbrProfilePic || base.avatarUrl)
    };
  });
  const [settings, setSettings] = useState<MbrSettings | null>(() => {
    if (propProfile?.mbrSettings !== undefined) return propProfile.mbrSettings;
    if (initialSwrCache?.settings !== undefined) return initialSwrCache.settings;
    return null;
  });
  const [settingsLoaded, setSettingsLoaded] = useState<boolean>(
    Boolean(propProfile?.mbrSettings !== undefined || initialSwrCache?.settings !== undefined)
  );
  const [galleryItems, setGalleryItems] = useState<MbrMedia[]>([]);
  const [mbrStat, setMbrStat] = useState<MbrStat | null>(() => initialSwrCache?.mbrStat ?? null);
  const [isGalleryModalOpen, setIsGalleryModalOpen] = useState(false);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [requestSent, setRequestSent] = useState<boolean>(propIsRequestSent ?? false);
  const [currentGalleryIndex, setCurrentGalleryIndex] = useState(0);

  // Track which memberId has already initiated stats/settings/gallery fetches to prevent double-fetch when propProfile hydrates
  const fetchedAuxForMbrIdRef = useRef<string | null>(null);
  const fetchedGalleryForMbrIdRef = useRef<string | null>(null);

  // Resolved viewer member ID (resolve synchronously from sessionStorage to avoid extra render & effect re-run)
  const [resolvedViewerId, setResolvedViewerId] = useState<string | null>(() => {
    if (propViewerMbrId) return propViewerMbrId;
    try {
      const storedMbr = sessionStorage.getItem('sb_current_mbr');
      if (storedMbr) {
        const parsed = JSON.parse(storedMbr);
        if (parsed?.mbrId) return parsed.mbrId;
      }
    } catch {}
    return null;
  });
  // Skip /mbr-accts credit check when Read Story button is hidden or flag is supplied by parent
  const { isExhausted: hookExhaustedCredits } = useMemberCredits(
    !showReadStoryButton || propHasExhaustedCredits !== undefined ? undefined : (resolvedViewerId || undefined)
  );
  const hasExhaustedCredits = propHasExhaustedCredits !== undefined ? propHasExhaustedCredits : hookExhaustedCredits;
  const [showExhaustedCreditsModal, setShowExhaustedCreditsModal] = useState(false);

  useEffect(() => {
    if (publicFeedMode) return;
    if (propViewerMbrId) {
      setResolvedViewerId(propViewerMbrId);
      return;
    }
    const storedMbr = sessionStorage.getItem('sb_current_mbr');
    if (storedMbr) {
      try {
        const parsed = JSON.parse(storedMbr);
        if (parsed.mbrId) {
          setResolvedViewerId(parsed.mbrId);
          return;
        }
      } catch {}
    }
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u.user_id) {
          taskApi.getMemberByUserId(u.user_id).then((mbrProfile) => {
            if (mbrProfile && mbrProfile.mbrId) {
              setResolvedViewerId(mbrProfile.mbrId);
            }
          }).catch(() => {});
        }
      } catch {}
    }
  }, [propViewerMbrId]);

  const [resolvedConnectionGrpName, setResolvedConnectionGrpName] = useState<string>(propConnectionGrpName || '');
  const [resolvedIsConnected, setResolvedIsConnected] = useState<boolean>(propIsConnected ?? false);

  useEffect(() => {
    if (propConnectionGrpName !== undefined) {
      setResolvedConnectionGrpName(propConnectionGrpName);
    }
  }, [propConnectionGrpName]);

  useEffect(() => {
    if (propIsConnected !== undefined) {
      setResolvedIsConnected(propIsConnected);
    }
  }, [propIsConnected]);

  // Direct connection lookup fallback between viewer and profile member
  useEffect(() => {
    if (publicFeedMode) return;
    const fetchDirectConnection = async () => {
      if (!showConnectButton && propConnectionGrpName === undefined && propProfile?.isPubliclyAccessible) return;
      const targetMbrId = profile?.mbrId || memberId;
      if (!targetMbrId || !resolvedViewerId || targetMbrId === resolvedViewerId) return;
      if (propConnectionGrpName !== undefined && propIsConnected !== undefined) return;

      try {
        // Look up viewer's connection to target member (viewer is owner)
        let conns = await taskApi.getMemberConnections({
          mbrId: resolvedViewerId,
          connectedMbrId: targetMbrId
        }).catch(() => []);

        // Fallback: Check target's connection to viewer
        if (!conns || conns.length === 0) {
          conns = await taskApi.getMemberConnections({
            mbrId: targetMbrId,
            connectedMbrId: resolvedViewerId
          }).catch(() => []);
        }

        if (conns && conns.length > 0) {
          setResolvedIsConnected(true);
          const conn = conns[0];
          const connGrps = await taskApi.getMemberConnectionGrps({
            connectionId: conn.mbrConnectionId
          }).catch(() => []);

          if (connGrps && connGrps.length > 0 && connGrps[0].grpId) {
            const grpId = connGrps[0].grpId;
            const [globals, customs] = await Promise.all([
              getCachedGroupsGlobal(),
              taskApi.getGroupsCustom(conn.mbrId).catch(() => [])
            ]);
            const matched = [...globals, ...customs].find(g => g.grpId === grpId);
            if (matched?.grpName) {
              setResolvedConnectionGrpName(matched.grpName);
            }
          }
        }
      } catch (err) {
        console.warn("Could not fetch direct connection in MbrProfilePanel:", err);
      }
    };

    fetchDirectConnection();
  }, [profile?.mbrId, memberId, resolvedViewerId, propConnectionGrpName, propIsConnected, showConnectButton, propProfile?.isPubliclyAccessible]);

  // Sync isRequestSent prop or detect direct pending connection request to target member
  useEffect(() => {
    if (publicFeedMode) return;
    if (propIsRequestSent !== undefined) {
      setRequestSent(propIsRequestSent);
      return;
    }
    // Skip /mbr-contacts lookup when connect button is hidden or viewer is already connected
    if (!showConnectButton || resolvedIsConnected || propIsConnected === true) return;

    const targetMbrId = profile?.mbrId || memberId;
    if (!targetMbrId || !resolvedViewerId || targetMbrId === resolvedViewerId) return;

    let isMounted = true;
    const checkOutstandingRequest = async () => {
      try {
        if (!isSandbox && !targetMbrId.startsWith('sandbox-')) {
          const contacts = await taskApi.getMemberContacts(resolvedViewerId).catch(() => []);
          if (isMounted && Array.isArray(contacts)) {
            const hasPending = contacts.some(
              (c: any) =>
                c.mbrId === resolvedViewerId &&
                c.mbrContactMbrId === targetMbrId &&
                (!c.mbrContactResponseInd || c.mbrContactResponseInd === 0)
            );
            if (hasPending) {
              setRequestSent(true);
            }
          }
        } else {
          const savedContactsStr = sessionStorage.getItem(`sandbox_mbr_contacts_${resolvedViewerId}`);
          if (savedContactsStr && isMounted) {
            try {
              const savedContacts = JSON.parse(savedContactsStr);
              if (Array.isArray(savedContacts)) {
                const hasPending = savedContacts.some(
                  (c: any) =>
                    c.mbrId === resolvedViewerId &&
                    c.mbrContactMbrId === targetMbrId &&
                    (!c.mbrContactResponseInd || c.mbrContactResponseInd === 0)
                );
                if (hasPending) {
                  setRequestSent(true);
                }
              }
            } catch {}
          }
        }
      } catch (err) {
        console.warn("Could not check outstanding request in MbrProfilePanel:", err);
      }
    };

    checkOutstandingRequest();
    return () => {
      isMounted = false;
    };
  }, [propIsRequestSent, profile?.mbrId, memberId, resolvedViewerId, isSandbox, showConnectButton, resolvedIsConnected, propIsConnected]);

  const loggedInUserId = useMemo(() => {
    try {
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        return u.user_id || null;
      }
    } catch {}
    return null;
  }, []);

  const isSelf = useMemo(() => {
    // If no memberId or propProfile was provided, this panel loaded the author's own profile
    if (!memberId && !propProfile) return true;
    if (resolvedViewerId && profile?.mbrId && resolvedViewerId === profile.mbrId) return true;
    if (loggedInUserId && profile?.userId && loggedInUserId === profile.userId) return true;
    return false;
  }, [memberId, propProfile, resolvedViewerId, profile?.mbrId, profile?.userId, loggedInUserId]);

  // Profile group privileges state (governs whether viewer can view this profile)
  const [profileGroupPrivsAllowed, setProfileGroupPrivsAllowed] = useState<boolean>(() => {
    const cached = readProfilePrivsCache(resolvedViewerId, initialTargetMbrId);
    return cached !== null ? cached : true;
  });

  // Evaluate mbrProfileGroupPrivs for viewer
  useEffect(() => {
    if (publicFeedMode) {
      setProfileGroupPrivsAllowed(true);
      return;
    }
    const targetMbrId = profile?.mbrId || memberId;
    if (
      !targetMbrId ||
      isSelf ||
      propProfile?.isPubliclyAccessible === true ||
      profile?.mbrSettings?.mbrSettingsAllowPublicFlag === true ||
      settings?.mbrSettingsAllowPublicFlag === true
    ) {
      setProfileGroupPrivsAllowed(true);
      return;
    }

    const cachedPrivs = readProfilePrivsCache(resolvedViewerId, targetMbrId);
    if (cachedPrivs !== null) {
      setProfileGroupPrivsAllowed(cachedPrivs);
    }

    let isCancelled = false;

    const checkProfilePrivileges = async () => {
      try {
        // Batch independent lookups in parallel (and reuse parent's assignedGrpId when provided)
        const needConnLookup = propAssignedGrpId === undefined && Boolean(resolvedViewerId && targetMbrId);
        const [authorPrivs, globals, authorConns] = await Promise.all([
          !isSandbox && !targetMbrId.startsWith('sandbox-')
            ? taskApi.getMemberProfileGroupPrivs({ mbrId: targetMbrId }).catch(() => [])
            : Promise.resolve((() => {
                try {
                  const saved = sessionStorage.getItem(`sandbox_profile_privs_${targetMbrId}`);
                  return saved ? JSON.parse(saved) : [];
                } catch {
                  return [];
                }
              })()),
          getCachedGroupsGlobal().catch(() => []),
          needConnLookup
            ? taskApi.getMemberConnections({
                mbrId: targetMbrId,
                connectedMbrId: resolvedViewerId!
              }).catch(() => [])
            : Promise.resolve([])
        ]);

        if (!authorPrivs || authorPrivs.length === 0) {
          if (!isCancelled) {
            setProfileGroupPrivsAllowed(false);
            writeProfilePrivsCache(resolvedViewerId, targetMbrId, false);
          }
          return;
        }

        const pub = globals.find(g => g.grpName?.toLowerCase() === 'public');
        const publicGrpId = pub?.grpId || '13efcbad-d840-44ad-9b50-d6d2218e5cac';

        const assignedGrpIds: string[] = [];
        if (propAssignedGrpId) {
          assignedGrpIds.push(propAssignedGrpId);
        } else if (needConnLookup && authorConns && authorConns.length > 0) {
          const allConnGrps = await Promise.all(
            authorConns.map((conn: any) =>
              taskApi.getMemberConnectionGrps({ connectionId: conn.mbrConnectionId }).catch(() => [])
            )
          );
          for (const grpList of allConnGrps) {
            for (const cg of grpList || []) {
              if (cg.grpId && !assignedGrpIds.includes(cg.grpId)) {
                assignedGrpIds.push(cg.grpId);
              }
            }
          }
        }

        let hasAccess = false;
        let hasDenial = false;

        if (assignedGrpIds.length > 0) {
          for (const grpId of assignedGrpIds) {
            const assignedPriv = authorPrivs.find((p: any) => p.grpId === grpId);
            if (assignedPriv) {
              const val = (assignedPriv.privValueCd || '').toUpperCase();
              if (val === 'READ' || val === 'WRITE' || val === 'VIEW' || val.includes('VIEW') || val.includes('COMMENT')) {
                hasAccess = true;
                break;
              } else if (val === 'NONE' || val === 'HIDE') {
                hasDenial = true;
              }
            }
          }
        }

        if (!hasAccess && !hasDenial && publicGrpId) {
          const allowPublic = propProfile?.mbrSettingsAllowPublicFlag ?? propProfile?.mbrSettings?.mbrSettingsAllowPublicFlag ?? settings?.mbrSettingsAllowPublicFlag ?? true;
          if (allowPublic) {
            const pubPriv = authorPrivs.find((p: any) => p.grpId === publicGrpId);
            if (pubPriv) {
              const val = (pubPriv.privValueCd || '').toUpperCase();
              if (val === 'READ' || val === 'WRITE' || val === 'VIEW' || val.includes('VIEW') || val.includes('COMMENT')) {
                hasAccess = true;
              }
            }
          }
        }

        if (!isCancelled) {
          setProfileGroupPrivsAllowed(hasAccess);
          writeProfilePrivsCache(resolvedViewerId, targetMbrId, hasAccess);
        }
      } catch (err) {
        console.warn("Error evaluating profile group privileges in MbrProfilePanel:", err);
        if (!isCancelled) setProfileGroupPrivsAllowed(false);
      }
    };

    checkProfilePrivileges();

    return () => {
      isCancelled = true;
    };
  }, [profile?.mbrId, memberId, resolvedViewerId, isSelf, isSandbox, propAssignedGrpId, publicFeedMode]);

  // --- PHOTO DESCRIPTION EDIT STATE ---
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editDescriptionInput, setEditDescriptionInput] = useState('');
  const [savingDescription, setSavingDescription] = useState(false);

  // Session storage state for introduction accordion panel collapse persistence
  const [isIntroCollapsed, setIsIntroCollapsed] = useState<boolean>(() => {
    if (ignoreCollapseStorage) return defaultCollapseIntro;
    const key = (propProfile?.mbrId || memberId) ? `author_intro_collapsed_${propProfile?.mbrId || memberId}` : 'author_intro_collapsed';
    const saved = sessionStorage.getItem(key);
    if (saved !== null) {
      return saved === 'true';
    }
    return defaultCollapseIntro;
  });

  const toggleIntroAccordion = () => {
    setIsIntroCollapsed((prev) => {
      const nextState = !prev;
      if (!ignoreCollapseStorage) {
        const key = profile?.mbrId ? `author_intro_collapsed_${profile.mbrId}` : 'author_intro_collapsed';
        sessionStorage.setItem(key, String(nextState));
      }
      return nextState;
    });
  };

  // Session storage state for profile details accordion panel collapse persistence
  const [isDetailsCollapsed, setIsDetailsCollapsed] = useState<boolean>(() => {
    if (ignoreCollapseStorage) return defaultCollapseDetails;
    const key = (propProfile?.mbrId || memberId) ? `author_details_collapsed_${propProfile?.mbrId || memberId}` : 'author_details_collapsed';
    const saved = sessionStorage.getItem(key);
    if (saved !== null) {
      return saved === 'true';
    }
    return defaultCollapseDetails;
  });

  const toggleDetailsAccordion = () => {
    setIsDetailsCollapsed((prev) => {
      const nextState = !prev;
      if (!ignoreCollapseStorage) {
        const key = profile?.mbrId ? `author_details_collapsed_${profile.mbrId}` : 'author_details_collapsed';
        sessionStorage.setItem(key, String(nextState));
      }
      return nextState;
    });
  };

  // Reset collapse states when switching members with ignoreCollapseStorage enabled
  useEffect(() => {
    if (ignoreCollapseStorage) {
      setIsIntroCollapsed(defaultCollapseIntro);
      setIsDetailsCollapsed(defaultCollapseDetails);
    }
  }, [memberId, ignoreCollapseStorage, defaultCollapseIntro, defaultCollapseDetails]);

  useEffect(() => {
    if (propProfile) {
      const cachedPic = sessionStorage.getItem(`session_pic_${propProfile.mbrId}`);
      const mergedProfile = {
        ...propProfile,
        mbrProfilePic: resolveMediaUrl(cachedPic || propProfile.mbrProfilePic || propProfile.avatarUrl)
      };
      setProfile(mergedProfile);
      if (propProfile.mbrId) {
        if (!isSandbox) {
          writeProfilePanelCache(propProfile.mbrId, { profile: mergedProfile });
        }
        if (Array.isArray(propProfile.mbrProfileMedia)) {
          setGalleryItems(propProfile.mbrProfileMedia.filter((m: any) => !isAudioMedia(m)));
          fetchedGalleryForMbrIdRef.current = propProfile.mbrId;
        } else {
          setGalleryItems([]);
        }
        // Only fetch stats & settings once per memberId (avoids double-fetching when propProfile hydrates after memberId mount)
        const alreadyFetchedAux = fetchedAuxForMbrIdRef.current === propProfile.mbrId;
        if (propProfile.mbrStat !== undefined) {
          setMbrStat(propProfile.mbrStat);
        } else if (!alreadyFetchedAux) {
          fetchStats(propProfile.mbrId);
        }
        if (propProfile.mbrSettings !== undefined) {
          setSettings(propProfile.mbrSettings);
          setSettingsLoaded(true);
        } else if (!alreadyFetchedAux) {
          fetchSettings(propProfile.mbrId);
        }
        fetchedAuxForMbrIdRef.current = propProfile.mbrId;
      } else {
        setSettingsLoaded(true);
      }
      setLoading(false);
    } else if (memberId) {
      loadProfileById(memberId);
    } else {
      loadAuthorProfile();
    }
  }, [isSandbox, propProfile, memberId]);

  // Lazily fetch gallery items ONLY when the gallery modal is actually opened
  useEffect(() => {
    const targetMbrId = profile?.mbrId || memberId;
    if (!isGalleryModalOpen || !targetMbrId) return;
    if (fetchedGalleryForMbrIdRef.current === targetMbrId) return;
    fetchedGalleryForMbrIdRef.current = targetMbrId;
    fetchGallery(targetMbrId);
  }, [isGalleryModalOpen, profile?.mbrId, memberId]);

  const fetchSettings = async (targetMbrId: string) => {
    if (!targetMbrId) {
      setSettingsLoaded(true);
      return;
    }
    const realMbrId = targetMbrId === 'm1' ? 'e20986fa-0fb9-4081-ae5d-35bc8f504df0' : targetMbrId;
    if (isSandbox || targetMbrId.startsWith('sandbox-')) {
      const saved = sessionStorage.getItem(`sandbox_settings_${realMbrId}`);
      if (saved) {
        try {
          setSettings(JSON.parse(saved));
          setSettingsLoaded(true);
          return;
        } catch {}
      }
      setSettings(null);
      setSettingsLoaded(true);
      return;
    }
    try {
      const s = await mbrSettingsApi.getMemberSettings(realMbrId);
      if (s) {
        setSettings(s);
        writeProfilePanelCache(realMbrId, { settings: s });
      } else {
        setSettings(null);
      }
    } catch {
      setSettings(null);
    } finally {
      setSettingsLoaded(true);
    }
  };

  const fetchStats = async (targetMbrId: string) => {
    if (!targetMbrId) return;
    const realMbrId = targetMbrId === 'm1' ? 'e20986fa-0fb9-4081-ae5d-35bc8f504df0' : targetMbrId;
    if (isSandbox || targetMbrId.startsWith('sandbox-')) {
      setMbrStat({
        statId: 'mock-stat-1',
        mbrId: realMbrId,
        statStoriesPublishedCnt: propProfile?.statStoriesPublishedCnt ?? propProfile?.chaptersCount ?? 5,
        statLastPublishedDt: propProfile?.statLastPublishedDt ?? propProfile?.statStoriesPublishedDt ?? '2026-08-15T14:30:00Z',
        statStoriesViewedCnt: propProfile?.statStoriesViewedCnt ?? 42
      });
      return;
    }
    try {
      const stat = await mbrStatApi.getMemberStatByMbrId(realMbrId);
      if (stat) {
        setMbrStat(stat);
        writeProfilePanelCache(realMbrId, { mbrStat: stat });
      } else {
        setMbrStat(null);
      }
    } catch (err) {
      if (propProfile?.statStoriesPublishedCnt !== undefined) {
        setMbrStat({
          statId: 'prop-stat',
          mbrId: realMbrId,
          statStoriesPublishedCnt: propProfile.statStoriesPublishedCnt,
          statLastPublishedDt: propProfile.statLastPublishedDt ?? propProfile.statStoriesPublishedDt,
          statStoriesViewedCnt: propProfile.statStoriesViewedCnt ?? 0
        });
      } else {
        setMbrStat(null);
      }
    }
  };

  const loadProfileById = async (targetId: string) => {
    const cached = isSandbox ? null : readProfilePanelCache(targetId);
    if (cached?.profile) {
      setProfile(cached.profile);
      if (cached.mbrStat !== undefined) setMbrStat(cached.mbrStat);
      if (cached.settings !== undefined) {
        setSettings(cached.settings);
        setSettingsLoaded(true);
      }
      setLoading(false);
    } else {
      setProfile((prev: any) => (prev && (prev.mbrId === targetId || prev.id === targetId) ? prev : null));
      setLoading(true);
    }

    try {
      const staticM = MEMBER_STORIES.find((m) => m.id === targetId);
      if (staticM) {
        setProfile({
          mbrId: staticM.id,
          mbrFirstName: staticM.name.split(' ')[0] || staticM.name,
          mbrLastName: staticM.name.split(' ').slice(1).join(' ') || '',
          mbrLivesCityState: staticM.location,
          mbrFromCityState: staticM.location,
          mbrIntroduction: staticM.excerpt,
          mbrProfilePic: staticM.avatarUrl,
          mbrCreatedAt: `${staticM.joinedDate}-01-01T00:00:00Z`
        });
        fetchStats(staticM.id);
        setLoading(false);
        return;
      }

      // Kick off stats & settings in parallel with getMemberById (instead of waiting serially for getMemberById first)
      const alreadyFetchedAux = fetchedAuxForMbrIdRef.current === targetId;
      fetchedAuxForMbrIdRef.current = targetId;
      if (!alreadyFetchedAux) {
        fetchStats(targetId);
        fetchSettings(targetId);
      }

      const mbr = await getDeduplicatedMemberById(targetId);
      if (mbr) {
        const cachedPic = sessionStorage.getItem(`session_pic_${mbr.mbrId}`);
        const resolved = {
          ...mbr,
          mbrProfilePic: resolveMediaUrl(cachedPic || mbr.mbrProfilePic)
        };
        setProfile(resolved);
        writeProfilePanelCache(mbr.mbrId, { profile: resolved });
      }
    } catch (err) {
      console.error("Error loading member profile by ID:", err);
      const staticM = MEMBER_STORIES.find((m) => m.id === targetId);
      if (staticM) {
        setProfile({
          mbrId: staticM.id,
          mbrFirstName: staticM.name.split(' ')[0] || staticM.name,
          mbrLastName: staticM.name.split(' ').slice(1).join(' ') || '',
          mbrLivesCityState: staticM.location,
          mbrFromCityState: staticM.location,
          mbrIntroduction: staticM.excerpt,
          mbrProfilePic: staticM.avatarUrl,
          mbrCreatedAt: `${staticM.joinedDate}-01-01T00:00:00Z`
        });
        fetchStats(staticM.id);
        fetchSettings(staticM.id);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadAuthorProfile = async () => {
    setLoading(true);
    const userStr = sessionStorage.getItem('user');
    if (!userStr) {
      setLoading(false);
      return;
    }

    try {
      const u = JSON.parse(userStr);

      if (isSandbox) {
        // --- SANDBOX MODE ---
        const savedMbr = sessionStorage.getItem('sandbox_mbr');
        if (savedMbr) {
          const mbr = JSON.parse(savedMbr);
          setProfile(mbr);
          fetchGallery(mbr.mbrId);
          fetchStats(mbr.mbrId);
          fetchSettings(mbr.mbrId);
        } else {
          // Fallback Eleanor Hartwell template
          const defaultMbr = {
            mbrId: 'sandbox-id-eleanor',
            mbrFirstName: 'Eleanor',
            mbrLastName: 'Hartwell',
            mbrMiddleName: 'Ruth',
            mbrBirthDate: '1961-10-14',
            mbrGenderCd: 'Female',
            mbrRelationshipStatusCd: 'Widowed',
            mbrLivesCityState: 'Portland, OR',
            mbrFromCityState: 'Coos Bay, OR',
            mbrWorkAt: 'Portland Public Schools',
            mbrStudiedAt: 'University of Oregon',
            mbrIntroduction: `The rain was different in those days — softer, somehow. We would run down to the docks without coats, our mother calling after us from the porch while the salt mist off Coos Bay clung to our hair.

She spent her childhood in the company of her grandfather, Harold, a taciturn man who had served in the Pacific and come home carrying something he never named. He taught Eleanor to fish, to mend nets, and to sit quietly with discomfort — lessons she would draw on for the rest of her life.

When Harold died the summer Eleanor turned twelve, she began writing. Not because anyone encouraged her, but because silence had to go somewhere. The chapters that follow are Eleanor's attempt to trace the invisible threads connecting her childhood on the Oregon coast to the woman she became: a schoolteacher, a gardener, a painter, and a grandmother.`,
            mbrProfilePic: '/assets/avatars/default_avatar_female_1.jpg',
            mbrCreatedAt: '2020-10-01T00:00:00Z'
          };
          setProfile(defaultMbr);
          fetchGallery(defaultMbr.mbrId);
          fetchStats(defaultMbr.mbrId);
          fetchSettings(defaultMbr.mbrId);
        }
      } else {
        // --- LIVE DATABASE MODE ---
        const mbr = await taskApi.getMemberByUserId(u.user_id);
        if (mbr) {
          // Resolve cached session avatar picture if present
          const cachedPic = sessionStorage.getItem(`session_pic_${mbr.mbrId}`);
          setProfile({
            ...mbr,
            mbrProfilePic: resolveMediaUrl(cachedPic || mbr.mbrProfilePic)
          });
          fetchStats(mbr.mbrId);
          fetchSettings(mbr.mbrId);
        }
      }
    } catch (err) {
      console.error("Error loading author profile for sidebar panel:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchGallery = async (targetMbrId: string) => {
    if (!targetMbrId) return;
    try {
      const media = await taskApi.getMemberMedia(targetMbrId, { excludeAudio: true });
      if (media && media.length > 0) {
        const profilePhotos = media.filter(
          (m) => !isAudioMedia(m) && (m.mbrMediaCategoryCd || '').toLowerCase() === 'profile'
        );
        setGalleryItems(profilePhotos);
      }
    } catch (err) {
      console.error("Error fetching gallery items for author profile:", err);
    }
  };

  // Active gallery list: live user gallery items, or sandbox mock showcase if in sandbox mode
  const activeGalleryItems = useMemo<MbrMedia[]>(() => {
    if (galleryItems.length > 0) {
      return galleryItems;
    }
    if (!isSandbox) {
      if (profile?.mbrProfilePic) {
        return [
          {
            mbrMediaId: 'primary-pic',
            mbrId: profile?.mbrId || '',
            mbrMediaPath: profile.mbrProfilePic,
            mbrMediaOriginalFilename: 'Profile_Photo.jpg',
            mbrMediaDescription: `${profile?.mbrFirstName || 'Member'}'s Profile Picture`,
            mbrMediaCategoryCd: 'Profile'
          }
        ];
      }
      return [];
    }
    // Only in sandbox mode do we show sample showcase photos
    const mainPic = profile?.mbrProfilePic || '/assets/avatars/default_avatar_female_1.jpg';
    return [
      {
        mbrMediaId: 'f1',
        mbrId: profile?.mbrId || 'mbr-1',
        mbrMediaPath: mainPic,
        mbrMediaOriginalFilename: 'Main_Profile_Avatar.jpg',
        mbrMediaDescription: 'Member Main Profile Avatar',
        mbrMediaCategoryCd: 'Profile'
      },
      {
        mbrMediaId: 'f2',
        mbrId: profile?.mbrId || 'mbr-1',
        mbrMediaPath: '/storybook_family_sharing.webp',
        mbrMediaOriginalFilename: 'Family_Harbor_1965.jpg',
        mbrMediaDescription: 'Sunday mornings near the harbor in Coos Bay',
        mbrMediaCategoryCd: 'Profile'
      },
      {
        mbrMediaId: 'f3',
        mbrId: profile?.mbrId || 'mbr-1',
        mbrMediaPath: '/carousel_shared_history.webp',
        mbrMediaOriginalFilename: 'Oregon_Coastline.jpg',
        mbrMediaDescription: 'Walking along the coastal headlands',
        mbrMediaCategoryCd: 'Profile'
      },
      {
        mbrMediaId: 'f4',
        mbrId: profile?.mbrId || 'mbr-1',
        mbrMediaPath: '/storybook_friends_connection.webp',
        mbrMediaOriginalFilename: 'Teaching_Classroom.jpg',
        mbrMediaDescription: 'Teaching years at Lincoln Elementary School',
        mbrMediaCategoryCd: 'Profile'
      }
    ];
  }, [galleryItems, profile, isSandbox]);

  const currentGalleryItem = activeGalleryItems[currentGalleryIndex] || activeGalleryItems[0];

  const handlePrevPhoto = () => {
    setIsEditingDescription(false);
    setCurrentGalleryIndex((prev) => (prev - 1 + activeGalleryItems.length) % activeGalleryItems.length);
  };

  const handleNextPhoto = () => {
    setIsEditingDescription(false);
    setCurrentGalleryIndex((prev) => (prev + 1) % activeGalleryItems.length);
  };

  const handleSavePhotoDescription = async () => {
    if (!currentGalleryItem?.mbrMediaId) return;
    setSavingDescription(true);
    try {
      const updatedDesc = editDescriptionInput.trim();
      if (!isSandbox && !currentGalleryItem.mbrMediaId.startsWith('f1') && !currentGalleryItem.mbrMediaId.startsWith('f2')) {
        await taskApi.updateMemberMedia(currentGalleryItem.mbrMediaId, {
          mbrMediaDescription: updatedDesc
        });
      }
      setGalleryItems((prev) =>
        prev.map((item) =>
          item.mbrMediaId === currentGalleryItem.mbrMediaId
            ? { ...item, mbrMediaDescription: updatedDesc }
            : item
        )
      );
      setIsEditingDescription(false);
    } catch (err: any) {
      console.error("Failed to update photo description:", err);
    } finally {
      setSavingDescription(false);
    }
  };

  // Keyboard navigation shortcuts
  useEffect(() => {
    if (!isGalleryModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setIsEditingDescription(false);
        setCurrentGalleryIndex((prev) => (prev + 1) % activeGalleryItems.length);
      } else if (e.key === 'ArrowLeft') {
        setIsEditingDescription(false);
        setCurrentGalleryIndex((prev) => (prev - 1 + activeGalleryItems.length) % activeGalleryItems.length);
      } else if (e.key === 'Escape') {
        setIsEditingDescription(false);
        setIsGalleryModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGalleryModalOpen, activeGalleryItems.length]);

  if (loading) {
    return (
      <div className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-6 shadow-[0_8px_20px_rgba(0,0,0,0.01)] flex items-center justify-center min-h-[120px]">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
          <span className="text-[10px] text-slate-400 font-serif">Loading author card...</span>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-6 shadow-[0_8px_20px_rgba(0,0,0,0.01)] text-center text-xs text-slate-400 font-serif">
        Please complete your member profile settings to display your author card.
      </div>
    );
  }

  const firstName = profile.mbrFirstName || (profile.name ? profile.name.split(' ')[0] : '');
  const lastName = profile.mbrLastName || (profile.name ? profile.name.split(' ').slice(1).join(' ') : '');
  const fullName = firstName && lastName ? `${firstName} ${lastName}` : (profile.name || firstName || lastName || 'BackStory Member');
  
  // Initials for avatar fallback
  const initials = (profile.mbrFirstName?.[0] || '') + (profile.mbrLastName?.[0] || '') || (profile.name ? profile.name.split(' ').map((w: string) => w[0]).join('').toUpperCase() : 'SB');

  // Calculate Age from mbrBirthDate
  const calculateAge = (birthDateStr?: string): number | null => {
    if (!birthDateStr) return null;
    try {
      const birthDate = new Date(birthDateStr);
      if (isNaN(birthDate.getTime())) return null;
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    } catch (e) {
      return null;
    }
  };

  const age = calculateAge(profile.mbrBirthDate) ?? (isSandbox ? 64 : null);
  const livesIn = profile.mbrLivesCityState || profile.location || (isSandbox ? 'Portland, OR' : null);
  const fromLocation = profile.mbrFromCityState || (isSandbox ? 'Coos Bay, OR' : null);
  const worksAt = profile.mbrWorkAt || (isSandbox ? 'Lincoln Elementary School' : null);
  const studiedAt = profile.mbrStudiedAt || (isSandbox ? 'University of Oregon' : null);
  const relationshipStatus = profile.mbrRelationshipStatusCd || (isSandbox ? 'Widowed' : null);
  const introductionText = profile.mbrIntroduction || profile.excerpt;

  const formatPublishedDate = (dateStr?: string | null): string | null => {
    if (!dateStr) return null;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime()) || d.getUTCFullYear() <= 2000) return null;
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return null;
    }
  };

  const publishedCount = isSandbox
    ? (mbrStat?.statStoriesPublishedCnt ?? profile?.statStoriesPublishedCnt ?? profile?.chaptersCount ?? 5)
    : (mbrStat?.statStoriesPublishedCnt ?? profile?.mbrStat?.statStoriesPublishedCnt ?? profile?.statStoriesPublishedCnt ?? 0);
  const rawLastPublishedDt =
    publishedCount > 0
      ? (mbrStat?.statLastPublishedDt ?? profile?.mbrStat?.statLastPublishedDt ?? profile?.statLastPublishedDt ?? profile?.statStoriesPublishedDt ?? (isSandbox ? '2026-08-15T14:30:00Z' : null))
      : null;
  const lastPublishedFormatted = formatPublishedDate(rawLastPublishedDt);

  const isConnected = resolvedIsConnected;
  const connectionGrpName = resolvedConnectionGrpName;


  // Check profile group privileges in mbrProfileGroupPrivs (must have view or view & comment privs)
  if (!isSelf && !profileGroupPrivsAllowed) {
    return null;
  }

  // Settings visibility flags (if setting is FALSE, do not display label & value)
  const showBirthYr = settings ? settings.mbrSettingsShowBirthYr !== false : true;
  const showGender = settings ? settings.mbrSettingsShowGender !== false : true;
  const showRelationship = settings ? settings.mbrSettingsShowRelationship !== false : true;
  const showTown = settings ? settings.mbrSettingsShowTown !== false : true;
  const showWorksAt = settings ? settings.mbrSettingsShowWorksAt !== false : true;
  const showStudiedAt = settings ? settings.mbrSettingsShowStudiedAt !== false : true;
  const showIntroduction = settings ? settings.mbrSettingsShowIntroduction !== false : true;
  const showPhotoGallery = settings ? settings.mbrSettingsShowPhotoGallery !== false : true;

  const handleNavigateToEditProfile = (e: React.MouseEvent) => {
    if (!isSelf) return;
    e.preventDefault();
    e.stopPropagation();
    if (onClickAuthorProfile) {
      onClickAuthorProfile();
    } else {
      window.dispatchEvent(new CustomEvent('open-member-profile'));
    }
  };

  const canNavigateHeaderToStory = !isSelf && enableHeaderStoryLink && Boolean(profile?.mbrId || profile?.id || memberId);

  const handleNavigateToStoryPage = (e: React.MouseEvent) => {
    if (!canNavigateHeaderToStory) return;
    e.preventDefault();
    e.stopPropagation();
    const targetMbrId = profile?.mbrId || profile?.id || memberId || '';
    if (onClickReadStory && targetMbrId) {
      onClickReadStory(targetMbrId);
    } else if (targetMbrId) {
      window.dispatchEvent(new CustomEvent('open-member-story', { detail: { memberId: targetMbrId } }));
    }
  };

  return (
    <div className="bg-[#FDFCFB] border border-[#EFECE7] hover:border-slate-300/80 rounded-3xl p-5 shadow-[0_8px_20px_rgba(0,0,0,0.01)] hover:shadow-[0_12px_28px_rgba(0,0,0,0.06)] transition-all duration-300 flex flex-col gap-4 relative overflow-hidden group">
      {/* Top Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-1 group-hover:h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-all duration-300" />

      {/* Top Header & Metadata Block */}
      <div className="flex items-start gap-4">
        {/* Avatar image */}
        {isSelf || canNavigateHeaderToStory ? (
          <button
            type="button"
            onClick={isSelf ? handleNavigateToEditProfile : handleNavigateToStoryPage}
            title={isSelf ? 'Edit your profile' : `View ${fullName}'s story page`}
            aria-label={isSelf ? 'Edit your profile' : `View ${fullName}'s story page`}
            className="relative w-14 h-14 md:w-16 md:h-16 shrink-0 mt-0.5 rounded-2xl cursor-pointer hover:ring-2 hover:ring-blue-400/70 hover:scale-[1.03] active:scale-[0.98] transition-all focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {profile.mbrProfilePic ? (
              <img
                src={profile.mbrProfilePic}
                alt={fullName}
                className="w-full h-full rounded-2xl object-cover border border-[#EFECE7] shadow-xs"
              />
            ) : (
              <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-slate-100 to-slate-50 border border-slate-200 flex items-center justify-center font-serif text-slate-700 font-bold text-xl">
                {initials}
              </div>
            )}
          </button>
        ) : (
          <div className="relative w-14 h-14 md:w-16 md:h-16 shrink-0 mt-0.5">
            {profile.mbrProfilePic ? (
              <img
                src={profile.mbrProfilePic}
                alt={fullName}
                className="w-full h-full rounded-2xl object-cover border border-[#EFECE7] shadow-xs"
              />
            ) : (
              <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-slate-100 to-slate-50 border border-slate-200 flex items-center justify-center font-serif text-slate-700 font-bold text-xl">
                {initials}
              </div>
            )}
          </div>
        )}

        {/* Name & Metadata Rows Column */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-xl md:text-2xl font-black text-slate-800 tracking-tight leading-tight">
              {isSelf || canNavigateHeaderToStory ? (
                <button
                  type="button"
                  onClick={isSelf ? handleNavigateToEditProfile : handleNavigateToStoryPage}
                  title={isSelf ? 'Edit your profile' : `View ${fullName}'s story page`}
                  className="text-left hover:text-blue-700 hover:underline decoration-blue-400/70 underline-offset-4 transition-colors cursor-pointer focus:outline-none focus:underline"
                >
                  {fullName}
                </button>
              ) : (
                fullName
              )}
            </h2>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Photo Gallery Icon Button */}
              {showPhotoGallery && (() => {
                const profilePhotoCount = Array.isArray(profile?.mbrProfileMedia)
                  ? profile.mbrProfileMedia.filter((m: any) => !isAudioMedia(m)).length
                  : galleryItems.filter((m) => !isAudioMedia(m)).length;
                const isPhotoGalleryDisabled = disableEmptyPhotoGallery && profilePhotoCount === 0;
                return (
                  <button
                    type="button"
                    disabled={isPhotoGalleryDisabled}
                    onClick={() => {
                      if (isPhotoGalleryDisabled) return;
                      setCurrentGalleryIndex(0);
                      setIsGalleryModalOpen(true);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 border rounded-xl text-xs font-semibold transition-all shadow-xs shrink-0 ${
                      isPhotoGalleryDisabled
                        ? 'bg-slate-100 text-slate-400 border-slate-200/80 cursor-not-allowed opacity-60'
                        : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200/80 cursor-pointer hover:scale-105 active:scale-95'
                    }`}
                    title={isPhotoGalleryDisabled ? 'No photos to view' : 'Open Photo Gallery'}
                    aria-disabled={isPhotoGalleryDisabled}
                  >
                    <Images className={`w-3.5 h-3.5 ${isPhotoGalleryDisabled ? 'text-slate-400' : 'text-blue-600'}`} />
                    <span className="hidden sm:inline font-sans text-xs">Photo Gallery</span>
                  </button>
                );
              })()}
            </div>
          </div>

          {/* Metadata Rows */}
          <div className="space-y-1.5 text-xs">
            {/* Lives In */}
            {showTown && livesIn && (
              <div className="flex items-center gap-1.5 text-slate-700">
                <Home className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">LIVES IN:</span>
                <span className="font-semibold text-slate-800">{livesIn}</span>
              </div>
            )}

            {/* From (Moved down to a separate line) */}
            {showTown && fromLocation && (
              <div className="flex items-center gap-1.5 text-slate-700">
                <Compass className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">FROM:</span>
                <span className="font-semibold text-slate-800">{fromLocation}</span>
              </div>
            )}

            {/* Story Publication Stats */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-700 pt-0.5">
              <div className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">STORIES PUBLISHED:</span>
                <span className="font-semibold text-slate-800">{publishedCount}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">LAST PUBLISHED:</span>
                <span className="font-semibold text-slate-800">{lastPublishedFormatted || 'None'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Divider and Collapsible Accordion Profile Details Section */}
      {((showWorksAt && worksAt) || (showStudiedAt && studiedAt) || (showRelationship && relationshipStatus) || (showGender && profile.mbrGenderCd) || (showBirthYr && age !== null)) && (
        <div className="pt-3 border-t border-[#EFECE7]">
          {/* Accordion Header Button */}
          <button
            type="button"
            onClick={toggleDetailsAccordion}
            className="w-full flex items-center justify-between py-1 text-left cursor-pointer group"
          >
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-slate-700 group-hover:text-slate-900 transition-colors">
              <User className="w-3.5 h-3.5 text-blue-500" />
              <span>Profile Details</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
              <span>{isDetailsCollapsed ? 'Expand' : 'Collapse'}</span>
              {isDetailsCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform" />
              )}
            </div>
          </button>

          {/* Accordion Body with Smooth Animation */}
          <AnimatePresence initial={false}>
            {!isDetailsCollapsed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
                className="overflow-hidden pt-2 space-y-2 text-xs"
              >
                {/* Works At */}
                {showWorksAt && worksAt && (
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Briefcase className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">WORKS AT:</span>
                    <span className="font-semibold text-slate-800">{worksAt}</span>
                  </div>
                )}

                {/* Studied At */}
                {showStudiedAt && studiedAt && (
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <GraduationCap className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                    <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">STUDIED AT:</span>
                    <span className="font-semibold text-slate-800">{studiedAt}</span>
                  </div>
                )}

                {/* Relationship Status, Gender & Age */}
                {((showRelationship && relationshipStatus) || (showGender && profile.mbrGenderCd) || (showBirthYr && age !== null)) && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-slate-700">
                    {showRelationship && relationshipStatus && (
                      <div className="flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">RELATIONSHIP STATUS:</span>
                        <span className="font-semibold text-slate-800">{relationshipStatus}</span>
                      </div>
                    )}
                    {showGender && profile.mbrGenderCd && (
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                        <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">GENDER:</span>
                        <span className="font-semibold text-slate-800">{profile.mbrGenderCd}</span>
                      </div>
                    )}
                    {showBirthYr && age !== null && (
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">AGE:</span>
                        <span className="font-semibold text-slate-800">{age}</span>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Divider and Collapsible Accordion Introduction Section */}
      {showIntroduction && introductionText && (
        <div className="pt-3 border-t border-[#EFECE7]">
          {/* Accordion Header Button */}
          <button
            type="button"
            onClick={toggleIntroAccordion}
            className="w-full flex items-center justify-between py-1 text-left cursor-pointer group"
          >
            <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-slate-700 group-hover:text-slate-900 transition-colors">
              <BookOpen className="w-3.5 h-3.5 text-blue-500" />
              <span>Introduction</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400">
              <span>{isIntroCollapsed ? 'Expand' : 'Collapse'}</span>
              {isIntroCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-transform" />
              )}
            </div>
          </button>

          {/* Accordion Body with Smooth Animation */}
          <AnimatePresence initial={false}>
            {!isIntroCollapsed && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
                className="overflow-hidden pt-2"
              >
                <div className="pl-3.5 border-l-2 border-slate-500">
                  <p
                    className="text-slate-700 dark:text-slate-200 font-serif text-[15px] sm:text-base leading-[1.75] font-normal whitespace-pre-line"
                    style={
                      clampIntroduction
                        ? {
                            display: '-webkit-box',
                            WebkitLineClamp: maxIntroLines,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }
                        : undefined
                    }
                  >
                    {introductionText}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Photo Gallery Reusable Modal Dialog */}
      <Suspense fallback={null}>
        {profile?.mbrId && isGalleryModalOpen && (
          <MbrPhotoGalleryPanel
            isOpen={isGalleryModalOpen}
            onClose={() => setIsGalleryModalOpen(false)}
            mbrId={profile.mbrId}
            categoryCd="Profile"
            categoryTitle="Profile"
            isSandbox={isSandbox}
            maxPhotos={20}
            readOnly={readOnly}
          />
        )}

        {/* Connect Modal Dialog */}
        {profile?.mbrId && isConnectModalOpen && (
          <MbrConnectPanel
            isOpen={isConnectModalOpen}
            onClose={() => setIsConnectModalOpen(false)}
            targetMember={profile}
            viewerMbrId={resolvedViewerId}
            onSuccess={() => {
              setRequestSent(true);
              if (onConnectSuccess) {
                onConnectSuccess();
              }
            }}
          />
        )}
      </Suspense>

      {/* --- LOWER ACTION BAR (Connection Status/Actions) --- */}
      <div className="pt-3 border-t border-[#EFECE7] flex items-center justify-between gap-3">
        {/* LOWER LEFT: Connection Badge (or Connect Button / Request Sent / Author Profile) */}
        <div className="flex items-center min-h-[32px]">
          {isSelf ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (onClickAuthorProfile) {
                  onClickAuthorProfile();
                } else {
                  window.dispatchEvent(new CustomEvent('open-member-profile'));
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm active:scale-95 border border-blue-600 font-sans shrink-0"
              title="View and edit your profile settings"
            >
              <User className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
          ) : isConnected ? (
            <div
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200/90 rounded-xl text-xs font-serif shadow-2xs transition-all hover:bg-emerald-100/90 shrink-0"
              title={connectionGrpName ? `Connection Group: ${connectionGrpName}` : 'Connected Member'}
            >
              <Users className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="font-bold text-xs tracking-tight">
                {connectionGrpName ? connectionGrpName : 'Connected'}
              </span>
            </div>
          ) : requestSent ? (
            <div
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-50 text-amber-800 border border-amber-200/80 rounded-xl text-xs font-serif shadow-2xs shrink-0"
              title="Connection request sent"
            >
              <Users className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="font-bold text-xs tracking-tight">Request Sent</span>
            </div>
          ) : showConnectButton ? (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsConnectModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/80 rounded-xl text-xs font-serif font-semibold shadow-2xs hover:shadow-xs transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0"
              title="Connect with this member"
            >
              <UserPlus className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Connect</span>
            </button>
          ) : null}
        </div>

        {/* LOWER RIGHT: Read Story button */}
        <div className="flex items-center gap-2">
          {showReadStoryButton && !readOnly && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (hasExhaustedCredits) {
                  setShowExhaustedCreditsModal(true);
                  return;
                }
                const targetMbrId = profile?.mbrId || profile?.id || memberId || '';
                if (onClickReadStory && targetMbrId) {
                  onClickReadStory(targetMbrId);
                } else if (targetMbrId) {
                  window.dispatchEvent(new CustomEvent('open-member-story', { detail: { memberId: targetMbrId } }));
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-serif font-bold rounded-xl shadow-xs transition-all duration-150 cursor-pointer active:scale-95 group shrink-0 ${
                hasExhaustedCredits
                  ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 opacity-70'
                  : 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow'
              }`}
              title={hasExhaustedCredits ? 'Credits exhausted - click to purchase via My Account' : "Read member's stories"}
            >
              <BookOpen className="w-3.5 h-3.5 text-blue-200 group-hover:text-white transition-colors" />
              <span>Read Stories</span>
              <ChevronRight className="w-3 h-3 text-blue-200 group-hover:translate-x-0.5 transition-transform" />
            </button>
          )}
        </div>
      </div>

      {showExhaustedCreditsModal && (
        <Suspense fallback={null}>
          <ExhaustedCreditsModal
            isOpen={showExhaustedCreditsModal}
            onClose={() => setShowExhaustedCreditsModal(false)}
            actionAttempted="Reading member stories"
          />
        </Suspense>
      )}

      <AdminComponentTag name="mbrProfilePanel" />
    </div>
  );
}


const MbrProfilePanel = React.memo(MbrProfilePanelBase);

export default MbrProfilePanel;
export { MbrProfilePanel, MbrProfilePanel as mbrProfilePanel, MbrProfilePanel as SbMbrProfilePanel };

