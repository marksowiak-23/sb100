/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import LeftColumn from './LeftColumn';
import CenterColumn from './CenterColumn';
import RightColumn from './RightColumn';
import StoryMobileMenuBar from './StoryMobileMenuBar';
import { MEMBER_STORIES, MemberStory } from '@/src/features/publicPage/constants/memberData';
import { taskApi, resolveMediaUrl, matchTopicByName, DEFAULT_TOPIC_LOOKUP } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import PageSeo from '@/src/components/PageSeo';

interface SbMbrStoryPageFeatureProps {
  memberId: string;
  onClickBack: () => void;
  onClickReadStory?: (storyId: string, authorMbrId: string) => void;
  previousTab?: string | null;
  backLabel?: string;
  initialSection?: string;
}

const STORY_CONTENTS: Record<string, Record<string, string[]>> = {
  m1: {
    introduction: [
      "Eleanor Hartwell was born in the coastal town of Coos Bay, Oregon, in the autumn of 1961 — the second of four children raised in a weathered house that sat close enough to the water that the family could hear the tide turn in the night. Her father worked the docks; her mother kept a kitchen garden and read poetry aloud on Sunday mornings. It was a life measured not in milestones but in seasons, in the smell of rain on cedar, in the rhythm of boats leaving and returning.",
      "She spent her childhood in the company of her grandfather, Harold, a taciturn man who had served in the Pacific and come home carrying something he never named. He taught Eleanor to fish, to mend nets, and to sit quietly with discomfort — lessons she would draw on for the rest of her life. When Harold died the summer Eleanor turned twelve, she began writing. Not because anyone encouraged her, but because silence had to go somewhere.",
      "The chapters that follow are Eleanor's attempt to trace the invisible threads connecting her childhood on the Oregon coast to the woman she became: a schoolteacher, a gardener, a late-in-life painter, and a grandmother of three. She writes not to settle old accounts but to understand them — to find, in the accumulating details of an ordinary life, something worth passing on.",
      "This is her story, told in her own words, one chapter at a time."
    ],
    demographics: [
      "Eleanor Ruth Hartwell was born on October 14, 1961, in Coos Bay, Coos County, Oregon. She is the second of four children born to Raymond Dale Hartwell and Margaret Ann Hartwell, née Sorenson. Her father's family had roots in coastal Oregon stretching back three generations; her mother's family emigrated from Norway to Minnesota in the early 1900s before eventually settling on the West Coast.",
      "Eleanor attended Marshfield High School in Coos Bay, graduating in 1979. She went on to earn a Bachelor of Arts in English Literature from the University of Oregon in Eugene in 1983, and later completed a teaching credential through Oregon State University in 1985. She taught fourth and fifth grade at Lincoln Elementary School in Portland for over two decades before retiring in 2008.",
      "She married Thomas Allen Hartwell in June of 1987 in a small ceremony on the Oregon coast. They have two children: a son, Daniel, born 1990, who lives in Seattle with his family; and a daughter, Claire, born 1993, who resides in Portland. Eleanor has three grandchildren. Thomas passed away in 2019 after a brief illness.",
      "Eleanor currently resides in the Sellwood neighborhood of Portland, Oregon, in the home she and Thomas shared for thirty years. She is of Norwegian and English descent, identifies as Protestant, and holds dual membership in the Coos Bay Historical Society and the Oregon Memoir Writers Circle."
    ]
  }
};

