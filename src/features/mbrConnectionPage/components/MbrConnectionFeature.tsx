import React, { useState, useEffect, useMemo, useCallback, useRef, useDeferredValue, lazy, Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import { taskApi, Mbr, GroupGlobal, GroupCustom, MbrConnection, MbrConnectionGrp, MbrContact } from '@/src/services/api.ts';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { 
  MbrConnectionFeatureProps, 
  UnifiedGroupOption, 
  MemberConnectionItem, 
  ConnectionFilterType,
  ConnectionSection,
  MemberInvitationItem,
  MemberRequestItem
} from '../types';
import ManageConnectionsMenu from './ManageConnectionsMenu';
import ConnectionsHeader from './ConnectionsHeader';
import ConnectionsHeaderPanel from './ConnectionsHeaderPanel';
import ConnectionsWelcomePanel from './ConnectionsWelcomePanel';
import GroupHeader from './GroupHeader';
import ConnectionSearchToolbar from './ConnectionSearchToolbar';
import GroupConnectionsList from './GroupConnectionsList';
import InvitationsHeader from './InvitationsHeader';
import RequestsHeader from './RequestsHeader';
import ConnectionPageHeaderPanel from './ConnectionPageHeaderPanel';
import ConnectionMobileMenuBar from './ConnectionMobileMenuBar';
import InviteOthersViaEmailCard from './InviteOthersViaEmailCard';
import SbMbrSearchCard from './SbMbrSearchCard';
import RightColumn from './RightColumn';
import { detectUserLocation, getCachedUserLocation, UserLocation } from '@/src/utils/userLocation';
import { useCoachMarks } from '@/src/features/coachMarks';

const AcceptInvitationModal = lazy(() => import('./AcceptInvitationModal'));
const InviteOthersEmailModal = lazy(() => import('./InviteOthersEmailModal'));
const SbMbrSearchResults = lazy(() => import('./SbMbrSearchResults'));
const InvitationsList = lazy(() => import('./InvitationsList'));
const RequestsList = lazy(() => import('./RequestsList'));

const SEARCH_PAGE_SIZE = 5;
const AUTO_SCROLL_LIMIT = 20;

function resolveInitialMemberIdentity(): { mbrId: string; email: string } {
  let mbrId = '9edb4311-a4bc-428a-8317-833f0f08fea1';
  let email = 'eleanor.vance@storybook.ai';
  try {
    const storedMbr = sessionStorage.getItem('sb_current_mbr') || sessionStorage.getItem('mbr');
    if (storedMbr) {
      const parsed = JSON.parse(storedMbr);
      if (parsed?.mbrId) mbrId = parsed.mbrId;
      if (parsed?.mbrEmailAddress) email = parsed.mbrEmailAddress;
    }
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      const u = JSON.parse(userStr);
      if (u?.email) email = u.email;
      if (mbrId === '9edb4311-a4bc-428a-8317-833f0f08fea1' && (u?.mbr_id || u?.mbrId)) {
        mbrId = u.mbr_id || u.mbrId;
      }
    }
  } catch {}
  return { mbrId, email };
}

