/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Users, Trash2, Edit3, Save, X, Plus, Loader2, AlertCircle, AlertTriangle, CheckCircle2, ShieldAlert, Images, ChevronLeft, ChevronRight, Upload, ArrowUpDown, ArrowUp, ArrowDown, MoreVertical } from 'lucide-react';
import { taskApi, mediaApi, resolveMediaUrl, MbrMedia, MEDIA_API_BASE_URL, DEFAULT_TOPIC_LOOKUP, isAudioMedia } from '@/src/services/api';
import { useCodes } from '@/src/context/CodeContext';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import MbrPhotoGalleryPanel from '@/src/components/mbrPhotoGalleryPanel';
import MbrTopicPrivacyModal from '@/src/components/mbrTopicPrivacyModal';

export interface MbrStoryFamilyPanelProps {
  isSandbox?: boolean;
  memberId?: string;
  readOnly?: boolean;
  topicId?: string;
  chIntentId?: string;
}

export type SbMbrStryFamilyProps = MbrStoryFamilyPanelProps;

interface FamilyMember {
  mbrFamilyId: string;
  mbrId: string;
  mbrFamilyRelationshipCd: string;
  mbrFamilyFirstNm: string;
  mbrFamilyMiddleNm?: string;
  mbrFamilyLastNm: string;
  mbrFamilyBirthDt?: string;
}

const SANDBOX_FAMILY: FamilyMember[] = [
  {
    mbrFamilyId: 'f1',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrFamilyRelationshipCd: 'Spouse',
    mbrFamilyFirstNm: 'Thomas',
    mbrFamilyMiddleNm: 'Allen',
    mbrFamilyLastNm: 'Hartwell',
    mbrFamilyBirthDt: '1948-03-12'
  },
  {
    mbrFamilyId: 'f2',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrFamilyRelationshipCd: 'Son',
    mbrFamilyFirstNm: 'Daniel',
    mbrFamilyMiddleNm: '',
    mbrFamilyLastNm: 'Hartwell',
    mbrFamilyBirthDt: '1978-06-25'
  },
  {
    mbrFamilyId: 'f3',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrFamilyRelationshipCd: 'Daughter',
    mbrFamilyFirstNm: 'Claire',
    mbrFamilyMiddleNm: '',
    mbrFamilyLastNm: 'Hartwell',
    mbrFamilyBirthDt: '1982-11-04'
  },
  {
    mbrFamilyId: 'f4',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrFamilyRelationshipCd: 'Grandfather',
    mbrFamilyFirstNm: 'Harold',
    mbrFamilyMiddleNm: '',
    mbrFamilyLastNm: 'Sorenson',
    mbrFamilyBirthDt: '1920-01-15'
  },
  {
    mbrFamilyId: 'f5',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrFamilyRelationshipCd: 'Father',
    mbrFamilyFirstNm: 'Raymond',
    mbrFamilyMiddleNm: 'Dale',
    mbrFamilyLastNm: 'Hartwell',
    mbrFamilyBirthDt: '1925-08-19'
  },
  {
    mbrFamilyId: 'f6',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrFamilyRelationshipCd: 'Mother',
    mbrFamilyFirstNm: 'Margaret',
    mbrFamilyMiddleNm: 'Ann',
    mbrFamilyLastNm: 'Hartwell',
    mbrFamilyBirthDt: '1928-04-03'
  },
  {
    mbrFamilyId: 'f7',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrFamilyRelationshipCd: 'Sister',
    mbrFamilyFirstNm: 'Sarah',
    mbrFamilyMiddleNm: '',
    mbrFamilyLastNm: 'Hartwell',
    mbrFamilyBirthDt: '1952-09-14'
  },
  {
    mbrFamilyId: 'f8',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrFamilyRelationshipCd: 'Brother',
    mbrFamilyFirstNm: 'James',
    mbrFamilyMiddleNm: '',
    mbrFamilyLastNm: 'Hartwell',
    mbrFamilyBirthDt: '1955-12-01'
  },
  {
    mbrFamilyId: 'f9',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrFamilyRelationshipCd: 'Aunt',
    mbrFamilyFirstNm: 'Clara',
    mbrFamilyMiddleNm: '',
    mbrFamilyLastNm: 'Sorenson',
    mbrFamilyBirthDt: '1932-07-22'
  }
];

const DEFAULT_RELATIONSHIPS = [
  { cdValue: 'Father', cdDesc: 'Father' },
  { cdValue: 'Mother', cdDesc: 'Mother' },
  { cdValue: 'Spouse', cdDesc: 'Spouse' },
  { cdValue: 'Partner', cdDesc: 'Partner' },
  { cdValue: 'Brother', cdDesc: 'Brother' },
  { cdValue: 'Sister', cdDesc: 'Sister' },
  { cdValue: 'Son', cdDesc: 'Son' },
  { cdValue: 'Daughter', cdDesc: 'Daughter' },
  { cdValue: 'Grandfather', cdDesc: 'Grandfather' },
  { cdValue: 'Grandmother', cdDesc: 'Grandmother' },
  { cdValue: 'Great Grandfather', cdDesc: 'Great Grandfather' },
  { cdValue: 'Great Grandmother', cdDesc: 'Great Grandmother' },
  { cdValue: 'Uncle', cdDesc: 'Uncle' },
  { cdValue: 'Aunt', cdDesc: 'Aunt' },
  { cdValue: 'Nephew', cdDesc: 'Nephew' },
  { cdValue: 'Niece', cdDesc: 'Niece' },
  { cdValue: '1st Cousin', cdDesc: '1st Cousin' },
  { cdValue: 'N Cousin', cdDesc: 'N Cousin' },
  { cdValue: 'Step Son', cdDesc: 'Step Son' },
  { cdValue: 'Step Daughter', cdDesc: 'Step Daughter' }
];