export default function SbMbrStoryPageFeature({
  memberId,
  onClickBack,
  onClickReadStory,
  previousTab,
  backLabel,
  initialSection = 'Profile'
}: SbMbrStoryPageFeatureProps) {
  // Match Tailwind 'lg' (1024px) so mobile and desktop Story Index chrome never double-mount or duplicate API calls
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const [activeSection, setActiveSection] = useState(initialSection || 'Profile');

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [memberId, initialSection]);
  // Deterministic story author member ID
  const storyAuthorMbrId = (!memberId || memberId === 'm1' || memberId === 'sandbox-id-eleanor')
    ? 'e20986fa-0fb9-4081-ae5d-35bc8f504df0'
    : memberId;

  const [viewerMbrId, setViewerMbrId] = useState<string | null>(() => {
    const storedMbr = sessionStorage.getItem('sb_current_mbr');
    if (storedMbr) {
      try {
        const parsed = JSON.parse(storedMbr);
        if (parsed.mbrId) return parsed.mbrId;
      } catch {}
    }
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u.mbr_id) return u.mbr_id;
      } catch {}
    }
    return null;
  });

  const readCachedConnBadge = (vId?: string | null, aId?: string | null): { isConnected: boolean; connectionGrpName: string } | null => {
    if (!vId || !aId) return null;
    try {
      const raw = sessionStorage.getItem(`sb_conn_badge_${vId}_${aId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.isConnected === 'boolean') {
        return {
          isConnected: parsed.isConnected,
          connectionGrpName: typeof parsed.connectionGrpName === 'string' ? parsed.connectionGrpName : ''
        };
      }
    } catch {}
    return null;
  };

  const [liveMember, setLiveMember] = useState<MemberStory | null>(null);
  const [lockedPanelIds, setLockedPanelIds] = useState<string[]>([]);
  const [connectionGrpName, setConnectionGrpName] = useState<string>(() => {
    const cached = readCachedConnBadge(viewerMbrId, storyAuthorMbrId);
    return cached?.connectionGrpName || '';
  });
  const [isConnected, setIsConnected] = useState<boolean>(() => {
    const cached = readCachedConnBadge(viewerMbrId, storyAuthorMbrId);
    return cached?.isConnected || false;
  });
  const [assignedGrpIdState, setAssignedGrpIdState] = useState<string | null | undefined>(undefined);

  // Single unified effect for fetching author profile and evaluating panel privileges
  useEffect(() => {
    let isCancelled = false;

    const resolveMemberAndPrivileges = async () => {
      try {
        // 1. Resolve logged-in viewer member ID
        let resolvedViewerId: string | null = null;
        const storedMbr = sessionStorage.getItem('sb_current_mbr');
        if (storedMbr) {
          try {
            const parsed = JSON.parse(storedMbr);
            if (parsed.mbrId) resolvedViewerId = parsed.mbrId;
          } catch {}
        }
        if (!resolvedViewerId) {
          const userStr = sessionStorage.getItem('user');
          if (userStr) {
            try {
              const u = JSON.parse(userStr);
              const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
              if (mbrProfile && mbrProfile.mbrId) resolvedViewerId = mbrProfile.mbrId;
            } catch {}
          }
        }

        if (isCancelled) return;
        setViewerMbrId(resolvedViewerId);

        // 2. Fetch live author member profile
        const staticM = MEMBER_STORIES.find((m) => m.id === memberId || m.id === storyAuthorMbrId);
        if (staticM) {
          if (!isCancelled) setLiveMember(staticM);
        } else {
          if (!isCancelled) {
            setLiveMember((prev) =>
              prev && (prev.mbrId === storyAuthorMbrId || prev.id === storyAuthorMbrId) ? prev : null
            );
          }
          try {
            const mbr = await taskApi.getMemberById(storyAuthorMbrId);
            if (mbr && !isCancelled) {
              setLiveMember({
                ...mbr,
                id: mbr.mbrId,
                mbrId: mbr.mbrId,
                name: `${mbr.mbrFirstName || ''} ${mbr.mbrLastName || ''}`.trim() || 'Member',
                location: mbr.mbrLivesCityState || mbr.mbrFromCityState || 'BackStory Member',
                tags: ['Memoirs', 'Family', 'Heritage'],
                joinedDate: mbr.mbrCreatedAt ? new Date(mbr.mbrCreatedAt).getFullYear().toString() : '2025',
                avatarUrl: resolveMediaUrl(mbr.mbrProfilePic),
                avatarInitials: `${mbr.mbrFirstName?.[0] || ''}${mbr.mbrLastName?.[0] || ''}`.toUpperCase() || 'SB',
                chaptersCount: mbr.mbrStat?.statStoriesPublishedCnt ?? 0,
                excerpt: mbr.mbrIntroduction || 'Preserving a lifetime of heritage, stories, and connections.'
              });
            }
          } catch (err) {
            console.warn("Failed to load live member profile:", err);
          }
        }

        // 3. If viewer is the author themselves, all panels are unlocked
        if (resolvedViewerId && storyAuthorMbrId && resolvedViewerId === storyAuthorMbrId) {
          if (!isCancelled) {
            setLockedPanelIds([]);
            setIsConnected(false);
            setConnectionGrpName('');
            setAssignedGrpIdState(null);
          }
          return;
        }

        // 4. Fetch topics list
        let topicsList: { topicId: string; topicName: string }[] = [];
        try {
          const fetchedTopics = await taskApi.getTopics();
          if (fetchedTopics && fetchedTopics.length > 0) {
            topicsList = fetchedTopics.map(t => ({ topicId: t.topicId, topicName: t.topicName }));
          }
        } catch (e) {
          console.warn("Could not fetch topics:", e);
        }

        if (topicsList.length === 0) {
          topicsList = [
            { topicId: 't1', topicName: 'Family' },
            { topicId: 't2', topicName: 'Residencies' },
            { topicId: 't3', topicName: 'Achievements' },
            { topicId: 't4', topicName: 'Education' },
            { topicId: 't5', topicName: 'Employment' },
            { topicId: 't6', topicName: 'Hobbies' }
          ];
        }

        // 5. Find viewer's connection to story author:
        let isUserConnected = false;
        let userConnectionGrpName = '';
        let assignedGrpId: string | null = null;

        if (resolvedViewerId && storyAuthorMbrId) {
          try {
            // Batch both connection lookups in parallel
            const [authorConns, viewerConns] = await Promise.all([
              taskApi.getMemberConnections({
                mbrId: storyAuthorMbrId,
                connectedMbrId: resolvedViewerId
              }).catch(() => []),
              taskApi.getMemberConnections({
                mbrId: resolvedViewerId,
                connectedMbrId: storyAuthorMbrId
              }).catch(() => [])
            ]);

            if (authorConns.length > 0 || viewerConns.length > 0) {
              isUserConnected = true;
            }

            // Batch connection group lookups in parallel (at most one call per direction)
            const [authorConnGrps, viewerConnGrps] = await Promise.all([
              authorConns.length > 0
                ? taskApi.getMemberConnectionGrps({ connectionId: authorConns[0].mbrConnectionId }).catch(() => [])
                : Promise.resolve([]),
              viewerConns.length > 0
                ? taskApi.getMemberConnectionGrps({ connectionId: viewerConns[0].mbrConnectionId }).catch(() => [])
                : Promise.resolve([])
            ]);

            // Group assigned by author for viewer (governs topic & profile panel permission checks)
            if (authorConnGrps && authorConnGrps.length > 0) {
              assignedGrpId = authorConnGrps[0].grpId;
            } else if (viewerConnGrps && viewerConnGrps.length > 0) {
              assignedGrpId = viewerConnGrps[0].grpId;
            }

            // Group assigned by logged-in viewer for this member (displayed on the profile badge)
            let badgeGrpId = '';
            if (viewerConnGrps && viewerConnGrps.length > 0) {
              badgeGrpId = viewerConnGrps[0].grpId;
            } else if (authorConnGrps && authorConnGrps.length > 0) {
              badgeGrpId = authorConnGrps[0].grpId;
            }

            if (badgeGrpId) {
              const [globals, customs] = await Promise.all([
                taskApi.getGroupsGlobal().catch(() => []),
                taskApi.getGroupsCustom(resolvedViewerId).catch(() => [])
              ]);
              const matched = [...globals, ...customs].find(g => g.grpId === badgeGrpId);
              if (matched?.grpName) {
                userConnectionGrpName = matched.grpName;
              }
            }
          } catch (e) {
            console.warn("Could not fetch member connection for permissions:", e);
          }
        }
        if (!isCancelled) {
          setIsConnected(isUserConnected);
          setConnectionGrpName(userConnectionGrpName);
          setAssignedGrpIdState(assignedGrpId);
          if (resolvedViewerId && storyAuthorMbrId) {
            try {
              sessionStorage.setItem(
                `sb_conn_badge_${resolvedViewerId}_${storyAuthorMbrId}`,
                JSON.stringify({ isConnected: isUserConnected, connectionGrpName: userConnectionGrpName })
              );
            } catch {}
          }
        }

        // 6. Fetch topic panel privacy permissions (both mbrTopicGroupPrivs AND specific connection privs)
        const lockedIds: string[] = [];
        try {
          const [
            authorTopicPrivs,
            authorTopicConnPrivs,
            authorRelConnPrivs,
            authorFamConnPrivs,
            authorTripsConnPrivs,
            authorResConnPrivs,
            authorEduConnPrivs,
            authorEmpConnPrivs,
            authorHealthConnPrivs,
            authorActConnPrivs,
            authorSpecConnPrivs,
            authorAchConnPrivs,
            globalGroups
          ] = await Promise.all([
            taskApi.getMemberTopicGroupPrivs({ mbrId: storyAuthorMbrId }).catch(() => []),
            resolvedViewerId
              ? taskApi.getMemberTopicConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicRelationshipsConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicFamilyConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicTripsConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicResidenceConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicEducationConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicEmploymentConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicHealthConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicActivityConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicSpecialEventsConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            resolvedViewerId
              ? taskApi.getMemberTopicAchievementsConnectionPrivs({ mbrId: storyAuthorMbrId, mbrConnectionMbrId: resolvedViewerId }).catch(() => [])
              : Promise.resolve([]),
            taskApi.getGroupsGlobal().catch(() => [])
          ]);

          const pubGroup = (globalGroups || []).find(g => g.grpName?.toLowerCase() === 'public');
          const publicGrpId = pubGroup?.grpId || '13efcbad-d840-44ad-9b50-d6d2218e5cac';

          const isPrivAllow = (val?: string) => {
            if (!val) return false;
            const upper = val.toUpperCase().trim();
            return upper === 'READ' || upper === 'WRITE' || upper === 'VIEW' || upper.includes('VIEW') || upper.includes('COMMENT') || upper === 'ALLOW';
          };

          const isPrivDeny = (val?: string) => {
            if (!val) return false;
            const upper = val.toUpperCase().trim();
            return upper === 'NONE' || upper === 'HIDE' || upper === 'DENY' || upper === 'RESTRICTED';
          };

          const STANDARD_TOPIC_ALIASES: Record<string, string[]> = {
            family: ['family', 'famly'],
            relationships: ['relationships', 'relationship'],
            residencies: ['residencies', 'residence', 'places'],
            trips: ['trips', 'vacations', 'trips and vacations', 'trips & vacations', 'travel'],
            education: ['education', 'training', 'education and training', 'education & training', 'school'],
            employment: ['employment', 'career', 'employment and career', 'employment & career', 'work'],
            activities: ['activities', 'hobbies', 'activity', 'activities and hobbies', 'activities & hobbies'],
            health: ['health', 'wellness', 'health and wellness', 'health & wellness'],
            achievements: ['achievements', 'achievement'],
            childhood: ['childhood', 'childhoood', 'youth', 'early years'],
            'life reflections': ['life reflections', 'life reflection', 'reflections', 'reflection'],
            'special events': ['special events', 'special event', 'specialevents', 'special-events', 'celebrations'],
            'movies and tv': ['movies and tv', 'movies & tv', 'movies', 'tv', 'television', 'movies and television'],
            music: ['music', 'songs'],
            sports: ['sports', 'sport', 'athletics'],
            technology: ['technology', 'tech', 'computers', 'inventions'],
            'pop culture': ['pop culture', 'popculture', 'pop-culture'],
            'fads and trends': ['fads and trends', 'fads & trends', 'fads', 'trends'],
            'news of the times': ['news of the times', 'news of times', 'news'],
            other: ['other', 'custom']
          };

          // Combine db topics and standard topic keys
          const allTopicsToCheck: { topicId?: string; topicName?: string; topicFullName?: string; aliases?: string[] }[] = [];
          
          for (const [key, aliases] of Object.entries(STANDARD_TOPIC_ALIASES)) {
            const matched = matchTopicByName(key, topicsList as any);
            const targetTopicId = matched?.topicId || DEFAULT_TOPIC_LOOKUP[key]?.topicId;
            allTopicsToCheck.push({
              topicId: targetTopicId,
              topicName: matched?.topicName || key,
              topicFullName: matched?.topicFullName || DEFAULT_TOPIC_LOOKUP[key]?.topicFullName || key,
              aliases: [key, ...aliases]
            });
          }

          for (const top of topicsList) {
            if (!allTopicsToCheck.some(t => t.topicId && top.topicId && t.topicId.toLowerCase() === top.topicId.toLowerCase())) {
              allTopicsToCheck.push({
                topicId: top.topicId,
                topicName: top.topicName,
                topicFullName: top.topicName,
                aliases: [top.topicName.toLowerCase()]
              });
            }
          }

          for (const t of allTopicsToCheck) {
            const targetTopicId = t.topicId;
            const normTopicKey = (t.topicName || '').trim().toLowerCase();

            // Profile is the member's basic biographical demographic card
            if (normTopicKey === 'profile') {
              continue;
            }

            const privsForTopic = targetTopicId ? (authorTopicPrivs || []).filter(p => p.topicId === targetTopicId) : [];
            const connPrivsForTopic = targetTopicId ? (authorTopicConnPrivs || []).filter(p => p.topicId === targetTopicId) : [];

            let grpAllowed = false;
            let grpDenied = false;

            // 1. Group priv for viewer's assigned connection group
            if (assignedGrpId) {
              const assignedPriv = privsForTopic.find(p => p.grpId === assignedGrpId);
              if (assignedPriv) {
                if (isPrivAllow(assignedPriv.privValueCd)) {
                  grpAllowed = true;
                } else if (isPrivDeny(assignedPriv.privValueCd)) {
                  grpDenied = true;
                }
              }
            }

            // 2. Group priv for Public group
            if (!grpAllowed && !grpDenied && publicGrpId) {
              const pubPriv = privsForTopic.find(p => p.grpId === publicGrpId);
              if (pubPriv) {
                if (isPrivAllow(pubPriv.privValueCd)) {
                  grpAllowed = true;
                } else if (isPrivDeny(pubPriv.privValueCd)) {
                  grpDenied = true;
                }
              }
            }

            // 3. Individual member connection privilege
            let memberAllowed = false;
            let memberDenied = false;

            if (resolvedViewerId) {
              const directConnPriv = connPrivsForTopic.find(p => p.mbrConnectionMbrId === resolvedViewerId);
              if (directConnPriv) {
                if (isPrivAllow(directConnPriv.privValueCd)) {
                  memberAllowed = true;
                } else if (isPrivDeny(directConnPriv.privValueCd)) {
                  memberDenied = true;
                }
              }

              // Relationships topic connection privs
              if (normTopicKey === 'relationships' || normTopicKey === 'relationship') {
                for (const rp of (authorRelConnPrivs || [])) {
                  if (rp.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(rp.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(rp.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }

              // Family topic connection privs
              if (normTopicKey === 'family' || normTopicKey === 'famly') {
                for (const fp of (authorFamConnPrivs || [])) {
                  if (fp.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(fp.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(fp.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }

              // Trips topic connection privs
              if (normTopicKey.includes('trip') || normTopicKey.includes('vacation')) {
                for (const tp of (authorTripsConnPrivs || [])) {
                  if (tp.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(tp.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(tp.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }

              // Residencies topic connection privs
              if (normTopicKey.includes('residen') || normTopicKey.includes('place')) {
                for (const rsp of (authorResConnPrivs || [])) {
                  if (rsp.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(rsp.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(rsp.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }

              // Education topic connection privs
              if (normTopicKey.includes('educat') || normTopicKey.includes('training') || normTopicKey.includes('school')) {
                for (const ep of (authorEduConnPrivs || [])) {
                  if (ep.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(ep.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(ep.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }

              // Employment topic connection privs
              if (normTopicKey.includes('employ') || normTopicKey.includes('career') || normTopicKey.includes('work')) {
                for (const emp of (authorEmpConnPrivs || [])) {
                  if (emp.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(emp.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(emp.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }

              // Health topic connection privs
              if (normTopicKey.includes('health') || normTopicKey.includes('wellness')) {
                for (const hp of (authorHealthConnPrivs || [])) {
                  if (hp.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(hp.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(hp.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }

              // Activities topic connection privs
              if (normTopicKey.includes('activit') || normTopicKey.includes('hobb')) {
                for (const ap of (authorActConnPrivs || [])) {
                  if (ap.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(ap.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(ap.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }

              // Special Events topic connection privs
              if (normTopicKey.includes('special') || normTopicKey.includes('event') || normTopicKey.includes('celebrat')) {
                for (const sep of (authorSpecConnPrivs || [])) {
                  if (sep.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(sep.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(sep.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }

              // Achievements topic connection privs
              if (normTopicKey.includes('achieve')) {
                for (const ach of (authorAchConnPrivs || [])) {
                  if (ach.mbrConnectionMbrId === resolvedViewerId) {
                    if (isPrivAllow(ach.privValueCd)) {
                      memberAllowed = true;
                    } else if (isPrivDeny(ach.privValueCd)) {
                      memberDenied = true;
                    }
                  }
                }
              }
            }

            // STRICT PRIVILEGE ALIGNMENT RULE:
            // - If you don't find privs for the member, assume NO access.
            // - If group or member privs don't align (e.g. one allows, but the other denies), access is DENIED.
            // - Must have at least one allow (group or member), and ZERO denials.
            let allowed = false;
            if (!grpDenied && !memberDenied) {
              if (grpAllowed || memberAllowed) {
                allowed = true;
              }
            }

            if (!allowed) {
              if (targetTopicId && !lockedIds.includes(targetTopicId)) lockedIds.push(targetTopicId);
              if (t.topicName && !lockedIds.includes(t.topicName)) lockedIds.push(t.topicName);
              if (t.topicFullName && !lockedIds.includes(t.topicFullName)) lockedIds.push(t.topicFullName);
              if (t.aliases) {
                for (const alias of t.aliases) {
                  if (!lockedIds.includes(alias)) lockedIds.push(alias);
                }
              }
            }
          }
        } catch (privErr) {
          console.warn("Could not evaluate panel privacy privileges:", privErr);
        }

        if (isCancelled) return;
        setIsConnected(isUserConnected);
        setConnectionGrpName(userConnectionGrpName);
        setLockedPanelIds(lockedIds);
      } catch (err) {
        console.warn("Error resolving member details:", err);
      }
    };

    resolveMemberAndPrivileges();

    const handleUserSwitched = () => {
      resolveMemberAndPrivileges();
    };
    window.addEventListener('user-switched', handleUserSwitched);

    return () => {
      isCancelled = true;
      window.removeEventListener('user-switched', handleUserSwitched);
    };
  }, [memberId, storyAuthorMbrId]);

  // Look up current member (only match target memberId / storyAuthorMbrId; never flash MEMBER_STORIES[0] while loading)
  const matchingLiveMember =
    liveMember && (liveMember.mbrId === storyAuthorMbrId || liveMember.id === storyAuthorMbrId || liveMember.id === memberId)
      ? liveMember
      : null;
  const member =
    matchingLiveMember ||
    (memberId ? MEMBER_STORIES.find((m) => m.id === memberId || m.id === storyAuthorMbrId) || null : MEMBER_STORIES[0]);

  // Retrieve active section contents
  const getActiveContent = (): string[] => {
    const secKey = (activeSection || '').toLowerCase();
    if (member?.id === 'm1' && STORY_CONTENTS?.m1 && STORY_CONTENTS.m1[secKey]) {
      return STORY_CONTENTS.m1[secKey];
    }
    
    // Dynamic fallback copy for other members
    const memberName = member?.name || 'Member';
    const memberLocation = member?.location || 'BackStory';
    const memberJoined = member?.joinedDate || '2025';
    const memberChapters = member?.chaptersCount ?? 0;
    const memberTags = Array.isArray(member?.tags) ? member.tags.join(', ') : 'Memoirs, Family, Heritage';

    if (secKey === 'introduction') {
      return [
        `${memberName} joined BackStory in ${memberJoined} to document a life lived across different eras. Residing in ${memberLocation}, they have already published ${memberChapters} chapters of their memoirs, capturing personal anecdotes, family histories, and local transitions.`,
        `Their recollections focus heavily on themes of ${memberTags} — drawing connections between past events and the wisdom they hold today.`,
        "This is their story, written in their own words, preserved forever."
      ];
    }
    
    if (secKey === 'demographics') {
      return [
        `${memberName} was born and raised in ${memberLocation}. They have built a lifetime of experiences, establishing deep roots in their community while documenting their ancestry and descent.`,
        `As a member of the BackStory platform, they actively collaborate with family and friends to co-author and refine their life records. This section details their early education, family structure, marriages, and professional achievements.`
      ];
    }

    return ["This chapter is currently in draft status and will be available once the author has finalized the edit and clicked publish."];
  };

  const isFromConnections = previousTab === 'mbrConnectionPage' || previousTab === 'mbrConnections';
  const isFromStoriesFeed = previousTab === 'mbrStoryFeedPage' || previousTab === 'sbStoryFeed';
  const backButtonText = backLabel || (
    isFromConnections
      ? 'Back to Connections'
      : isFromStoriesFeed
      ? 'Back to Stories'
      : 'Back to Members'
  );

  return (
    <div className="w-full relative">
      <PageSeo
        title={`${member?.name || 'Member'}'s Story & Experiences`}
        description={member?.excerpt || `Read the personal journey, experiences, and stories shared by ${member?.name || 'Member'} on BackStory.`}
        keywords={`real life stories, ${member?.name || ''}, ${member?.location || ''}, personal journey, creative writing, true stories, backstory`}
        ogType="article"
        ogTitle={`${member?.name || 'Member'}'s Story & Experiences`}
        ogDescription={member?.excerpt || `Discover the stories and life moments shared by ${member?.name || 'Member'} on BackStory.`}
        ogImage={member?.avatarUrl}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Article",
          "headline": `${member?.name || 'Member'}'s Story & Journey`,
          "description": member?.excerpt || 'A life story and journey on BackStory.',
          "author": {
            "@type": "Person",
            "name": member?.name || 'Member'
          },
          "publisher": {
            "@type": "Organization",
            "name": "BackStory",
            "url": "https://backstory.ai"
          },
          "image": member?.avatarUrl || undefined
        }}
      />
      <div className="w-full relative space-y-4 lg:space-y-0">
        {/* Mobile View Top Back Button */}
        {onClickBack && (
          <div className="flex lg:hidden items-center pt-1 pb-1">
            <button
              type="button"
              onClick={onClickBack}
              className="group inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus:outline-none cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs group-hover:border-blue-300 dark:group-hover:border-blue-600 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/40 transition-all">
                <ArrowLeft className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
              </div>
              <span>{backButtonText}</span>
            </button>
          </div>
        )}

        {/* Mobile Menu Bar: Story Index Dropdown Navigation (mounted ONLY on < lg viewports) */}
        {!isDesktop && (
          <StoryMobileMenuBar
            activeSection={activeSection}
            setActiveSection={setActiveSection}
            memberId={storyAuthorMbrId}
            viewerMbrId={viewerMbrId}
            lockedPanelIds={lockedPanelIds}
            lockedTopicIds={[]}
          />
        )}

        {/* Desktop Top Header Row: Aligns Storybook Brand (Left) & Back Button (Center) above the 3-column panels */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-8 max-w-7xl w-full mx-auto items-end pb-4">
          <div className="lg:col-span-3 space-y-1">
            <h1 className="font-serif text-3xl font-black text-slate-800 dark:text-white tracking-tight leading-none">
              Storybook
            </h1>
            <p className="font-serif text-xs italic text-slate-500 dark:text-slate-400">
              Where every life becomes literature
            </p>
          </div>

          <div className="lg:col-span-6 flex items-center">
            {onClickBack && (
              <button
                type="button"
                onClick={onClickBack}
                className="group inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus:outline-none cursor-pointer"
              >
                <div className="w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs group-hover:border-blue-300 dark:group-hover:border-blue-600 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/40 transition-all">
                  <ArrowLeft className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                </div>
                <span>{backButtonText}</span>
              </button>
            )}
          </div>

          <div className="lg:col-span-3" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 max-w-7xl w-full mx-auto items-start">
          
          {/* Left Column Sidebar (mounted ONLY on Desktop) */}
          {isDesktop && (
            <div className="lg:col-span-3">
              <LeftColumn
                onClickBack={onClickBack}
                activeSection={activeSection}
                setActiveSection={setActiveSection}
                memberName={member?.name || ''}
                memberId={storyAuthorMbrId}
                viewerMbrId={viewerMbrId}
                lockedPanelIds={lockedPanelIds}
                lockedTopicIds={[]}
              />
            </div>
          )}

          {/* Center Column Main Panel */}
          <div className="lg:col-span-6 p-1 lg:p-0 rounded-3xl">
            <CenterColumn
              member={member}
              activeSection={activeSection}
              activeContent={getActiveContent()}
              lockedPanelIds={lockedPanelIds}
              lockedTopicIds={[]}
              onClickBack={onClickBack}
              onClickReadStory={onClickReadStory}
              previousTab={previousTab}
              backLabel={backLabel}
              connectionGrpName={connectionGrpName}
              isConnected={isConnected}
              assignedGrpId={assignedGrpIdState}
              viewerMbrId={viewerMbrId}
              storyAuthorMbrId={storyAuthorMbrId}
            />
          </div>

          {/* Right Column Sidebar (Desktop only) */}
          <div className="hidden lg:block lg:col-span-3">
            <RightColumn
              memberId={storyAuthorMbrId}
              viewerMbrId={viewerMbrId}
              memberName={member?.name || ''}
            />
          </div>

        </div>
      </div>
      <AdminComponentTag name="SbMbrStoryPageFeature" />
    </div>
  );
}