export default function MbrConnectionFeature({ isSandbox, onClickBack, onDirtyChange, onNavigate, onClickReadStory }: MbrConnectionFeatureProps) {
  // Navigation / View state: '' (default overview) | 'my-connections' (Make Connections) | 'groups' (My Connections) | 'invitations' | 'requests'
  const [activeSection, setActiveSection] = useState<ConnectionSection>(() => {
    try {
      const { mbrId } = resolveInitialMemberIdentity();
      if (mbrId && sessionStorage.getItem(`sb_has_connections_${mbrId}`) === '1') {
        return 'groups';
      }
    } catch {}
    return '';
  });
  const [initialSectionResolved, setInitialSectionResolved] = useState<boolean>(() => {
    try {
      const { mbrId } = resolveInitialMemberIdentity();
      return Boolean(mbrId && sessionStorage.getItem(`sb_has_connections_${mbrId}`) !== null);
    } catch {
      return false;
    }
  });
  const hasAppliedInitialSectionRef = useRef<boolean>(false);
  const [inviteEmailModalOpen, setInviteEmailModalOpen] = useState<boolean>(false);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mql = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [currentMbrId, setCurrentMbrId] = useState<string>(() => resolveInitialMemberIdentity().mbrId);
  const [mbrEmail, setMbrEmail] = useState<string>(() => resolveInitialMemberIdentity().email);
  const [groups, setGroups] = useState<UnifiedGroupOption[]>([]);
  const [items, setItems] = useState<Record<string, MemberConnectionItem>>({});
  const [invitations, setInvitations] = useState<Record<string, MemberInvitationItem>>({});
  const [requests, setRequests] = useState<Record<string, MemberRequestItem>>({});
  
  // Search and Filtering State for Groups view
  const [searchQuery, setSearchQuery] = useState<string>('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [groupFilter, setGroupFilter] = useState<ConnectionFilterType>('ALL');

  // Search and Processing State for "Make Connections" view
  const [mbrSearchQuery, setMbrSearchQuery] = useState<string>('');

  const [userLocation, setUserLocation] = useState<UserLocation | null>(getCachedUserLocation());
  const [searchMembers, setSearchMembers] = useState<any[]>([]);
  const [searchLoading, setSearchLoading] = useState<boolean>(true);
  const [searchLoadingMore, setSearchLoadingMore] = useState<boolean>(false);
  const [searchHasMore, setSearchHasMore] = useState<boolean>(true);
  const { requestAutoTour } = useCoachMarks();

  useEffect(() => {
    return requestAutoTour('connections_tour', {
      delayMs: 900,
      blocked: !initialSectionResolved || (activeSection !== '' && activeSection !== 'my-connections') || (activeSection === 'my-connections' && searchLoading)
    });
  }, [requestAutoTour, initialSectionResolved, activeSection, searchLoading]);

  // User location detection: defer until "Make Connections" search tab is opened
  useEffect(() => {
    if (activeSection !== 'my-connections') return;
    let isMounted = true;
    detectUserLocation().then((loc) => {
      if (isMounted && loc) {
        setUserLocation(loc);
      }
    });

    const handleLocUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<UserLocation | null>;
      if (isMounted) {
        setUserLocation(customEvent.detail || null);
      }
    };

    window.addEventListener('user_location:detected', handleLocUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('user_location:detected', handleLocUpdate);
    };
  }, [activeSection]);

  const handleRefreshLocation = useCallback(async () => {
    const loc = await detectUserLocation(true);
    if (loc) {
      setUserLocation(loc);
    }
  }, []);

  // Accept Connection Group Selection Modal State
  const [acceptModalInvitation, setAcceptModalInvitation] = useState<MemberInvitationItem | null>(null);

  // Since all changes are saved immediately, dirty state is always false
  useEffect(() => {
    if (onDirtyChange) {
      onDirtyChange(false);
    }
  }, [onDirtyChange]);

  // Handle direct navigation events
  useEffect(() => {
    const handleNavAttempt = (e: any) => {
      const targetTab = e.detail?.targetTab;
      if (targetTab && onNavigate) {
        onNavigate(targetTab);
      } else {
        onClickBack();
      }
    };

    window.addEventListener('attempt-connection-navigation', handleNavAttempt);
    return () => window.removeEventListener('attempt-connection-navigation', handleNavAttempt);
  }, [onClickBack, onNavigate]);

  // Load all data: current user, members, groups, connections, invitations, requests
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Identify logged-in member ID & email (prefer synchronous sessionStorage first)
      const initialIdentity = resolveInitialMemberIdentity();
      let resolvedMbrId = initialIdentity.mbrId;
      let resolvedEmail = initialIdentity.email;

      if (!isSandbox && resolvedMbrId === '9edb4311-a4bc-428a-8317-833f0f08fea1') {
        const userStr = sessionStorage.getItem('user');
        if (userStr) {
          try {
            const u = JSON.parse(userStr);
            if (u.email) resolvedEmail = u.email;
            if (u.user_id) {
              const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
              if (mbrProfile && mbrProfile.mbrId) {
                resolvedMbrId = mbrProfile.mbrId;
                if (mbrProfile.mbrEmailAddress) resolvedEmail = mbrProfile.mbrEmailAddress;
              }
            }
          } catch {}
        }
      }
      setCurrentMbrId(resolvedMbrId);
      setMbrEmail(resolvedEmail);

      // 2-6. Batch-fetch Connections, Connection Groups, Members, Global/Custom Groups, and Contacts in parallel
      let connections: MbrConnection[] = [];
      let connectionGrps: MbrConnectionGrp[] = [];
      let allMembers: Mbr[] = [];
      let fetchedGlobals: GroupGlobal[] = [];
      let fetchedCustoms: GroupCustom[] = [];
      let rawContacts: MbrContact[] = [];

      if (!isSandbox) {
        const workspace = await taskApi.getMemberConnectionsWorkspace(resolvedMbrId);
        connections = workspace.connections || [];
        connectionGrps = workspace.connectionGrps || [];
        allMembers = Object.values(workspace.members || {});
        fetchedGlobals = workspace.groupsGlobal || [];
        fetchedCustoms = workspace.groupsCustom || [];
        rawContacts = workspace.contacts || [];
      } else {
        const savedConns = sessionStorage.getItem(`sandbox_mbr_connections_${resolvedMbrId}`);
        const savedGrps = sessionStorage.getItem(`sandbox_mbr_connection_grps_${resolvedMbrId}`);
        if (savedConns) {
          try { connections = JSON.parse(savedConns); } catch {}
        }
        if (savedGrps) {
          try { connectionGrps = JSON.parse(savedGrps); } catch {}
        }
        allMembers = [
          {
            mbrId: 'e1a2b3c4-1111-4000-8000-000000000001',
            mbrFirstName: 'Eleanor',
            mbrLastName: 'Vance',
            mbrEmailAddress: 'eleanor.vance@storybook.ai',
            mbrLivesCityState: 'Boston, MA',
            mbrFromCityState: 'Concord, NH',
            mbrProfilePic: '/assets/avatars/default_avatar_female_1.jpg',
            mbrWorkAt: 'Architectural Historian'
          },
          {
            mbrId: 'e1a2b3c4-2222-4000-8000-000000000002',
            mbrFirstName: 'Thomas',
            mbrLastName: 'Sterling',
            mbrEmailAddress: 'thomas.sterling@storybook.ai',
            mbrLivesCityState: 'New York, NY',
            mbrFromCityState: 'Philadelphia, PA',
            mbrProfilePic: '/assets/avatars/default_avatar_male_1.jpg',
            mbrWorkAt: 'University Professor'
          },
          {
            mbrId: 'e1a2b3c4-3333-4000-8000-000000000003',
            mbrFirstName: 'Clara',
            mbrLastName: 'Oswald',
            mbrEmailAddress: 'clara.oswald@storybook.ai',
            mbrLivesCityState: 'London, UK',
            mbrFromCityState: 'Blackpool, UK',
            mbrProfilePic: '/assets/avatars/default_avatar_female_2.jpg',
            mbrWorkAt: 'High School Literature Teacher'
          },
          {
            mbrId: 'e1a2b3c4-4444-4000-8000-000000000004',
            mbrFirstName: 'Arthur',
            mbrLastName: 'Pendelton',
            mbrEmailAddress: 'arthur.pendelton@storybook.ai',
            mbrLivesCityState: 'Chicago, IL',
            mbrFromCityState: 'Detroit, MI',
            mbrProfilePic: '/assets/avatars/default_avatar_male_2.jpg',
            mbrWorkAt: 'Senior Civil Engineer'
          },
          {
            mbrId: 'e1a2b3c4-5555-4000-8000-000000000005',
            mbrFirstName: 'Miriam',
            mbrLastName: 'Al-Mansoor',
            mbrEmailAddress: 'miriam.mansoor@storybook.ai',
            mbrLivesCityState: 'Toronto, ON',
            mbrFromCityState: 'Dubai, UAE',
            mbrProfilePic: '/assets/avatars/default_avatar_female_3.jpg',
            mbrWorkAt: 'Biomedical Researcher'
          },
          {
            mbrId: 'e1a2b3c4-6666-4000-8000-000000000006',
            mbrFirstName: 'Samuel',
            mbrLastName: 'Rivers',
            mbrEmailAddress: 'samuel.rivers@storybook.ai',
            mbrLivesCityState: 'Austin, TX',
            mbrFromCityState: 'Nashville, TN',
            mbrProfilePic: '/assets/avatars/default_avatar_male_3.jpg',
            mbrWorkAt: 'Music Producer & Composer'
          },
          {
            mbrId: 'e1a2b3c4-7777-4000-8000-000000000007',
            mbrFirstName: 'Beatrice',
            mbrLastName: 'Fontaine',
            mbrEmailAddress: 'beatrice.fontaine@storybook.ai',
            mbrLivesCityState: 'Montreal, QC',
            mbrFromCityState: 'Paris, France',
            mbrProfilePic: '/assets/avatars/default_avatar_female_1.jpg',
            mbrWorkAt: 'Documentary Filmmaker'
          },
          {
            mbrId: 'e1a2b3c4-8888-4000-8000-000000000008',
            mbrFirstName: 'Henry',
            mbrLastName: 'Zimmerman',
            mbrEmailAddress: 'henry.zimmerman@storybook.ai',
            mbrLivesCityState: 'San Francisco, CA',
            mbrFromCityState: 'Seattle, WA',
            mbrProfilePic: '/assets/avatars/default_avatar_male_1.jpg',
            mbrWorkAt: 'Software Architect'
          }
        ];
      }

      // Filter connected members: either connected in DB or fallback sandbox members
      const connectedMbrIds = new Set(connections.map(c => c.mbrConnectionMbrId));
      let connectedMembers = allMembers.filter(m => m.mbrId !== resolvedMbrId && (connectedMbrIds.size === 0 || connectedMbrIds.has(m.mbrId)));
      if (connectedMembers.length === 0 && allMembers.length > 0) {
        connectedMembers = allMembers.filter(m => m.mbrId !== resolvedMbrId);
      }

      // 4. Populate Global and Custom Groups (already fetched in parallel for Live mode)
      if (isSandbox) {
        fetchedGlobals = [
          { grpId: '00000000-0000-4000-8000-000000000001', grpName: 'Family', grpDescription: 'Immediate and extended family', grpSortOrder: 10 },
          { grpId: '00000000-0000-4000-8000-000000000002', grpName: 'Friends', grpDescription: 'Close friends & peers', grpSortOrder: 20 },
          { grpId: '00000000-0000-4000-8000-000000000003', grpName: 'Work', grpDescription: 'Colleagues & professional circle', grpSortOrder: 30 },
          { grpId: '00000000-0000-4000-8000-000000000004', grpName: 'Public', grpDescription: 'All BackStory members', grpSortOrder: 40 }
        ];
        fetchedCustoms = [
          { grpId: '00000000-0000-4000-8000-0000000000c1', mbrId: resolvedMbrId, grpName: 'Book Club', grpSortOrder: 50 },
          { grpId: '00000000-0000-4000-8000-0000000000c2', mbrId: resolvedMbrId, grpName: 'Travel Buddies', grpSortOrder: 60 }
        ];
      }

      if (!fetchedGlobals || fetchedGlobals.length === 0) {
        fetchedGlobals = [
          { grpId: '00000000-0000-4000-8000-000000000001', grpName: 'Family', grpDescription: 'Immediate and extended family', grpSortOrder: 10 },
          { grpId: '00000000-0000-4000-8000-000000000002', grpName: 'Friends', grpDescription: 'Close friends & peers', grpSortOrder: 20 },
          { grpId: '00000000-0000-4000-8000-000000000003', grpName: 'Work', grpDescription: 'Colleagues & professional circle', grpSortOrder: 30 },
          { grpId: '00000000-0000-4000-8000-000000000004', grpName: 'Public', grpDescription: 'All BackStory members', grpSortOrder: 40 }
        ];
      }

      const unifiedGroups: UnifiedGroupOption[] = [
        ...fetchedGlobals.map(g => ({
          grpId: g.grpId,
          grpName: g.grpName,
          grpDescription: g.grpDescription,
          grpSortOrder: g.grpSortOrder,
          isCustom: false
        })),
        ...fetchedCustoms.map(c => ({
          grpId: c.grpId,
          grpName: c.grpName,
          grpDescription: 'Custom Member Group',
          grpSortOrder: c.grpSortOrder,
          isCustom: true
        }))
      ];

      unifiedGroups.sort((a, b) => {
        const orderA = a.grpSortOrder != null ? a.grpSortOrder : Infinity;
        const orderB = b.grpSortOrder != null ? b.grpSortOrder : Infinity;
        if (orderA !== orderB) return orderA - orderB;
        return a.grpName.localeCompare(b.grpName);
      });
      setGroups(unifiedGroups);

      // 5. Build lookup map: target member ID -> { mbrConnection, mbrConnectionGrp }
      const connectionByTargetMbr = new Map<string, MbrConnection>();
      for (const conn of connections) {
        connectionByTargetMbr.set(conn.mbrConnectionMbrId, conn);
      }

      const connectionGrpByConnId = new Map<string, MbrConnectionGrp>();
      for (const cg of connectionGrps) {
        connectionGrpByConnId.set(cg.mbrConnectionId, cg);
      }

      const newItems: Record<string, MemberConnectionItem> = {};
      for (const m of connectedMembers) {
        const existingConn = connectionByTargetMbr.get(m.mbrId);
        const existingConnGrp = existingConn ? connectionGrpByConnId.get(existingConn.mbrConnectionId) : undefined;
        const assignedGrpId = existingConnGrp ? existingConnGrp.grpId : '';

        newItems[m.mbrId] = {
          member: m,
          mbrConnectionId: existingConn?.mbrConnectionId,
          mbrConnectionGrpId: existingConnGrp?.mbrConnectionGrpId,
          selectedGrpId: assignedGrpId,
          originalGrpId: assignedGrpId
        };
      }

      setItems(newItems);

      const hasConnections = Object.keys(newItems).length >= 1;
      try {
        sessionStorage.setItem(`sb_has_connections_${resolvedMbrId}`, hasConnections ? '1' : '0');
      } catch {}
      if (!hasAppliedInitialSectionRef.current) {
        hasAppliedInitialSectionRef.current = true;
        setActiveSection((prev) => {
          if (hasConnections && prev === '') return 'groups';
          if (!hasConnections && prev === 'groups') return '';
          return prev;
        });
      }

      // 6. Populate Sandbox mbrContact records if in sandbox mode
      if (isSandbox) {
        const savedContacts = sessionStorage.getItem(`sandbox_mbr_contacts_${resolvedMbrId}`);
        if (savedContacts) {
          try { rawContacts = JSON.parse(savedContacts); } catch {}
        } else {
          // Default sample invitations & requests for demo
          rawContacts = [
            {
              mbrContactId: 'inv-101',
              mbrId: 'a1b2c3d4-0001-4000-8000-000000000001',
              mbrContactMbrId: resolvedMbrId,
              mbrContactEmail: 'sarah.jenkins@storybook.ai',
              mbrContactMsg: 'Hi Eleanor! I loved your recent chapter on historic architecture in Boston and would love to connect with you.',
              mbrContactReasonCd: 'FRIEND',
              mbrContactResponseInd: 0,
              mbrContactCreatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
              grpId: '00000000-0000-4000-8000-000000000002'
            },
            {
              mbrContactId: 'inv-102',
              mbrId: 'a1b2c3d4-0002-4000-8000-000000000002',
              mbrContactMbrId: resolvedMbrId,
              mbrContactEmail: 'david.chen@storybook.ai',
              mbrContactMsg: 'Hello Eleanor, hope you are doing well. Reaching out to connect regarding our shared photography activities!',
              mbrContactReasonCd: 'WORK',
              mbrContactResponseInd: 0,
              mbrContactCreatedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
              grpId: '00000000-0000-4000-8000-000000000003'
            },
            {
              mbrContactId: 'req-201',
              mbrId: resolvedMbrId,
              mbrContactMbrId: 'a1b2c3d4-0003-4000-8000-000000000003',
              mbrContactEmail: resolvedEmail,
              mbrContactMsg: 'Hi Marcus! Reaching out to connect regarding your recent memoirs in Chicago.',
              mbrContactReasonCd: 'FRIEND',
              mbrContactResponseInd: 0,
              mbrContactCreatedAt: new Date(Date.now() - 86400000 * 1).toISOString(),
              grpId: '00000000-0000-4000-8000-000000000002'
            }
          ];
          sessionStorage.setItem(`sandbox_mbr_contacts_${resolvedMbrId}`, JSON.stringify(rawContacts));
        }
      }

      // 7. Filter pending Invitations and pending Outgoing Requests first
      const pendingInvitations = rawContacts.filter(c => {
        const isRecipient = c.mbrContactMbrId ? c.mbrContactMbrId === resolvedMbrId : c.mbrId !== resolvedMbrId;
        const isPending = c.mbrContactResponseInd !== 1;
        return isRecipient && isPending;
      });

      const pendingRequests = rawContacts.filter(c => {
        const isSender = c.mbrId === resolvedMbrId;
        const isPending = !c.mbrContactResponseInd || c.mbrContactResponseInd === 0;
        return isSender && isPending;
      });

      // Pre-populate referencedProfilesMap with already-fetched allMembers to avoid redundant getMemberById calls
      const referencedProfilesMap = new Map<string, Mbr>();
      for (const m of allMembers) {
        if (m && m.mbrId) {
          referencedProfilesMap.set(m.mbrId, m);
        }
      }

      // Collect only missing member IDs referenced by pending invitations or requests
      const missingMbrIds = new Set<string>();
      for (const c of pendingInvitations) {
        if (c.mbrId && !referencedProfilesMap.has(c.mbrId)) missingMbrIds.add(c.mbrId);
      }
      for (const c of pendingRequests) {
        if (c.mbrContactMbrId && !referencedProfilesMap.has(c.mbrContactMbrId)) missingMbrIds.add(c.mbrContactMbrId);
      }

      if (!isSandbox && missingMbrIds.size > 0) {
        const idList = Array.from(missingMbrIds);
        const fetchedProfiles = await Promise.all(idList.map(id => taskApi.getMemberById(id).catch(() => null)));
        for (const p of fetchedProfiles) {
          if (p && p.mbrId) {
            referencedProfilesMap.set(p.mbrId, p);
          }
        }
      }

      // Fallback mock profiles
      const mockProfiles: Record<string, Partial<Mbr>> = {
        'a1b2c3d4-0001-4000-8000-000000000001': {
          mbrFirstName: 'Sarah',
          mbrLastName: 'Jenkins',
          mbrEmailAddress: 'sarah.jenkins@storybook.ai',
          mbrLivesCityState: 'Cambridge, MA',
          mbrWorkAt: 'Book Editor & Novelist'
        },
        'a1b2c3d4-0002-4000-8000-000000000002': {
          mbrFirstName: 'David',
          mbrLastName: 'Chen',
          mbrEmailAddress: 'david.chen@storybook.ai',
          mbrLivesCityState: 'Seattle, WA',
          mbrWorkAt: 'Landscape Photographer'
        },
        'a1b2c3d4-0003-4000-8000-000000000003': {
          mbrFirstName: 'Marcus',
          mbrLastName: 'Aurelius',
          mbrEmailAddress: 'marcus.aurelius@storybook.ai',
          mbrLivesCityState: 'Chicago, IL',
          mbrWorkAt: 'Philosopher & Author'
        }
      };

      const newInvitationsMap: Record<string, MemberInvitationItem> = {};
      for (const contact of pendingInvitations) {
        const senderProfile = referencedProfilesMap.get(contact.mbrId) || (isSandbox ? (mockProfiles[contact.mbrId] as Mbr) : null) || {
          mbrId: contact.mbrId,
          mbrFirstName: contact.mbrContactEmail ? contact.mbrContactEmail.split('@')[0] : 'BackStory',
          mbrLastName: 'Member',
          mbrEmailAddress: contact.mbrContactEmail
        };

        newInvitationsMap[contact.mbrContactId] = {
          contact,
          senderMember: senderProfile,
          selectedDecision: null,
          originalDecision: null
        };
      }
      setInvitations(newInvitationsMap);

      const newRequestsMap: Record<string, MemberRequestItem> = {};
      for (const contact of pendingRequests) {
        const targetMbrId = contact.mbrContactMbrId || '';
        const targetProfile = referencedProfilesMap.get(targetMbrId) || (isSandbox ? (mockProfiles[targetMbrId] as Mbr) : null) || {
          mbrId: targetMbrId,
          mbrFirstName: 'BackStory',
          mbrLastName: 'Member',
          mbrEmailAddress: 'member@backstory.ai'
        };

        newRequestsMap[contact.mbrContactId] = {
          contact,
          targetMember: targetProfile,
          selectedDecision: null,
          originalDecision: null
        };
      }
      setRequests(newRequestsMap);

    } catch (err: any) {
      console.error("Failed to load connections, invitations & requests data:", err);
      setError(err?.message || "Failed to load member connections data.");
    } finally {
      setInitialSectionResolved(true);
      setLoading(false);
    }
  }, [isSandbox]);

  useEffect(() => {
    loadData();

    const handleInvitationsUpdated = (e: Event) => {
      if ((e as CustomEvent)?.detail?.source === 'MbrConnectionFeature') return;
      loadData();
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key && !e.key.startsWith('sandbox_mbr_') && e.key !== 'sb_current_mbr') return;
      loadData();
    };
    window.addEventListener('invitations-updated', handleInvitationsUpdated);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('invitations-updated', handleInvitationsUpdated);
      window.removeEventListener('storage', handleStorage);
    };
  }, [loadData]);

  // Set of member IDs with outstanding outgoing requests
  const pendingRequestsSet = useMemo(() => {
    const set = new Set<string>();
    (Object.values(requests) as MemberRequestItem[]).forEach(item => {
      if (item.contact?.mbrContactMbrId) {
        set.add(item.contact.mbrContactMbrId);
      }
      if (item.targetMember?.mbrId) {
        set.add(item.targetMember.mbrId);
      }
    });
    return set;
  }, [requests]);

  // Handle section switching
  const handleSelectSection = (targetSection: ConnectionSection) => {
    hasAppliedInitialSectionRef.current = true;
    setInitialSectionResolved(true);
    setActiveSection(targetSection);
  };

  // Immediate update: Group dropdown selection change for a member in Connections
  const handleGroupSelect = useCallback(async (targetMbrId: string, grpId: string) => {
    const currentItem = itemsRef.current[targetMbrId];
    if (!currentItem) return;

    // Optimistically update local state immediately
    setItems(prev => {
      const item = prev[targetMbrId];
      if (!item) return prev;
      return {
        ...prev,
        [targetMbrId]: {
          ...item,
          selectedGrpId: grpId,
          originalGrpId: grpId
        }
      };
    });

    try {
      let connId = currentItem.mbrConnectionId;
      let connGrpId = currentItem.mbrConnectionGrpId;

      if (grpId === '') {
        // Remove group assignment
        if (connGrpId && !isSandbox) {
          try {
            await taskApi.deleteMemberConnectionGrp(connGrpId);
          } catch (e) {
            console.warn("Could not delete connection group:", e);
          }
        }
        setItems(prev => {
          const it = prev[targetMbrId];
          if (!it) return prev;
          return {
            ...prev,
            [targetMbrId]: { ...it, mbrConnectionGrpId: undefined }
          };
        });
      } else {
        // Ensure member connection exists
        if (!connId) {
          if (!isSandbox) {
            const createdConn = await taskApi.createMemberConnection({
              mbrId: currentMbrId,
              mbrConnectionMbrId: targetMbrId
            });
            connId = createdConn.mbrConnectionId;
          } else {
            connId = `conn-${Date.now()}-${targetMbrId.slice(0, 4)}`;
          }
        }

        // Create or update connection group
        if (connGrpId) {
          if (!isSandbox) {
            await taskApi.updateMemberConnectionGrp(connGrpId, {
              mbrConnectionId: connId,
              grpId: grpId
            });
          }
        } else {
          if (!isSandbox) {
            const createdConnGrp = await taskApi.createMemberConnectionGrp({
              mbrConnectionId: connId,
              grpId: grpId
            });
            connGrpId = createdConnGrp.mbrConnectionGrpId;
          } else {
            connGrpId = `conngrp-${Date.now()}`;
          }
        }

        setItems(prev => {
          const it = prev[targetMbrId];
          if (!it) return prev;
          return {
            ...prev,
            [targetMbrId]: {
              ...it,
              mbrConnectionId: connId,
              mbrConnectionGrpId: connGrpId
            }
          };
        });
      }

      if (isSandbox) {
        const updatedList = Object.values({
          ...itemsRef.current,
          [targetMbrId]: {
            ...currentItem,
            selectedGrpId: grpId,
            originalGrpId: grpId,
            mbrConnectionId: connId,
            mbrConnectionGrpId: grpId === '' ? undefined : connGrpId
          }
        }) as MemberConnectionItem[];

        const allConns = updatedList
          .filter(it => it.mbrConnectionId)
          .map(it => ({
            mbrConnectionId: it.mbrConnectionId!,
            mbrId: currentMbrId,
            mbrConnectionMbrId: it.member.mbrId
          }));
        sessionStorage.setItem(`sandbox_mbr_connections_${currentMbrId}`, JSON.stringify(allConns));

        const allConnGrps = updatedList
          .filter(it => it.mbrConnectionGrpId && it.selectedGrpId)
          .map(it => ({
            mbrConnectionGrpId: it.mbrConnectionGrpId!,
            mbrConnectionId: it.mbrConnectionId!,
            grpId: it.selectedGrpId
          }));
        sessionStorage.setItem(`sandbox_mbr_connection_grps_${currentMbrId}`, JSON.stringify(allConnGrps));
      }
    } catch (err: any) {
      console.error("Failed to update member connection group:", err);
      setError(err?.message || "Failed to update connection group.");
    }
  }, [currentMbrId, isSandbox]);

  // Confirm & Accept Invitation (remove invite only AFTER update succeeds)
  const handleConfirmAcceptInvitation = async (contactId: string, selectedGrpId: string) => {
    const invItem = invitations[contactId];
    if (!invItem) return;

    setError(null);

    try {
      const senderMbrId = invItem.contact.mbrId;
      const timestamp = new Date().toISOString();

      if (!isSandbox) {
        await taskApi.updateMemberContact(contactId, {
          mbrContactResponseInd: 1,
          mbrContactResponseDt: timestamp
        });

        // 1. Recipient -> Sender Connection & Group
        try {
          const recipientConn = await taskApi.createMemberConnection({
            mbrId: currentMbrId,
            mbrConnectionMbrId: senderMbrId
          });
          if (selectedGrpId && recipientConn?.mbrConnectionId) {
            await taskApi.createMemberConnectionGrp({
              mbrConnectionId: recipientConn.mbrConnectionId,
              grpId: selectedGrpId
            }).catch(() => null);
          }

          // 2. Sender -> Recipient Connection & Group
          const senderConn = await taskApi.createMemberConnection({
            mbrId: senderMbrId,
            mbrConnectionMbrId: currentMbrId
          });
          const senderOriginalGrpId = invItem.contact.grpId;
          if (senderOriginalGrpId && senderConn?.mbrConnectionId) {
            await taskApi.createMemberConnectionGrp({
              mbrConnectionId: senderConn.mbrConnectionId,
              grpId: senderOriginalGrpId
            }).catch(() => null);
          }
        } catch (e) {
          console.warn("Could not create bidirectional connections for accepted invitation:", e);
        }
      } else {
        const rawContactsStr = sessionStorage.getItem(`sandbox_mbr_contacts_${currentMbrId}`);
        if (rawContactsStr) {
          try {
            const rawContacts: MbrContact[] = JSON.parse(rawContactsStr);
            for (const c of rawContacts) {
              if (c.mbrContactId === contactId) {
                c.mbrContactResponseInd = 1;
                c.mbrContactResponseDt = timestamp;
              }
            }
            sessionStorage.setItem(`sandbox_mbr_contacts_${currentMbrId}`, JSON.stringify(rawContacts));
          } catch {}
        }

        const rawConnsStr = sessionStorage.getItem(`sandbox_mbr_connections_${currentMbrId}`);
        let connsList: any[] = [];
        if (rawConnsStr) {
          try { connsList = JSON.parse(rawConnsStr); } catch {}
        }

        const newConnId1 = `conn-${Date.now()}-${senderMbrId.slice(0, 4)}-recip`;
        connsList.push({
          mbrConnectionId: newConnId1,
          mbrId: currentMbrId,
          mbrConnectionMbrId: senderMbrId
        });

        if (selectedGrpId) {
          const rawConnGrpsStr = sessionStorage.getItem(`sandbox_mbr_connection_grps_${currentMbrId}`);
          let connGrpsList: any[] = [];
          if (rawConnGrpsStr) {
            try { connGrpsList = JSON.parse(rawConnGrpsStr); } catch {}
          }
          connGrpsList.push({
            mbrConnectionGrpId: `cg-${Date.now()}-1`,
            mbrConnectionId: newConnId1,
            grpId: selectedGrpId
          });
          sessionStorage.setItem(`sandbox_mbr_connection_grps_${currentMbrId}`, JSON.stringify(connGrpsList));
        }

        const newConnId2 = `conn-${Date.now()}-${senderMbrId.slice(0, 4)}-sender`;
        connsList.push({
          mbrConnectionId: newConnId2,
          mbrId: senderMbrId,
          mbrConnectionMbrId: currentMbrId
        });

        const senderOriginalGrpId = invItem.contact.grpId;
        if (senderOriginalGrpId) {
          const rawConnGrpsStr = sessionStorage.getItem(`sandbox_mbr_connection_grps_${currentMbrId}`);
          let connGrpsList: any[] = [];
          if (rawConnGrpsStr) {
            try { connGrpsList = JSON.parse(rawConnGrpsStr); } catch {}
          }
          connGrpsList.push({
            mbrConnectionGrpId: `cg-${Date.now()}-2`,
            mbrConnectionId: newConnId2,
            grpId: senderOriginalGrpId
          });
          sessionStorage.setItem(`sandbox_mbr_connection_grps_${currentMbrId}`, JSON.stringify(connGrpsList));
        }

        sessionStorage.setItem(`sandbox_mbr_connections_${currentMbrId}`, JSON.stringify(connsList));
      }

      // Refresh from backend/sandbox first so the invite disappears cleanly after the update completes
      await loadData();
      setInvitations(prev => {
        if (!prev[contactId]) return prev;
        const next = { ...prev };
        delete next[contactId];
        return next;
      });
      setSuccess("Invitation accepted and member added to connections.");
      setTimeout(() => setSuccess(null), 3500);
      window.dispatchEvent(new CustomEvent('invitations-updated', { detail: { source: 'MbrConnectionFeature' } }));
    } catch (err: any) {
      console.error("Failed to accept invitation:", err);
      setError(err?.message || "Failed to accept invitation.");
    }
  };

  // Immediate update: Ignore Invitation
  const handleIgnoreInvitation = async (contactId: string) => {
    const invItem = invitations[contactId];
    if (!invItem) return;

    // Optimistically remove from invitations immediately
    setInvitations(prev => {
      const next = { ...prev };
      delete next[contactId];
      return next;
    });

    try {
      const timestamp = new Date().toISOString();
      if (!isSandbox) {
        await taskApi.updateMemberContact(contactId, {
          mbrContactResponseInd: 1,
          mbrContactResponseDt: timestamp
        });
      } else {
        const rawContactsStr = sessionStorage.getItem(`sandbox_mbr_contacts_${currentMbrId}`);
        if (rawContactsStr) {
          try {
            const rawContacts: MbrContact[] = JSON.parse(rawContactsStr);
            for (const c of rawContacts) {
              if (c.mbrContactId === contactId) {
                c.mbrContactResponseInd = 1;
                c.mbrContactResponseDt = timestamp;
              }
            }
            sessionStorage.setItem(`sandbox_mbr_contacts_${currentMbrId}`, JSON.stringify(rawContacts));
          } catch {}
        }
      }

      window.dispatchEvent(new CustomEvent('invitations-updated', { detail: { source: 'MbrConnectionFeature' } }));
    } catch (err: any) {
      console.error("Failed to ignore invitation:", err);
      setError(err?.message || "Failed to ignore invitation.");
      await loadData();
    }
  };

  // Immediate update: Withdraw Outgoing Request
  const handleWithdrawRequest = async (contactId: string) => {
    // Optimistically remove from requests immediately
    setRequests(prev => {
      const next = { ...prev };
      delete next[contactId];
      return next;
    });

    try {
      if (!isSandbox) {
        await taskApi.deleteMemberContact(contactId);
      } else {
        const rawContactsStr = sessionStorage.getItem(`sandbox_mbr_contacts_${currentMbrId}`);
        if (rawContactsStr) {
          try {
            const rawContacts: MbrContact[] = JSON.parse(rawContactsStr);
            const remaining = rawContacts.filter(c => c.mbrContactId !== contactId);
            sessionStorage.setItem(`sandbox_mbr_contacts_${currentMbrId}`, JSON.stringify(remaining));
          } catch {}
        }
      }
    } catch (err: any) {
      console.error("Failed to withdraw connection request:", err);
      setError(err?.message || "Failed to withdraw connection request.");
      await loadData();
    }
  };

  // Set of group IDs that correspond to the Public group
  const publicGroupIds = useMemo(() => {
    const set = new Set<string>();
    groups.forEach(g => {
      if ((g.grpName || '').trim().toLowerCase() === 'public') {
        set.add(g.grpId);
      }
    });
    set.add('00000000-0000-4000-8000-000000000004');
    return set;
  }, [groups]);

  // Helper: check if a member is in a non-public group
  const isMemberInNonPublicGroup = useCallback((selectedGrpId?: string | null) => {
    if (!selectedGrpId || selectedGrpId.trim() === '') return false;
    return !publicGroupIds.has(selectedGrpId);
  }, [publicGroupIds]);

  // Precompute non-public groups once so ConnectionSearchToolbar and MemberConnectionCard don't re-filter on every render
  const assignableGroups = useMemo(
    () => groups.filter(g => (g.grpName || '').trim().toLowerCase() !== 'public'),
    [groups]
  );

  // Filtered member list for My Groups view (only members in non-public groups are displayed)
  const filteredMemberList = useMemo(() => {
    const list = Object.values(items) as MemberConnectionItem[];
    const query = deferredSearchQuery.trim().toLowerCase();
    return list.filter(item => {
      // Exclude members not in non-public groups
      if (!isMemberInNonPublicGroup(item.selectedGrpId)) {
        return false;
      }

      if (query) {
        const name = `${item.member.mbrFirstName || ''} ${item.member.mbrLastName || ''}`.toLowerCase();
        const location = `${item.member.mbrLivesCityState || ''} ${item.member.mbrFromCityState || ''}`.toLowerCase();
        const email = (item.member.mbrEmailAddress || '').toLowerCase();
        if (!name.includes(query) && !location.includes(query) && !email.includes(query)) {
          return false;
        }
      }

      if (groupFilter !== 'ALL' && groupFilter !== 'ASSIGNED') {
        return item.selectedGrpId === groupFilter;
      }

      return true;
    });
  }, [items, deferredSearchQuery, groupFilter, isMemberInNonPublicGroup]);

  // Statistics counters: only count members in non-public groups
  const nonPublicConnectedMembers = useMemo(() => {
    return (Object.values(items) as MemberConnectionItem[]).filter(it =>
      isMemberInNonPublicGroup(it.selectedGrpId)
    );
  }, [items, isMemberInNonPublicGroup]);

  const totalConnectionsCount = nonPublicConnectedMembers.length;
  const assignedCount = nonPublicConnectedMembers.length;
  
  const pendingInvitationsList = useMemo(() => Object.values(invitations) as MemberInvitationItem[], [invitations]);
  const pendingInvitationsCount = pendingInvitationsList.length;

  const pendingRequestsList = useMemo(() => Object.values(requests) as MemberRequestItem[], [requests]);
  const pendingRequestsCount = pendingRequestsList.length;

  // Connections lookup map for MbrProfilePanel cards
  const connectionsMap = useMemo(() => {
    const map = new Map<string, { isConnected: boolean; grpName?: string }>();
    const groupNameById = new Map<string, string>();
    groups.forEach(g => groupNameById.set(g.grpId, g.grpName));

    (Object.values(items) as any[]).forEach((it: any) => {
      if (it.member && it.member.mbrId) {
        const inNonPublicGroup = isMemberInNonPublicGroup(it.selectedGrpId);
        if (inNonPublicGroup) {
          const grpName = groupNameById.get(it.selectedGrpId);
          map.set(it.member.mbrId, {
            isConnected: true,
            grpName: grpName || (it.mbrConnectionId ? 'Connected' : undefined)
          });
        }
      }
    });
    return map;
  }, [items, groups, isMemberInNonPublicGroup]);

  const prevMbrSearchQueryRef = useRef(mbrSearchQuery);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const connectionsMapRef = useRef(connectionsMap);
  connectionsMapRef.current = connectionsMap;

  // Member search for "Make Connections" section (0ms on mount/toggle, 350ms debounce when typing)
  useEffect(() => {
    if (activeSection !== 'my-connections') return;
    let isMounted = true;
    const controller = new AbortController();
    const isQueryChange = mbrSearchQuery !== prevMbrSearchQueryRef.current;
    prevMbrSearchQueryRef.current = mbrSearchQuery;

    setSearchLoading(true);

    const runSearch = async () => {
      try {
        const queryTrimmed = mbrSearchQuery.trim();
        // Guardrail: single-character searches are deferred until at least 2 characters are entered
        const effectiveQuery = queryTrimmed.length === 1 ? undefined : (queryTrimmed || undefined);

        let result: any[] = [];
        if (!isSandbox) {
          // Strictly retrieve public members (READ/WRITE) who are NOT already in a non-public group connection with this member
          result = await taskApi.getMembers({
            query: effectiveQuery,
            proximity: userLocation?.label || undefined,
            proximity_lat: userLocation?.latitude,
            proximity_lng: userLocation?.longitude,
            public_only: true,
            exclude_connected_mbr_id: currentMbrId || undefined,
            limit: SEARCH_PAGE_SIZE,
            skip: 0,
            signal: controller.signal
          });
        } else {
          result = (Object.values(itemsRef.current) as any[]).map((i: any) => i.member);
        }

        if (isMounted) {
          let uniqueList = Array.from(new Map((result || []).map((m: any) => [m.mbrId || m.id, m])).values());

          // Exclude logged-in member and any member already connected in a non-public group
          const cMap = connectionsMapRef.current;
          uniqueList = uniqueList.filter((m: any) => {
            const targetId = m.mbrId || m.id;
            if (currentMbrId && targetId === currentMbrId) return false;
            if (cMap.get(targetId)?.isConnected === true) return false;
            return true;
          });

          setSearchMembers(uniqueList);
          setSearchHasMore(!isSandbox && (result || []).length === SEARCH_PAGE_SIZE);
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        console.error("Failed to search members:", err);
        if (isMounted) {
          setSearchMembers([]);
          setSearchHasMore(false);
        }
      } finally {
        if (isMounted) {
          setSearchLoading(false);
        }
      }
    };

    const delayMs = isQueryChange ? 350 : 0;
    const timer = delayMs > 0 ? setTimeout(runSearch, delayMs) : null;
    if (delayMs === 0) {
      runSearch();
    }

    return () => {
      isMounted = false;
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [activeSection, mbrSearchQuery, userLocation?.label, userLocation?.latitude, userLocation?.longitude, currentMbrId, isSandbox]);

  const handleLoadMoreSearchMembers = useCallback(async () => {
    if (searchLoading || searchLoadingMore || !searchHasMore) return;
    setSearchLoadingMore(true);
    try {
      const queryTrimmed = mbrSearchQuery.trim();
      const effectiveQuery = queryTrimmed.length === 1 ? undefined : (queryTrimmed || undefined);
      const currentSkip = searchMembers.length;
      const nextBatch = await taskApi.getMembers({
        query: effectiveQuery,
        proximity: userLocation?.label || undefined,
        proximity_lat: userLocation?.latitude,
        proximity_lng: userLocation?.longitude,
        public_only: true,
        exclude_connected_mbr_id: currentMbrId || undefined,
        limit: SEARCH_PAGE_SIZE,
        skip: currentSkip
      });

      if (nextBatch && nextBatch.length > 0) {
        setSearchMembers((prev) => {
          const cMap = connectionsMapRef.current;
          let combined = [...prev, ...nextBatch].filter((m: any) => {
            const targetId = m.mbrId || m.id;
            if (currentMbrId && targetId === currentMbrId) return false;
            if (cMap.get(targetId)?.isConnected === true) return false;
            return true;
          });
          return Array.from(new Map(combined.map((m: any) => [m.mbrId || m.id, m])).values());
        });
        setSearchHasMore(nextBatch.length === SEARCH_PAGE_SIZE);
      } else {
        setSearchHasMore(false);
      }
    } catch (err) {
      console.error("Failed to load more search members:", err);
      setSearchHasMore(false);
    } finally {
      setSearchLoadingMore(false);
    }
  }, [searchLoading, searchLoadingMore, searchHasMore, mbrSearchQuery, userLocation, searchMembers.length, currentMbrId]);

  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  // Infinite scroll via IntersectionObserver: automatically loads the next 5 results when scrolling near the bottom
  useEffect(() => {
    if (activeSection !== 'my-connections') return;
    if (searchLoading || searchLoadingMore || !searchHasMore) return;

    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMoreSearchMembers();
        }
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [activeSection, handleLoadMoreSearchMembers, searchLoading, searchLoadingMore, searchHasMore, searchMembers.length]);

  const handleClickReadStory = useCallback((memberId: string) => {
    if (onClickReadStory) {
      onClickReadStory(memberId);
    } else {
      window.dispatchEvent(new CustomEvent('open-member-story', { detail: { memberId } }));
    }
  }, [onClickReadStory]);

  const handleBack = () => {
    onClickBack();
  };

  const handlePrintPdf = async () => {
    const { generateConnectionPdf } = await import('../utils/generateConnectionPdf');
    generateConnectionPdf({
      mbrId: currentMbrId,
      mbrEmail,
      groupFilter,
      groups,
      memberList: filteredMemberList
    });
  };

  return (
    <div className="w-full relative space-y-4 lg:space-y-0">
      {/* Mobile Menu Bar: Connections Navigation (snapped to bottom edge of header, mobile only) */}
      {!isDesktop && (
        <ConnectionMobileMenuBar
          activeSection={activeSection}
          onSelectSection={handleSelectSection}
          connectionsCount={totalConnectionsCount}
          invitationsCount={pendingInvitationsCount}
          requestsCount={pendingRequestsCount}
          onOpenInviteEmail={() => setInviteEmailModalOpen(true)}
        />
      )}

      <AdminComponentTag name="MbrConnectionFeature.tsx" />

      {/* 3-Column Responsive Layout: Left Column Menu + Center Content Area + Right Column Sponsors */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-7xl w-full mx-auto items-start">
        
        {/* Left Column Section: Brand Header & "Manage my Connections" Menu (Desktop only, sticky) */}
        {isDesktop && (
          <aside className="lg:col-span-3 lg:sticky lg:top-20 lg:self-start space-y-6">
            <ConnectionPageHeaderPanel />
            <div data-coach-mark="connections-menu">
              <ManageConnectionsMenu
                activeSection={activeSection}
                onSelectSection={handleSelectSection}
                connectionsCount={totalConnectionsCount}
                invitationsCount={pendingInvitationsCount}
                requestsCount={pendingRequestsCount}
              />
            </div>

            {/* Invite Others via Email Card */}
            <InviteOthersViaEmailCard onOpenModal={() => setInviteEmailModalOpen(true)} />
          </aside>
        )}

        {/* Center Main Content Area: Overview, Make Connections, Groups, Invitations, or Requests */}
        <main className="lg:col-span-6 min-w-0">
          {!initialSectionResolved && activeSection === '' && (
            <div className="space-y-4 animate-pulse">
              <div className="bg-white dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl p-6 space-y-3 shadow-xs">
                <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded-lg w-1/3" />
                <div className="h-4 bg-slate-100 dark:bg-slate-800/80 rounded-lg w-2/3" />
              </div>
              <div className="bg-white dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl p-5 space-y-4 shadow-xs">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-3.5 py-2">
                    <div className="w-11 h-11 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                      <div className="h-3 bg-slate-100 dark:bg-slate-800/80 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {initialSectionResolved && activeSection === '' && (
            <div className="space-y-6">
              <ConnectionsHeaderPanel
                success={success}
                error={error}
              />
              <ConnectionsWelcomePanel
                onOpenMakeConnections={() => handleSelectSection('my-connections')}
                onOpenGroups={() => handleSelectSection('groups')}
                onOpenInviteEmail={() => setInviteEmailModalOpen(true)}
              />
              {!isDesktop && (
                <InviteOthersViaEmailCard onOpenModal={() => setInviteEmailModalOpen(true)} />
              )}
            </div>
          )}

          {activeSection === 'my-connections' && (
            <div className="space-y-6">
              {/* Header Section for My Connections */}
              <ConnectionsHeader
                success={success}
                error={error}
              />

              <div className="flex items-center -mt-3">
                <button
                  type="button"
                  onClick={() => handleSelectSection('groups')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#EFECE4] to-[#E9EFF8] hover:from-blue-100/90 hover:to-indigo-100/90 dark:from-slate-800 dark:to-slate-800/90 dark:hover:from-blue-950/60 dark:hover:to-indigo-950/60 text-slate-800 dark:text-slate-100 hover:text-blue-800 dark:hover:text-blue-200 border border-[#D8D0C2] dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 text-xs font-serif font-semibold shadow-2xs transition-all cursor-pointer active:scale-95"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Back to Connections Home</span>
                </button>
              </div>

              <div data-coach-mark="connections-search">
                <SbMbrSearchCard
                  searchQuery={mbrSearchQuery}
                  setSearchQuery={setMbrSearchQuery}
                  userLocation={userLocation}
                  onRefreshLocation={handleRefreshLocation}
                />
              </div>
              <div data-coach-mark="connections-results">
                <Suspense fallback={null}>
                  <SbMbrSearchResults
                    searchQuery={mbrSearchQuery}
                    connectionsOnly={false}
                    members={searchMembers}
                    loading={searchLoading}
                    loadingMore={searchLoadingMore}
                    hasMore={searchHasMore}
                    connectionsMap={connectionsMap}
                    pendingRequestsSet={pendingRequestsSet}
                    viewerMbrId={currentMbrId}
                    onLoadMore={handleLoadMoreSearchMembers}
                    onClickReadStory={handleClickReadStory}
                    userLocation={userLocation}
                    loadMoreSentinelRef={loadMoreSentinelRef}
                  />
                </Suspense>
              </div>
            </div>
          )}

          {(activeSection === 'groups' || activeSection === 'connections') && (
            <div>
              {/* Header Section for Groups */}
              <GroupHeader
                success={success}
                error={error}
              />

              {/* Search & Filter Toolbar */}
              <ConnectionSearchToolbar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                groupFilter={groupFilter}
                onGroupFilterChange={setGroupFilter}
                groups={assignableGroups}
                totalMembers={totalConnectionsCount}
                assignedCount={assignedCount}
                onPrintPdf={handlePrintPdf}
              />

              {/* Member Cards Directory */}
              <GroupConnectionsList
                loading={loading}
                memberList={filteredMemberList}
                groups={assignableGroups}
                onGroupSelect={handleGroupSelect}
                onClickReadStory={handleClickReadStory}
              />
            </div>
          )}

          {activeSection === 'invitations' && (
            <div>
              {/* Header Section for Invitations */}
              <InvitationsHeader
                success={success}
                error={error}
              />

              <div className="flex items-center mb-4 -mt-2">
                <button
                  type="button"
                  onClick={() => handleSelectSection('groups')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#EFECE4] to-[#E9EFF8] hover:from-blue-100/90 hover:to-indigo-100/90 dark:from-slate-800 dark:to-slate-800/90 dark:hover:from-blue-950/60 dark:hover:to-indigo-950/60 text-slate-800 dark:text-slate-100 hover:text-blue-800 dark:hover:text-blue-200 border border-[#D8D0C2] dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 text-xs font-serif font-semibold shadow-2xs transition-all cursor-pointer active:scale-95"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Back to Connections Home</span>
                </button>
              </div>

              {/* Invitations List Component */}
              <Suspense fallback={null}>
                <InvitationsList
                  loading={loading}
                  invitationList={pendingInvitationsList}
                  groups={groups}
                  onIgnore={handleIgnoreInvitation}
                  onOpenAcceptModal={(item) => setAcceptModalInvitation(item)}
                />
              </Suspense>
            </div>
          )}

          {activeSection === 'requests' && (
            <div>
              {/* Header Section for Requests */}
              <RequestsHeader
                success={success}
                error={error}
              />

              <div className="flex items-center mb-4 -mt-2">
                <button
                  type="button"
                  onClick={() => handleSelectSection('groups')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#EFECE4] to-[#E9EFF8] hover:from-blue-100/90 hover:to-indigo-100/90 dark:from-slate-800 dark:to-slate-800/90 dark:hover:from-blue-950/60 dark:hover:to-indigo-950/60 text-slate-800 dark:text-slate-100 hover:text-blue-800 dark:hover:text-blue-200 border border-[#D8D0C2] dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600 text-xs font-serif font-semibold shadow-2xs transition-all cursor-pointer active:scale-95"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Back to Connections Home</span>
                </button>
              </div>

              {/* Requests List Component */}
              <Suspense fallback={null}>
                <RequestsList
                  loading={loading}
                  requestList={pendingRequestsList}
                  groups={groups}
                  onWithdraw={handleWithdrawRequest}
                />
              </Suspense>
            </div>
          )}
        </main>

        {/* Right Column Section: Recommended publishing sponsors and legal footer links (Desktop only) */}
        {isDesktop && (
          <div className="lg:col-span-3">
            <RightColumn />
          </div>
        )}

      </div>

      {/* Lazy-loaded Modals */}
      <Suspense fallback={null}>
        {/* Accept Connection Group Selection Modal Dialog */}
        {acceptModalInvitation !== null && (
          <AcceptInvitationModal
            isOpen={true}
            onClose={() => setAcceptModalInvitation(null)}
            invitation={acceptModalInvitation}
            groups={groups}
            onConfirmAccept={(contactId, selectedGrpId) =>
              handleConfirmAcceptInvitation(contactId, selectedGrpId)
            }
          />
        )}

        {/* Invite Others via Email Modal Dialog */}
        {inviteEmailModalOpen && (
          <InviteOthersEmailModal
            isOpen={true}
            onClose={() => setInviteEmailModalOpen(false)}
            isSandbox={isSandbox}
            groups={groups}
            senderName={(() => {
              try {
                const raw = sessionStorage.getItem('sb_current_mbr');
                if (raw) {
                  const m = JSON.parse(raw);
                  const full = [m?.mbrFirstName, m?.mbrLastName].filter(Boolean).join(' ').trim();
                  if (full) return full;
                }
              } catch {}
              return 'A BackStory Member';
            })()}
          />
        )}
      </Suspense>
    </div>
  );
}