const RELATIONSHIP_ORDER: Record<string, number> = {
  'Father': 1,
  'Mother': 2,
  'Son': 3,
  'Daughter': 4,
  'Brother': 5,
  'Sister': 6,
  'Grandfather': 7,
  'Grandmother': 8,
  'Great Grandfather': 9,
  'Great Grandmother': 10,
  'Uncle': 11,
  'Aunt': 12,
  '1st Cousin': 13,
  'N Cousin': 14,
  'Nephew': 15,
  'Niece': 16,
  'Spouse': 17,
  'Partner': 18,
  'Step Son': 19,
};

const getRelationshipRank = (cd?: string): number => {
  if (!cd) return 99;
  return RELATIONSHIP_ORDER[cd] ?? 50;
};

const sortFamilyList = (list: FamilyMember[]): FamilyMember[] => {
  if (!Array.isArray(list)) return [];
  return [...list].sort((a, b) => {
    const relA = (a?.mbrFamilyRelationshipCd || '').toLowerCase();
    const relB = (b?.mbrFamilyRelationshipCd || '').toLowerCase();
    if (relA === 'spouse' && relB !== 'spouse') return -1;
    if (relB === 'spouse' && relA !== 'spouse') return 1;
    const nameA = `${a?.mbrFamilyFirstNm || ''} ${a?.mbrFamilyLastNm || ''}`.trim().toLowerCase();
    const nameB = `${b?.mbrFamilyFirstNm || ''} ${b?.mbrFamilyLastNm || ''}`.trim().toLowerCase();
    return nameA.localeCompare(nameB);
  });
};

function resolveStoredMemberId(propMemberId?: string): string | null {
  if (propMemberId) return propMemberId;
  try {
    const storedMbr = sessionStorage.getItem('sb_current_mbr');
    if (storedMbr) {
      const parsed = JSON.parse(storedMbr);
      if (parsed?.mbrId) return parsed.mbrId;
    }
  } catch {}
  return null;
}

const getFamilyCacheKey = (id: string, sandbox: boolean) => `sb_cache_family_${sandbox ? 'sbx' : 'live'}_${id}`;

export default function MbrStoryFamilyPanel({
  isSandbox = false,
  memberId,
  readOnly = false,
  topicId = DEFAULT_TOPIC_LOOKUP.family.topicId,
  chIntentId = DEFAULT_TOPIC_LOOKUP.family.chIntentId
}: MbrStoryFamilyPanelProps) {
  const { getCodesByTag } = useCodes();
  const initialMbrId = resolveStoredMemberId(memberId) || '9edb4311-a4bc-428a-8317-833f0f08fea1';

  // --- STATE VARIABLES (hydrated from sessionStorage cache for 0ms instant paint) ---
  const [loading, setLoading] = useState(() => {
    try {
      return !sessionStorage.getItem(getFamilyCacheKey(initialMbrId, isSandbox));
    } catch {
      return true;
    }
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  const [mbrId, setMbrId] = useState<string>(initialMbrId);
  const [familyList, setFamilyList] = useState<FamilyMember[]>(() => {
    try {
      const cached = sessionStorage.getItem(getFamilyCacheKey(initialMbrId, isSandbox));
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed?.list)) return parsed.list;
      }
    } catch {}
    return [];
  });

  // Derive merged relationship codes from cached CodeContext (0 extra network calls)
  const relationshipCodes = useMemo(() => {
    if (isSandbox) return DEFAULT_RELATIONSHIPS;
    const dbCodes = getCodesByTag('mbrFamilyRelationsipCd');
    const codeMap = new Map<string, string>();
    DEFAULT_RELATIONSHIPS.forEach((c) => codeMap.set(c.cdValue, c.cdDesc));
    dbCodes.forEach((c) => {
      if (c.cdValue && (c.cdDesc || c.cdLabel)) {
        codeMap.set(c.cdValue, c.cdDesc || c.cdLabel || c.cdValue);
      }
    });
    return Array.from(codeMap.entries()).map(([cdValue, cdDesc]) => ({ cdValue, cdDesc }));
  }, [isSandbox, getCodesByTag]);

  // --- MODAL STATE ---
  const [showModal, setShowModal] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [formRelationship, setFormRelationship] = useState('Spouse');
  const [formFirstNm, setFormFirstNm] = useState('');
  const [formMiddleNm, setFormMiddleNm] = useState('');
  const [formLastNm, setFormLastNm] = useState('');
  const [formBirthDt, setFormBirthDt] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  // --- DELETE CONFIRMATION STATE ---
  const [deleteTargetMember, setDeleteTargetMember] = useState<FamilyMember | null>(null);
  const [deleting, setDeleting] = useState(false);

  // --- FAMILY PHOTO GALLERY STATE ---
  const [showFamilyGalleryModal, setShowFamilyGalleryModal] = useState(false);
  const [activeGallerySubordinateId, setActiveGallerySubordinateId] = useState<string | null>(null);
  const [activeGalleryTitle, setActiveGalleryTitle] = useState<string>('Family');

  // --- PRIVACY MODAL STATE ---
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  // --- SUBORDINATE STORIES & PHOTOS COUNT MAPS ---
  const [memberPhotosMap, setMemberPhotosMap] = useState<Record<string, number>>({});
  const [memberStoriesMap, setMemberStoriesMap] = useState<Record<string, number>>({});
  const [headerPhotoCount, setHeaderPhotoCount] = useState<number>(0);
  const [headerStoryCount, setHeaderStoryCount] = useState<number>(0);

  // --- MOBILE ACTION DROPDOWN STATE ---
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = useState<{ top: number; right: number; openUp: boolean } | null>(null);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);

  const closeActionMenu = useCallback(() => {
    setActiveActionMenuId(null);
    setActionMenuPos(null);
  }, []);

  useEffect(() => {
    if (!activeActionMenuId && !showHeaderMenu) return;
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.family-action-menu-container')) {
        closeActionMenu();
      }
      if (!target.closest('.family-header-menu-container')) {
        setShowHeaderMenu(false);
      }
    };
    const handleViewportChange = () => {
      if (activeActionMenuId) closeActionMenu();
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [activeActionMenuId, showHeaderMenu, closeActionMenu]);

  const computeCountsFromData = useCallback((mediaList: any[], storyList: any[]) => {
    const photoCounts: Record<string, number> = {};
    const storyCounts: Record<string, number> = {};
    let hdrPhotos = 0;
    let hdrStories = 0;

    if (Array.isArray(mediaList)) {
      mediaList.forEach((m) => {
        if (isAudioMedia(m)) return;
        if ((m.mbrMediaCategoryCd || '').toLowerCase() === 'family') {
          if (m.mbrMediaSubordinateId) {
            photoCounts[m.mbrMediaSubordinateId] = (photoCounts[m.mbrMediaSubordinateId] || 0) + 1;
          } else {
            hdrPhotos++;
          }
        }
      });
    }

    if (Array.isArray(storyList)) {
      storyList.forEach((s) => {
        const isFamilyType = (s.mbrStoryTypeCd === 'sbMbrStryFamly' || s.mbrStoryTypeCd === 'Family' || s.mbrStoryTypeCd === 'sbMbrStryFamilyMember');
        if (isFamilyType) {
          if (s.mbrStorySubordinateId) {
            storyCounts[s.mbrStorySubordinateId] = (storyCounts[s.mbrStorySubordinateId] || 0) + 1;
          } else {
            hdrStories++;
          }
        }
      });
    }

    setMemberPhotosMap(photoCounts);
    setMemberStoriesMap(storyCounts);
    setHeaderPhotoCount(hdrPhotos);
    setHeaderStoryCount(hdrStories);
    return { photoCounts, storyCounts, hdrPhotos, hdrStories };
  }, []);

  const loadSubordinateCounts = useCallback(async (targetMbrId: string, currentFamily: FamilyMember[]) => {
    try {
      if (isSandbox) {
        const photoCounts: Record<string, number> = {};
        const storyCounts: Record<string, number> = {};
        let hdrPhotos = 0;
        let hdrStories = 0;

        const savedMedia = sessionStorage.getItem('sandbox_media');
        if (savedMedia) {
          try {
            const parsedMedia: MbrMedia[] = JSON.parse(savedMedia);
            if (Array.isArray(parsedMedia)) {
              parsedMedia.forEach((m) => {
                if (isAudioMedia(m)) return;
                if ((m.mbrMediaCategoryCd || '').toLowerCase() === 'family') {
                  if (m.mbrMediaSubordinateId) {
                    photoCounts[m.mbrMediaSubordinateId] = (photoCounts[m.mbrMediaSubordinateId] || 0) + 1;
                  } else {
                    hdrPhotos++;
                  }
                }
              });
            }
          } catch {}
        }

        const genStoriesStr = sessionStorage.getItem('sandbox_stories_sbMbrStryFamly_all');
        if (genStoriesStr) {
          try {
            const parsed = JSON.parse(genStoriesStr);
            if (Array.isArray(parsed)) hdrStories = parsed.length;
          } catch {}
        }

        currentFamily.forEach((m) => {
          const key = `sandbox_stories_sbMbrStryFamly_${m.mbrFamilyId}`;
          const item = sessionStorage.getItem(key);
          if (item) {
            try {
              const list = JSON.parse(item);
              if (Array.isArray(list)) storyCounts[m.mbrFamilyId] = list.length;
            } catch {}
          }
        });

        setMemberPhotosMap(photoCounts);
        setMemberStoriesMap(storyCounts);
        setHeaderPhotoCount(hdrPhotos);
        setHeaderStoryCount(hdrStories);
      } else {
        const [mediaList, storyList] = await Promise.all([
          taskApi.getMemberMedia(targetMbrId, { excludeAudio: true }).catch(() => []),
          taskApi.getStories(targetMbrId).catch(() => [])
        ]);
        computeCountsFromData(mediaList, storyList);
      }
    } catch (err) {
      console.warn('Error computing family member content counts:', err);
    }
  }, [isSandbox, computeCountsFromData]);

  // Debounced refresh of subordinate counts ONLY when a story is saved (not on every editor keystroke)
  const syncTimerRef = useRef<number | null>(null);
  useEffect(() => {
    const handleSync = () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        loadSubordinateCounts(mbrId, familyList);
      }, 300);
    };
    window.addEventListener('story-saved', handleSync);
    return () => {
      window.removeEventListener('story-saved', handleSync);
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [mbrId, familyList, loadSubordinateCounts]);

  // --- INITIAL DATA FETCH (Single concurrent Promise.all + stale-while-revalidate cache) ---
  useEffect(() => {
    let isMounted = true;
    const runLoad = async () => {
      setError(null);
      try {
        let currentMbrId = resolveStoredMemberId(memberId);
        if (!currentMbrId) {
          const userStr = sessionStorage.getItem('user');
          if (userStr && !isSandbox) {
            try {
              const u = JSON.parse(userStr);
              const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
              if (mbrProfile && mbrProfile.mbrId) {
                currentMbrId = mbrProfile.mbrId;
              }
            } catch (e) {
              console.warn("Could not retrieve member profile ID from DB, falling back to default Eleanor Hartwell UUID:", e);
            }
          }
        }
        if (!currentMbrId) {
          currentMbrId = '9edb4311-a4bc-428a-8317-833f0f08fea1';
        }
        if (!isMounted) return;
        setMbrId(currentMbrId);

        // Hydrate from cache if available for this resolved member
        const cacheKey = getFamilyCacheKey(currentMbrId, isSandbox);
        let hasCache = false;
        try {
          const cached = sessionStorage.getItem(cacheKey);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed?.list)) {
              setFamilyList(parsed.list);
              if (parsed.counts) {
                setMemberPhotosMap(parsed.counts.photoCounts || {});
                setMemberStoriesMap(parsed.counts.storyCounts || {});
                setHeaderPhotoCount(parsed.counts.hdrPhotos || 0);
                setHeaderStoryCount(parsed.counts.hdrStories || 0);
              }
              setLoading(false);
              hasCache = true;
            }
          }
        } catch {}
        if (!hasCache) setLoading(true);

        if (isSandbox) {
          const saved = sessionStorage.getItem('sandbox_family');
          const loadedFamily = saved
            ? sortFamilyList(JSON.parse(saved))
            : sortFamilyList(SANDBOX_FAMILY);
          if (!saved) sessionStorage.setItem('sandbox_family', JSON.stringify(loadedFamily));
          if (!isMounted) return;
          setFamilyList(loadedFamily);
          await loadSubordinateCounts(currentMbrId, loadedFamily);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ list: loadedFamily }));
          } catch {}
        } else {
          // Single parallel batch: family members + media + stories simultaneously (zero waterfall)
          const [dbFamilyRes, mediaList, storyList] = await Promise.all([
            taskApi.getFamilyMembers(currentMbrId).catch((err) => {
              if (memberId === 'm1' || currentMbrId === '9edb4311-a4bc-428a-8317-833f0f08fea1') {
                return SANDBOX_FAMILY;
              }
              throw err;
            }),
            taskApi.getMemberMedia(currentMbrId, { excludeAudio: true }).catch(() => []),
            taskApi.getStories(currentMbrId).catch(() => [])
          ]);

          if (!isMounted) return;

          let loadedFamily: FamilyMember[];
          if (dbFamilyRes && dbFamilyRes.length > 0) {
            loadedFamily = sortFamilyList(dbFamilyRes);
          } else if (memberId === 'm1' || currentMbrId === '9edb4311-a4bc-428a-8317-833f0f08fea1') {
            loadedFamily = sortFamilyList(SANDBOX_FAMILY);
          } else {
            loadedFamily = [];
          }

          setFamilyList(loadedFamily);
          const counts = computeCountsFromData(mediaList, storyList);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ list: loadedFamily, counts }));
          } catch {}
        }
      } catch (err: any) {
        if (isMounted) setError(`Failed to load family directory: ${err.message}`);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    runLoad();
    return () => { isMounted = false; };
  }, [isSandbox, memberId, computeCountsFromData, loadSubordinateCounts]);

  // --- MODAL HANDLERS ---
  const handleOpenAddModal = () => {
    setEditingMemberId(null);
    setFormRelationship(relationshipCodes[0]?.cdValue || 'Spouse');
    setFormFirstNm('');
    setFormMiddleNm('');
    setFormLastNm('');
    setFormBirthDt('');
    setModalError(null);
    setShowModal(true);
  };

  const handleOpenEditModal = (member: FamilyMember) => {
    setEditingMemberId(member.mbrFamilyId);
    setFormRelationship(member.mbrFamilyRelationshipCd);
    setFormFirstNm(member.mbrFamilyFirstNm);
    setFormMiddleNm(member.mbrFamilyMiddleNm || '');
    setFormLastNm(member.mbrFamilyLastNm);
    setFormBirthDt(member.mbrFamilyBirthDt || '');
    setModalError(null);
    setShowModal(true);
  };

  const handleSaveModalRecord = async () => {
    if (!formFirstNm.trim() || !formLastNm.trim()) {
      setModalError('First Name and Last Name are required.');
      return;
    }

    setSaving(true);
    setModalError(null);
    setError(null);
    setSuccessMsg(null);

    const payload = {
      mbrId: mbrId,
      mbrFamilyRelationshipCd: formRelationship,
      mbrFamilyFirstNm: formFirstNm.trim(),
      mbrFamilyMiddleNm: formMiddleNm.trim() || undefined,
      mbrFamilyLastNm: formLastNm.trim(),
      mbrFamilyBirthDt: formBirthDt.trim() || undefined
    };

    try {
      if (isSandbox) {
        let nextList: FamilyMember[] = [];
        if (editingMemberId) {
          nextList = familyList.map((item) =>
            item.mbrFamilyId === editingMemberId
              ? ({ ...item, ...payload } as FamilyMember)
              : item
          );
          setSuccessMsg('Family member updated successfully!');
        } else {
          const newMember: FamilyMember = {
            mbrFamilyId: `f_${Date.now()}`,
            mbrId: mbrId,
            mbrFamilyRelationshipCd: formRelationship,
            mbrFamilyFirstNm: formFirstNm.trim(),
            mbrFamilyMiddleNm: formMiddleNm.trim() || undefined,
            mbrFamilyLastNm: formLastNm.trim(),
            mbrFamilyBirthDt: formBirthDt.trim() || undefined
          };
          nextList = [...familyList, newMember];
          setSuccessMsg('Family member added successfully!');
        }
        const sorted = sortFamilyList(nextList);
        setFamilyList(sorted);
        sessionStorage.setItem('sandbox_family', JSON.stringify(sorted));
        setShowModal(false);
      } else {
        if (editingMemberId) {
          await taskApi.updateFamilyMember(editingMemberId, payload);
          setSuccessMsg('Family member updated successfully!');
        } else {
          await taskApi.createFamilyMember(payload);
          setSuccessMsg('Family member added successfully!');
        }
        setShowModal(false);
        const dbFamily = await taskApi.getFamilyMembers(mbrId);
        setFamilyList(sortFamilyList(dbFamily));
      }
    } catch (err: any) {
      setModalError(`Failed to save family member: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const promptDeleteMember = (member: FamilyMember) => {
    setDeleteTargetMember(member);
  };

  const executeDeleteMember = async () => {
    if (!deleteTargetMember) return;
    setDeleting(true);
    setError(null);
    setSuccessMsg(null);

    const targetId = deleteTargetMember.mbrFamilyId;

    try {
      if (isSandbox) {
        const nextList = familyList.filter((f) => f.mbrFamilyId !== targetId);
        const sorted = sortFamilyList(nextList);
        setFamilyList(sorted);
        sessionStorage.setItem('sandbox_family', JSON.stringify(sorted));
        setSuccessMsg('Family member deleted successfully!');
      } else {
        await taskApi.deleteFamilyMember(targetId);
        const dbFamily = await taskApi.getFamilyMembers(mbrId);
        setFamilyList(sortFamilyList(dbFamily));
        setSuccessMsg('Family member deleted successfully!');
      }
      setDeleteTargetMember(null);
    } catch (err: any) {
      setError(`Failed to delete family member: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenPrivacyModal = () => {
    setShowPrivacyModal(true);
  };

  const getInitials = (first: string, last: string) => {
    const f = first ? first[0] : '';
    const l = last ? last[0] : '';
    return (f + l).toUpperCase() || '?';
  };

  const getRelationLabel = (cdVal?: string) => {
    if (!cdVal) return 'Family';
    const codeObj = relationshipCodes.find((c) => c?.cdValue?.toLowerCase() === cdVal?.toLowerCase());
    return codeObj ? codeObj.cdDesc : cdVal;
  };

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
      return age >= 0 ? age : null;
    } catch (e) {
      return null;
    }
  };

  // --- SORTING STATE ---
  type SortColumn = 'name' | 'age' | 'relationship';
  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const handleSort = (column: SortColumn) => {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const sortedFamilyList = useMemo(() => {
    if (!Array.isArray(familyList)) return [];
    if (!sortColumn) {
      return sortFamilyList(familyList);
    }
    return [...familyList].sort((a, b) => {
      let comparison = 0;
      if (sortColumn === 'name') {
        const nameA = `${a?.mbrFamilyFirstNm || ''} ${a?.mbrFamilyLastNm || ''}`.trim().toLowerCase();
        const nameB = `${b?.mbrFamilyFirstNm || ''} ${b?.mbrFamilyLastNm || ''}`.trim().toLowerCase();
        comparison = nameA.localeCompare(nameB);
      } else if (sortColumn === 'age') {
        const ageA = calculateAge(a?.mbrFamilyBirthDt);
        const ageB = calculateAge(b?.mbrFamilyBirthDt);
        if (ageA === null && ageB === null) comparison = 0;
        else if (ageA === null) comparison = 1;
        else if (ageB === null) comparison = -1;
        else comparison = ageA - ageB;
      } else if (sortColumn === 'relationship') {
        const relA = (getRelationLabel(a?.mbrFamilyRelationshipCd) || '').toLowerCase();
        const relB = (getRelationLabel(b?.mbrFamilyRelationshipCd) || '').toLowerCase();
        comparison = relA.localeCompare(relB);
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [familyList, sortColumn, sortDirection, relationshipCodes]);

  // --- FAMILY PHOTO GALLERY HANDLERS ---
  const handleOpenFamilyGalleryModal = () => {
    setActiveGallerySubordinateId(null);
    setActiveGalleryTitle('Family');
    setShowFamilyGalleryModal(true);
  };

  const handleOpenFamilyMemberGalleryModal = (member: FamilyMember) => {
    setActiveGallerySubordinateId(member.mbrFamilyId);
    setActiveGalleryTitle(`Family (${member.mbrFamilyFirstNm} ${member.mbrFamilyLastNm})`);
    setShowFamilyGalleryModal(true);
  };

  return (
    <div className="bg-[#FDFCFB] border border-[#EFECE7] hover:border-slate-300/80 rounded-3xl py-4 sm:py-5 px-2.5 sm:px-4 shadow-[0_8px_20px_rgba(0,0,0,0.01)] hover:shadow-[0_12px_28px_rgba(0,0,0,0.06)] transition-all duration-300 flex flex-col gap-4 sm:gap-5 relative overflow-hidden group">
      {/* Top Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-1 group-hover:h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-all duration-300" />
      
      {/* --- PANEL HEADER --- */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EFECE7]">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-story-editor', {
            detail: { topicId, chIntentId, topicTitle: 'Family', componentName: 'sbMbrStryFamly' }
          }))}
          className="flex items-center gap-3 group/topic cursor-pointer text-left focus:outline-none transition-transform active:scale-98"
          title={readOnly ? "View Stories" : "Story Editor"}
        >
          <div className="p-2.5 bg-blue-50/50 group-hover/topic:bg-blue-100/70 border border-blue-100 group-hover/topic:border-blue-200 text-blue-700 rounded-xl transition-all shadow-2xs">
            <Users className="w-5 h-5 transition-transform group-hover/topic:scale-105" />
          </div>
          <span className="block font-serif text-lg font-bold text-slate-800 group-hover/topic:text-blue-700 transition-colors">Family</span>
        </button>

        {/* Action Header Buttons */}
        <div className="flex items-center gap-2">
          {!readOnly && (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm active:scale-95 border border-blue-600 font-sans"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Member</span>
            </button>
          )}

          {/* Desktop Action Icons */}
          <div className="hidden sm:flex items-center gap-2">
            {/* Photo Gallery Icon Button */}
            <button
              onClick={handleOpenFamilyGalleryModal}
              className="relative p-2 text-slate-400 hover:text-blue-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer transition-colors"
              title={`Family Photo Gallery${headerPhotoCount > 0 ? ` (${headerPhotoCount} photos)` : ''}`}
            >
              <Images className="w-4 h-4 text-blue-600" />
              {headerPhotoCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 px-1 min-w-[16px] h-4 flex items-center justify-center text-[9px] font-bold bg-blue-600 text-white rounded-full leading-none shadow-xs">
                  {headerPhotoCount}
                </span>
              )}
            </button>

            {/* Privacy Modal Button */}
            {!readOnly && (
              <button
                onClick={() => setShowPrivacyModal(true)}
                className="p-2 text-slate-400 hover:text-blue-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer transition-colors"
                title="Family Privacy Settings"
              >
                <ShieldAlert className="w-4 h-4 text-slate-500" />
              </button>
            )}
          </div>

          {/* Mobile Actions Dropdown Trigger */}
          <div className="sm:hidden relative inline-flex items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowHeaderMenu(!showHeaderMenu);
              }}
              className="p-2 text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer transition-colors"
              aria-label="More Actions"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {showHeaderMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.12 }}
                  className="absolute right-0 top-full mt-2 z-30 bg-white border border-[#EFECE7] rounded-2xl shadow-xl py-1.5 min-w-[160px] text-left divide-y divide-slate-100 font-sans"
                >
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowHeaderMenu(false);
                        handleOpenFamilyGalleryModal();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <Images className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>Photo Gallery</span>
                      </div>
                      {headerPhotoCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-blue-100 text-blue-700">
                          {headerPhotoCount}
                        </span>
                      )}
                    </button>
                  </div>

                  {!readOnly && (
                    <div className="py-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setShowHeaderMenu(false);
                          handleOpenPrivacyModal();
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer text-left"
                      >
                        <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>Privacy Settings</span>
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* --- NOTIFICATIONS BANNER --- */}
      <AnimatePresence mode="wait">
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-rose-50 border-l-4 border-rose-500 text-rose-800 p-4 rounded-xl flex items-start gap-2.5"
          >
            <AlertCircle className="w-4.5 h-4.5 text-rose-500 shrink-0 mt-0.5" />
            <div className="text-xs font-medium flex-grow">{error}</div>
            <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-emerald-50 border-l-4 border-emerald-500 text-emerald-800 p-4 rounded-xl flex items-start gap-2.5"
          >
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs font-medium flex-grow">{successMsg}</div>
            <button onClick={() => setSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-800">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- CONTENT WORKSPACE --- */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-10 text-slate-400 gap-2">
          <Loader2 className="w-7 h-7 animate-spin text-slate-500" />
          <span className="text-xs font-medium">Loading family members...</span>
        </div>
      ) : familyList.length === 0 ? (
        <div className="bg-slate-50/50 border border-slate-100 border-dashed py-10 px-4 rounded-2xl text-center">
          <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-xs font-serif text-slate-500 italic">No family members registered.</p>
          {!readOnly && (
            <button
              onClick={handleOpenAddModal}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> Add Family Member
            </button>
          )}
        </div>
      ) : (
        /* FAMILY TABLE VIEW */
        <div className="border border-[#EFECE7] rounded-2xl bg-white shadow-xs overflow-hidden">
          <div className="max-h-[240px] overflow-y-auto overflow-x-hidden sm:overflow-x-auto rounded-t-2xl">
            <table className="w-full text-left border-collapse table-fixed sm:table-auto">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#EFECE7] text-[10px] sm:text-[11px] font-serif font-bold text-slate-500 uppercase tracking-wider sticky top-0 z-10">
                  <th className="py-2 sm:py-2.5 pl-2 sm:pl-3 pr-1 sm:pr-2 align-bottom w-[46%] sm:w-auto rounded-tl-2xl">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="group/btn inline-flex items-center gap-1 cursor-pointer select-none text-left font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <span>Member</span>
                      {sortColumn === 'name' ? (
                        sortDirection === 'asc' ? (
                          <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                        ) : (
                          <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                      )}
                    </button>
                  </th>
                  <th className="py-2 sm:py-2.5 px-1 sm:px-2 align-bottom w-[14%] sm:w-auto text-center sm:text-left">
                    <button
                      type="button"
                      onClick={() => handleSort('age')}
                      className="group/btn inline-flex items-center gap-0.5 sm:gap-1 cursor-pointer select-none font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <span>Age</span>
                      {sortColumn === 'age' ? (
                        sortDirection === 'asc' ? (
                          <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                        ) : (
                          <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                      )}
                    </button>
                  </th>
                  <th className="py-2 sm:py-2.5 px-1 sm:px-2 align-bottom w-[28%] sm:w-auto">
                    <button
                      type="button"
                      onClick={() => handleSort('relationship')}
                      className="group/btn inline-flex items-center gap-0.5 sm:gap-1 cursor-pointer select-none text-left font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <span className="hidden xs:inline">Relationship</span>
                      <span className="xs:hidden">Rel</span>
                      {sortColumn === 'relationship' ? (
                        sortDirection === 'asc' ? (
                          <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                        ) : (
                          <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                      )}
                    </button>
                  </th>
                  <th className="py-2 sm:py-2.5 pr-2 sm:pr-3 pl-1 sm:pl-2 text-right align-bottom w-[12%] sm:w-auto rounded-tr-2xl">
                    <span className="hidden sm:inline-block uppercase tracking-wider">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE7]/70 text-xs">
                {sortedFamilyList.map((member, idx) => {
                  const photoCount = memberPhotosMap[member.mbrFamilyId] || 0;
                  const hasContent = photoCount > 0;

                  return (
                    <tr
                      key={member.mbrFamilyId}
                      className="hover:bg-blue-50/60 transition-colors duration-150 group"
                    >
                      {/* Member Name + Avatar + Indicator Badges */}
                      <td className="py-2 sm:py-2.5 pl-2 sm:pl-3 pr-1 sm:pr-2">
                        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-center text-slate-700 font-serif font-bold text-[10px] sm:text-xs shrink-0">
                            {getInitials(member.mbrFamilyFirstNm, member.mbrFamilyLastNm)}
                          </div>
                          <div className="flex flex-col min-w-0 justify-center">
                            <span className="font-serif font-bold text-slate-800 truncate text-[11px] sm:text-xs">
                              {member.mbrFamilyFirstNm} {member.mbrFamilyLastNm}
                            </span>
                            {hasContent && (
                              <div className="flex items-center gap-1 mt-0.5">
                                {photoCount > 0 && (
                                  <span
                                    className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded text-[8px] sm:text-[9px] font-semibold bg-blue-50 text-blue-800 border border-blue-200/70"
                                    title={`${photoCount} ${photoCount === 1 ? 'photo' : 'photos'} available`}
                                  >
                                    <Images className="w-2.5 h-2.5 text-blue-600 shrink-0" />
                                    <span>{photoCount}</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Age */}
                      <td className="py-2 sm:py-2.5 px-1 sm:px-2 text-center sm:text-left">
                        {calculateAge(member.mbrFamilyBirthDt) !== null ? (
                          <span className="font-mono text-slate-700 font-semibold text-[11px] sm:text-xs">
                            {calculateAge(member.mbrFamilyBirthDt)}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-mono text-xs">—</span>
                        )}
                      </td>

                      {/* Relationship Badge */}
                      <td className="py-2 sm:py-2.5 px-1 sm:px-2">
                        <span className="inline-flex items-center px-1.5 sm:px-2 py-0.5 text-[8.5px] sm:text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-100/70 rounded-full uppercase tracking-wider truncate max-w-full">
                          {getRelationLabel(member.mbrFamilyRelationshipCd)}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-2 sm:py-2.5 pr-2 sm:pr-3 pl-1 sm:pl-2 text-right">
                        {/* Desktop Expanded Action Icons */}
                        <div className="hidden sm:inline-flex items-center gap-1">
                          <button
                            onClick={() => handleOpenFamilyMemberGalleryModal(member)}
                            title={`Photo Gallery for ${member.mbrFamilyFirstNm} ${member.mbrFamilyLastNm}${photoCount > 0 ? ` (${photoCount} photos)` : ''}`}
                            className="relative p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Images className={`w-3.5 h-3.5 ${photoCount > 0 ? 'text-blue-600' : ''}`} />
                            {photoCount > 0 && (
                              <span className="absolute -top-1 -right-1 px-1 min-w-[14px] h-3.5 flex items-center justify-center text-[8.5px] font-bold bg-blue-600 text-white rounded-full leading-none shadow-xs">
                                {photoCount}
                              </span>
                            )}
                          </button>
                          {!readOnly && (
                            <>
                              <button
                                onClick={() => handleOpenEditModal(member)}
                                title="Edit Family Member"
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => promptDeleteMember(member)}
                                title="Delete Family Member"
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>

                        {/* Mobile 3-Dots Dropdown Menu Trigger (portaled to document.body to prevent clipping) */}
                        <div className="sm:hidden relative inline-flex items-center justify-end family-action-menu-container">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (activeActionMenuId === member.mbrFamilyId) {
                                closeActionMenu();
                              } else {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const estimatedHeight = readOnly ? 52 : 140;
                                const spaceBelow = window.innerHeight - rect.bottom;
                                const openUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
                                setActionMenuPos({
                                  top: openUp ? rect.top - 6 : rect.bottom + 6,
                                  right: Math.max(8, window.innerWidth - rect.right),
                                  openUp
                                });
                                setActiveActionMenuId(member.mbrFamilyId);
                              }
                            }}
                            className={`relative p-1.5 rounded-md transition-colors cursor-pointer ${
                              activeActionMenuId === member.mbrFamilyId
                                ? 'bg-blue-100 text-blue-700'
                                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                            }`}
                            aria-label="Actions"
                          >
                            <MoreVertical className="w-4 h-4" />
                            {hasContent && (
                              <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- PORTALED MOBILE ROW ACTION MENU --- */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {activeActionMenuId && actionMenuPos && (() => {
            const activeMember = sortedFamilyList.find((item) => item.mbrFamilyId === activeActionMenuId);
            if (!activeMember) return null;
            const activePhotoCount = memberPhotosMap[activeMember.mbrFamilyId] || 0;
            return (
              <div
                key={`family-row-menu-${activeMember.mbrFamilyId}`}
                className="family-action-menu-container fixed z-[9999]"
                style={{
                  top: `${actionMenuPos.top}px`,
                  right: `${actionMenuPos.right}px`,
                  transform: actionMenuPos.openUp ? 'translateY(-100%)' : undefined
                }}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: actionMenuPos.openUp ? 6 : -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.12 }}
                  className="bg-white border border-[#EFECE7] rounded-xl shadow-xl py-1 min-w-[155px] text-left divide-y divide-slate-100"
                >
                  <div className="py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        closeActionMenu();
                        handleOpenFamilyMemberGalleryModal(activeMember);
                      }}
                      className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2">
                        <Images className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>Photo Gallery</span>
                      </div>
                      {activePhotoCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-blue-100 text-blue-700">
                          {activePhotoCount}
                        </span>
                      )}
                    </button>
                  </div>

                  {!readOnly && (
                    <div className="py-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          closeActionMenu();
                          handleOpenEditModal(activeMember);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer text-left"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>Edit Member</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeActionMenu();
                          promptDeleteMember(activeMember);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>Delete Member</span>
                      </button>
                    </div>
                  )}
                </motion.div>
              </div>
            );
          })()}
        </AnimatePresence>,
        document.body
      )}

      {/* --- EDIT / ADD FAMILY MEMBER POP-UP MODAL DIALOG --- */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white border border-[#EFECE7] rounded-3xl p-4 sm:p-6 shadow-2xl max-w-md w-full relative space-y-5 max-h-[90dvh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between pb-3 border-b border-[#EFECE7]">
                <h3 className="font-serif text-base font-bold text-slate-800">
                  {editingMemberId ? 'Edit Family Member' : 'Add Family Member'}
                </h3>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Error Banner */}
              {modalError && (
                <div className="bg-rose-50 border-l-4 border-rose-500 text-rose-800 p-3 rounded-xl text-xs font-medium flex items-center justify-between">
                  <span>{modalError}</span>
                  <button onClick={() => setModalError(null)} className="text-rose-500 hover:text-rose-700">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Modal Form Controls */}
              <div className="space-y-4 text-left">
                {/* Relationship Dropdown */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                    Relationship Type
                  </label>
                  <select
                    value={formRelationship}
                    onChange={(e) => setFormRelationship(e.target.value)}
                    className="w-full bg-white border border-[#EFECE7] rounded-xl text-xs font-bold text-slate-700 py-2.5 px-3 outline-none focus:border-slate-800 cursor-pointer"
                  >
                    {relationshipCodes.map((code) => (
                      <option key={code.cdValue} value={code.cdValue}>
                        {code.cdDesc}
                      </option>
                    ))}
                  </select>
                </div>

                {/* First Name, Middle Name & Last Name Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={formFirstNm}
                      onChange={(e) => setFormFirstNm(e.target.value)}
                      placeholder="e.g. Thomas"
                      className="w-full bg-white border border-[#EFECE7] rounded-xl text-xs font-bold text-slate-800 py-2.5 px-2.5 outline-none focus:border-slate-800"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                      Middle Name
                    </label>
                    <input
                      type="text"
                      value={formMiddleNm}
                      onChange={(e) => setFormMiddleNm(e.target.value)}
                      placeholder="e.g. Allen"
                      className="w-full bg-white border border-[#EFECE7] rounded-xl text-xs font-bold text-slate-800 py-2.5 px-2.5 outline-none focus:border-slate-800"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={formLastNm}
                      onChange={(e) => setFormLastNm(e.target.value)}
                      placeholder="e.g. Hartwell"
                      className="w-full bg-white border border-[#EFECE7] rounded-xl text-xs font-bold text-slate-800 py-2.5 px-2.5 outline-none focus:border-slate-800"
                    />
                  </div>
                </div>

                {/* Birth Date Input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                    Birth Date
                  </label>
                  <input
                    type="date"
                    value={formBirthDt}
                    onChange={(e) => setFormBirthDt(e.target.value)}
                    className="w-full bg-white border border-[#EFECE7] rounded-xl text-xs font-mono font-medium text-slate-800 py-2.5 px-3 outline-none focus:border-slate-800"
                  />
                  <p className="text-[11px] text-slate-400 font-serif leading-normal mt-0.5">
                    Birth Dates are not displayed to others. Birth Dates may come in handy as StoryMate helps you generate stories.
                  </p>
                </div>
              </div>

              {/* Modal Footer Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EFECE7]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={saving}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50 font-sans"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveModalRecord}
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/10 transition-all cursor-pointer disabled:opacity-50 border border-blue-600 font-sans"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>Save Record</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- DELETE CONFIRMATION POP-UP MODAL DIALOG --- */}
      <AnimatePresence>
        {deleteTargetMember && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white border border-[#EFECE7] rounded-3xl p-6 shadow-2xl max-w-sm w-full relative space-y-4 text-center"
            >
              <div className="p-3 bg-amber-50 text-amber-600 border border-amber-200/60 rounded-2xl w-12 h-12 flex items-center justify-center mx-auto shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>

              <div>
                <h3 className="font-serif text-base font-bold text-slate-850">
                  Delete Family Member?
                </h3>
                <p className="text-xs text-slate-500 font-serif leading-relaxed mt-1.5">
                  Are you sure you want to remove <span className="font-bold text-slate-700">{deleteTargetMember.mbrFamilyFirstNm} {deleteTargetMember.mbrFamilyLastNm}</span> from your family directory? This action cannot be undone.
                </p>
              </div>

              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTargetMember(null)}
                  disabled={deleting}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50 font-sans"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeDeleteMember}
                  disabled={deleting}
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-500/10 transition-all cursor-pointer disabled:opacity-50 border border-rose-600 font-sans"
                >
                  {deleting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Delete Record</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reusable Photo Gallery Modal Dialog */}
      <MbrPhotoGalleryPanel
        isOpen={showFamilyGalleryModal}
        onClose={() => {
          setShowFamilyGalleryModal(false);
          loadSubordinateCounts(mbrId, familyList);
        }}
        mbrId={mbrId}
        categoryCd="Family"
        categoryTitle={activeGalleryTitle}
        subordinateId={activeGallerySubordinateId}
        isSandbox={isSandbox}
        maxPhotos={activeGallerySubordinateId ? 12 : 40}
        readOnly={readOnly}
      />

      {/* --- REUSABLE TOPIC PRIVACY SETTINGS MODAL --- */}
      <MbrTopicPrivacyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
        mbrId={mbrId}
        topicName="Family"
        familyMembers={familyList}
        isSandbox={isSandbox}
      />

      <AdminComponentTag name="mbrStoryFamilyPanel" />
    </div>
  );
}

export { MbrStoryFamilyPanel, MbrStoryFamilyPanel as mbrStoryFamilyPanel, MbrStoryFamilyPanel as SbMbrStryFamily };
