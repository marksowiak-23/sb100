/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Briefcase,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  Loader2,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Images,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  MoreVertical,
  GripVertical,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { taskApi, MbrMedia, DEFAULT_TOPIC_LOOKUP, isAudioMedia } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import MbrPhotoGalleryPanel from '@/src/components/mbrPhotoGalleryPanel';
import MbrTopicPrivacyModal from '@/src/components/mbrTopicPrivacyModal';

export interface MbrStoryEmploymentPanelProps {
  isSandbox?: boolean;
  memberId?: string;
  readOnly?: boolean;
  topicId?: string;
  chIntentId?: string;
}

export type SbMbrStryEmploymentProps = MbrStoryEmploymentPanelProps;

interface Employment {
  mbrEmploymentId: string;
  mbrId: string;
  mbrEmployementPosition: string;         // Spelled with Employement
  mbrEmployementPositionResp?: string;    // Spelled with Employement
  mbrEmploymentCompany: string;           // Spelled with Employment
  mbrEmployementLocation?: string;        // Spelled with Employement
  mbrEmploymentTypeCd?: string;           // Spelled with Employment
  mbrEmploymentStartDate?: string;       // Spelled with Employment
  mbrEmploymentEndDate?: string;         // Spelled with Employment
  mbrEmploymentDescription?: string;     // Spelled with Employment
  mbrEmploymentDisplayOrder?: number;
}

const TYPE_OPTIONS = [
  { cdValue: 'Full-time', cdDesc: 'Full-time' },
  { cdValue: 'Part-time', cdDesc: 'Part-time' },
  { cdValue: 'Contract', cdDesc: 'Contract' },
  { cdValue: 'Seasonal', cdDesc: 'Seasonal' },
  { cdValue: 'Internship', cdDesc: 'Internship' }
];

const SANDBOX_EMPLOYMENT: Employment[] = [
  {
    mbrEmploymentId: 'emp1',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrEmployementPosition: 'Elementary School Teacher',
    mbrEmployementPositionResp: 'Taught fourth and fifth grade classes, developed curriculum plans, and coordinated parent-teacher committees.',
    mbrEmploymentCompany: 'Lincoln Elementary School',
    mbrEmployementLocation: 'Portland, OR',
    mbrEmploymentTypeCd: 'Full-time',
    mbrEmploymentStartDate: '1985-09-01',
    mbrEmploymentEndDate: '1992-06-15',
    mbrEmploymentDescription: 'Fostered a creative learning environment. Introduced a young historians workshop.'
  },
  {
    mbrEmploymentId: 'emp2',
    mbrId: '9edb4311-a4bc-428a-8317-833f0f08fea1',
    mbrEmployementPosition: 'Freelance Writer & Editor',
    mbrEmployementPositionResp: 'Write local historical memoir columns and provide developmental editing for local authors.',
    mbrEmploymentCompany: 'Self-Employed',
    mbrEmployementLocation: 'Portland, OR',
    mbrEmploymentTypeCd: 'Part-time',
    mbrEmploymentStartDate: '1992-09-01',
    mbrEmploymentEndDate: '',
    mbrEmploymentDescription: 'Researching local history of Oregon and editing memoirs for family heritage books.'
  }
];

function resolveStoredEmpMemberId(propMemberId?: string): string | null {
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

const getEmploymentCacheKey = (id: string, sandbox: boolean) => `sb_cache_employment_${sandbox ? 'sbx' : 'live'}_${id}`;

export default function MbrStoryEmploymentPanel({
  isSandbox = false,
  memberId,
  readOnly = false,
  topicId,
  chIntentId
}: MbrStoryEmploymentPanelProps) {
  const resolvedTopicId = topicId || DEFAULT_TOPIC_LOOKUP['employment'].topicId;
  const resolvedChIntentId = chIntentId || DEFAULT_TOPIC_LOOKUP['employment'].chIntentId;
  const initialMbrId = resolveStoredEmpMemberId(memberId) || '9edb4311-a4bc-428a-8317-833f0f08fea1';

  // --- STATE VARIABLES (hydrated from sessionStorage cache for 0ms instant paint) ---
  const [loading, setLoading] = useState(() => {
    try {
      return !sessionStorage.getItem(getEmploymentCacheKey(initialMbrId, isSandbox));
    } catch {
      return true;
    }
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [mbrId, setMbrId] = useState<string>(initialMbrId);
  const [employmentList, setEmploymentList] = useState<Employment[]>(() => {
    try {
      const cached = sessionStorage.getItem(getEmploymentCacheKey(initialMbrId, isSandbox));
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed?.list)) return parsed.list;
      }
    } catch {}
    return [];
  });

  // Sorting state (default: custom display order ascending)
  const [sortColumn, setSortColumn] = useState<'order' | 'company' | 'position' | 'date' | 'type'>('order');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [draggedEmpId, setDraggedEmpId] = useState<string | null>(null);
  const [dragOverEmpId, setDragOverEmpId] = useState<string | null>(null);
  const [reordering, setReordering] = useState<boolean>(false);

  // Subordinate counts tracking
  const [employmentPhotosMap, setEmploymentPhotosMap] = useState<Record<string, number>>({});
  const [employmentStoriesMap, setEmploymentStoriesMap] = useState<Record<string, number>>({});
  const [headerPhotoCount, setHeaderPhotoCount] = useState<number>(0);
  const [headerStoryCount, setHeaderStoryCount] = useState<number>(0);

  // Add / Edit Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingEmploymentId, setEditingEmploymentId] = useState<string | null>(null);
  const [formCompany, setFormCompany] = useState('');
  const [formPosition, setFormPosition] = useState('');
  const [formType, setFormType] = useState('Full-time');
  const [formLocation, setFormLocation] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formCurrentInd, setFormCurrentInd] = useState(false);
  const [formResp, setFormResp] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  // Initial form states for tracking unsaved edits
  const [initialFormCompany, setInitialFormCompany] = useState('');
  const [initialFormPosition, setInitialFormPosition] = useState('');
  const [initialFormType, setInitialFormType] = useState('Full-time');
  const [initialFormLocation, setInitialFormLocation] = useState('');
  const [initialFormStartDate, setInitialFormStartDate] = useState('');
  const [initialFormEndDate, setInitialFormEndDate] = useState('');
  const [initialFormCurrentInd, setInitialFormCurrentInd] = useState(false);
  const [initialFormResp, setInitialFormResp] = useState('');
  const [initialFormDesc, setInitialFormDesc] = useState('');
  const [showModalDiscardConfirm, setShowModalDiscardConfirm] = useState(false);

  // Delete Confirmation Modal State
  const [deleteTargetEmployment, setDeleteTargetEmployment] = useState<Employment | null>(null);

  // Reusable Topic Privacy Settings Modal State
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  // Reusable Photo Gallery Modal State
  const [showEmploymentGalleryModal, setShowEmploymentGalleryModal] = useState(false);
  const [activeGallerySubordinateId, setActiveGallerySubordinateId] = useState<string | null>(null);
  const [activeGalleryTitle, setActiveGalleryTitle] = useState('Employment & Career');

  // Mobile Top Menu & Row Actions Menu State
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [activeActionMenuId, setActiveActionMenuId] = useState<string | null>(null);
  const [actionMenuPos, setActionMenuPos] = useState<{ top: number; right: number; openUp: boolean } | null>(null);

  const closeActionMenu = useCallback(() => {
    setActiveActionMenuId(null);
    setActionMenuPos(null);
  }, []);

  // Close menus on outside click, scroll, or resize (only attached while a menu is open)
  useEffect(() => {
    if (!showHeaderMenu && !activeActionMenuId) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.employment-header-menu-container')) {
        setShowHeaderMenu(false);
      }
      if (!target.closest('.employment-action-menu-container')) {
        closeActionMenu();
      }
    };
    const handleViewportChange = () => {
      if (activeActionMenuId) closeActionMenu();
    };
    document.addEventListener('click', handleClickOutside);
    window.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [showHeaderMenu, activeActionMenuId, closeActionMenu]);

  // Check if Add/Edit form has unsaved edits
  const hasModalUnsavedChanges = useMemo(() => {
    return (
      formCompany.trim() !== initialFormCompany.trim() ||
      formPosition.trim() !== initialFormPosition.trim() ||
      formType !== initialFormType ||
      formLocation.trim() !== initialFormLocation.trim() ||
      formStartDate !== initialFormStartDate ||
      formEndDate !== initialFormEndDate ||
      formCurrentInd !== initialFormCurrentInd ||
      formResp.trim() !== initialFormResp.trim() ||
      formDesc.trim() !== initialFormDesc.trim()
    );
  }, [
    formCompany,
    formPosition,
    formType,
    formLocation,
    formStartDate,
    formEndDate,
    formCurrentInd,
    formResp,
    formDesc,
    initialFormCompany,
    initialFormPosition,
    initialFormType,
    initialFormLocation,
    initialFormStartDate,
    initialFormEndDate,
    initialFormCurrentInd,
    initialFormResp,
    initialFormDesc
  ]);

  // Date formatter helper (MON YYYY)
  const formatMonYear = (dateStr?: string) => {
    if (!dateStr) return '—';
    const parts = dateStr.split('-');
    if (parts.length >= 2) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parts[2] ? parseInt(parts[2], 10) : 1;
      const date = new Date(year, month, day);
      const mon = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
      return `${mon} ${year}`;
    }
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const mon = date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    return `${mon} ${date.getFullYear()}`;
  };

  const getTypeBadgeColor = (type: string | undefined) => {
    switch (type) {
      case 'Full-time':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
      case 'Part-time':
        return 'bg-blue-50 text-blue-700 border-blue-200/80';
      case 'Contract':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200/80';
      case 'Seasonal':
        return 'bg-amber-50 text-amber-700 border-amber-200/80';
      case 'Internship':
        return 'bg-violet-50 text-violet-700 border-violet-200/80';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200/80';
    }
  };

  // Sorting helper (most recent by default)
  const sortEmploymentList = (list: Employment[]) => {
    return [...list].sort((a, b) => {
      const endA = a.mbrEmploymentEndDate || a.mbrEmploymentStartDate || '9999-12-31';
      const endB = b.mbrEmploymentEndDate || b.mbrEmploymentStartDate || '9999-12-31';
      return endB.localeCompare(endA);
    });
  };

  const computeEmpCountsFromData = useCallback((mediaList: any[], storyList: any[]) => {
    const photoCounts: Record<string, number> = {};
    const storyCounts: Record<string, number> = {};
    let hdrPhotos = 0;
    let hdrStories = 0;

    if (Array.isArray(mediaList)) {
      mediaList.forEach((m) => {
        if (isAudioMedia(m)) return;
        const cat = (m.mbrMediaCategoryCd || '').toLowerCase();
        if (cat === 'employment' || cat === 'employments' || cat === 'career') {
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
        const isEmpType = (
          s.mbrStoryTypeCd === 'sbMbrStryEmployment' ||
          s.mbrStoryTypeCd === 'employments' ||
          s.mbrStoryTypeCd === 'employment' ||
          s.mbrStoryTypeCd === 'career'
        );
        if (isEmpType) {
          if (s.mbrStorySubordinateId) {
            storyCounts[s.mbrStorySubordinateId] = (storyCounts[s.mbrStorySubordinateId] || 0) + 1;
          } else {
            hdrStories++;
          }
        }
      });
    }

    setEmploymentPhotosMap(photoCounts);
    setEmploymentStoriesMap(storyCounts);
    setHeaderPhotoCount(hdrPhotos);
    setHeaderStoryCount(hdrStories);
    return { photoCounts, storyCounts, hdrPhotos, hdrStories };
  }, []);

  // Helper to load subordinate photo & story counts
  const loadSubordinateCounts = useCallback(async (targetMbrId: string, currentEmps: Employment[]) => {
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
                const cat = (m.mbrMediaCategoryCd || '').toLowerCase();
                if (cat === 'employment' || cat === 'employments' || cat === 'career') {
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

        const genStoriesStr = sessionStorage.getItem('sandbox_stories_sbMbrStryEmployment_all');
        if (genStoriesStr) {
          try {
            const parsed = JSON.parse(genStoriesStr);
            if (Array.isArray(parsed)) hdrStories = parsed.length;
          } catch {}
        }

        currentEmps.forEach((e) => {
          const key = `sandbox_stories_sbMbrStryEmployment_${e.mbrEmploymentId}`;
          const item = sessionStorage.getItem(key);
          if (item) {
            try {
              const list = JSON.parse(item);
              if (Array.isArray(list)) storyCounts[e.mbrEmploymentId] = list.length;
            } catch {}
          }
        });

        setEmploymentPhotosMap(photoCounts);
        setEmploymentStoriesMap(storyCounts);
        setHeaderPhotoCount(hdrPhotos);
        setHeaderStoryCount(hdrStories);
      } else {
        const [mediaList, storyList] = await Promise.all([
          taskApi.getMemberMedia(targetMbrId, { excludeAudio: true }).catch(() => []),
          taskApi.getStories(targetMbrId).catch(() => [])
        ]);
        computeEmpCountsFromData(mediaList, storyList);
      }
    } catch (err) {
      console.warn('Error computing employment content counts:', err);
    }
  }, [isSandbox, computeEmpCountsFromData]);

  // Debounced refresh ONLY when a story is saved (not on every editor keystroke)
  const syncTimerRef = useRef<number | null>(null);
  useEffect(() => {
    const handleSync = () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        loadSubordinateCounts(mbrId, employmentList);
      }, 300);
    };
    window.addEventListener('story-saved', handleSync);
    return () => {
      window.removeEventListener('story-saved', handleSync);
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [mbrId, employmentList, loadSubordinateCounts]);

  // --- INITIAL DATA FETCH (Single concurrent Promise.all + stale-while-revalidate cache) ---
  useEffect(() => {
    let isMounted = true;
    const runLoad = async () => {
      setError(null);
      try {
        let currentMbrId = resolveStoredEmpMemberId(memberId);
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
              console.warn("Could not retrieve member profile ID from DB, falling back to Eleanor Hartwell UUID:", e);
            }
          }
        }
        if (!currentMbrId) {
          currentMbrId = '9edb4311-a4bc-428a-8317-833f0f08fea1';
        }
        if (!isMounted) return;
        setMbrId(currentMbrId);

        const cacheKey = getEmploymentCacheKey(currentMbrId, isSandbox);
        let hasCache = false;
        try {
          const cached = sessionStorage.getItem(cacheKey);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed?.list)) {
              setEmploymentList(parsed.list);
              if (parsed.counts) {
                setEmploymentPhotosMap(parsed.counts.photoCounts || {});
                setEmploymentStoriesMap(parsed.counts.storyCounts || {});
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
          const saved = sessionStorage.getItem('sandbox_employment');
          const loadedEmps = saved
            ? sortEmploymentList(JSON.parse(saved))
            : sortEmploymentList(SANDBOX_EMPLOYMENT);
          if (!saved) sessionStorage.setItem('sandbox_employment', JSON.stringify(loadedEmps));
          if (!isMounted) return;
          setEmploymentList(loadedEmps);
          await loadSubordinateCounts(currentMbrId, loadedEmps);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ list: loadedEmps }));
          } catch {}
        } else {
          const [dbEmps, mediaList, storyList] = await Promise.all([
            taskApi.getEmployments(currentMbrId).catch((e) => {
              console.warn("Could not load employment from DB, using fallback sandbox:", e);
              return SANDBOX_EMPLOYMENT;
            }),
            taskApi.getMemberMedia(currentMbrId, { excludeAudio: true }).catch(() => []),
            taskApi.getStories(currentMbrId).catch(() => [])
          ]);
          if (!isMounted) return;

          let loadedEmps: Employment[];
          if (dbEmps && dbEmps.length > 0) {
            loadedEmps = sortEmploymentList(dbEmps);
          } else if (memberId === 'm1' || currentMbrId === '9edb4311-a4bc-428a-8317-833f0f08fea1') {
            loadedEmps = sortEmploymentList(SANDBOX_EMPLOYMENT);
          } else {
            loadedEmps = [];
          }

          setEmploymentList(loadedEmps);
          const counts = computeEmpCountsFromData(mediaList, storyList);
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ list: loadedEmps, counts }));
          } catch {}
        }
      } catch (err: any) {
        if (isMounted) setError(`Failed to load employment records: ${err.message}`);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    runLoad();
    return () => { isMounted = false; };
  }, [isSandbox, memberId, computeEmpCountsFromData, loadSubordinateCounts]);

  // --- ADD / EDIT MODAL HANDLERS ---
  const handleOpenAddModal = () => {
    setEditingEmploymentId(null);
    setFormCompany('');
    setFormPosition('');
    setFormType('Full-time');
    setFormLocation('');
    setFormStartDate('');
    setFormEndDate('');
    setFormCurrentInd(false);
    setFormResp('');
    setFormDesc('');

    setInitialFormCompany('');
    setInitialFormPosition('');
    setInitialFormType('Full-time');
    setInitialFormLocation('');
    setInitialFormStartDate('');
    setInitialFormEndDate('');
    setInitialFormCurrentInd(false);
    setInitialFormResp('');
    setInitialFormDesc('');

    setModalError(null);
    setShowModalDiscardConfirm(false);
    setShowModal(true);
  };

  const handleOpenEditModal = (emp: Employment) => {
    const comp = emp.mbrEmploymentCompany || '';
    const pos = emp.mbrEmployementPosition || '';
    const type = emp.mbrEmploymentTypeCd || 'Full-time';
    const loc = emp.mbrEmployementLocation || '';
    const start = emp.mbrEmploymentStartDate || '';
    const end = emp.mbrEmploymentEndDate || '';
    const isCurrent = !end && !!start;
    const resp = emp.mbrEmployementPositionResp || '';
    const desc = emp.mbrEmploymentDescription || '';

    setEditingEmploymentId(emp.mbrEmploymentId);
    setFormCompany(comp);
    setFormPosition(pos);
    setFormType(type);
    setFormLocation(loc);
    setFormStartDate(start);
    setFormEndDate(end);
    setFormCurrentInd(isCurrent);
    setFormResp(resp);
    setFormDesc(desc);

    setInitialFormCompany(comp);
    setInitialFormPosition(pos);
    setInitialFormType(type);
    setInitialFormLocation(loc);
    setInitialFormStartDate(start);
    setInitialFormEndDate(end);
    setInitialFormCurrentInd(isCurrent);
    setInitialFormResp(resp);
    setInitialFormDesc(desc);

    setModalError(null);
    setShowModalDiscardConfirm(false);
    setShowModal(true);
  };

  // Close attempt handler - checks for unsaved edits in Add/Edit modal
  const handleRequestCloseModal = () => {
    if (hasModalUnsavedChanges && !saving) {
      setShowModalDiscardConfirm(true);
    } else {
      setShowModal(false);
      setShowModalDiscardConfirm(false);
    }
  };

  const handleConfirmDiscardModal = () => {
    setShowModalDiscardConfirm(false);
    setShowModal(false);
  };

  const handleCancelDiscardModal = () => {
    setShowModalDiscardConfirm(false);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formCompany.trim()) {
      setModalError('Company / Employer Name is required.');
      return;
    }
    if (!formPosition.trim()) {
      setModalError('Position / Job Title is required.');
      return;
    }

    setSaving(true);
    setModalError(null);
    setError(null);
    setSuccessMsg(null);

    try {
      const payload = {
        mbrId,
        mbrEmploymentCompany: formCompany.trim(),
        mbrEmployementPosition: formPosition.trim(),
        mbrEmploymentTypeCd: formType || undefined,
        mbrEmployementLocation: formLocation.trim() ? formLocation.trim() : undefined,
        mbrEmploymentStartDate: formStartDate || undefined,
        mbrEmploymentEndDate: formCurrentInd ? undefined : (formEndDate || undefined),
        mbrEmployementPositionResp: formResp.trim() ? formResp.trim() : undefined,
        mbrEmploymentDescription: formDesc.trim() ? formDesc.trim() : undefined
      };

      let nextList: Employment[] = [];

      if (isSandbox) {
        if (editingEmploymentId) {
          nextList = employmentList.map((e) =>
            e.mbrEmploymentId === editingEmploymentId
              ? { ...e, ...payload }
              : e
          );
        } else {
          const newEmp: Employment = {
            mbrEmploymentId: `emp_${Date.now()}`,
            ...payload
          };
          nextList = [newEmp, ...employmentList];
        }

        const sorted = sortEmploymentList(nextList);
        setEmploymentList(sorted);
        sessionStorage.setItem('sandbox_employment', JSON.stringify(sorted));
        setSuccessMsg(editingEmploymentId ? 'Employment record updated successfully!' : 'Employment record added successfully!');
        setShowModal(false);
        setShowModalDiscardConfirm(false);
        loadSubordinateCounts(mbrId, sorted);
      } else {
        if (editingEmploymentId) {
          await taskApi.updateEmployment(editingEmploymentId, payload);
          setSuccessMsg('Employment record updated successfully!');
        } else {
          await taskApi.createEmployment(payload);
          setSuccessMsg('Employment record added successfully!');
        }

        setShowModal(false);
        setShowModalDiscardConfirm(false);
        const refreshed = await taskApi.getEmployments(mbrId);
        const sorted = sortEmploymentList(refreshed);
        setEmploymentList(sorted);
        loadSubordinateCounts(mbrId, sorted);
      }
    } catch (err: any) {
      setModalError(err.message || 'Failed to save employment record.');
    } finally {
      setSaving(false);
    }
  };

  // --- DELETE MODAL HANDLERS ---
  const promptDeleteEmployment = (emp: Employment) => {
    setDeleteTargetEmployment(emp);
  };

  const executeDeleteEmployment = async () => {
    if (!deleteTargetEmployment) return;
    setDeleting(true);
    setError(null);
    setSuccessMsg(null);

    const targetId = deleteTargetEmployment.mbrEmploymentId;

    try {
      if (isSandbox) {
        const nextList = employmentList.filter((e) => e.mbrEmploymentId !== targetId);
        const sorted = sortEmploymentList(nextList);
        setEmploymentList(sorted);
        sessionStorage.setItem('sandbox_employment', JSON.stringify(sorted));
        setSuccessMsg('Employment record deleted successfully!');
      } else {
        await taskApi.deleteEmployment(targetId);
        const dbEmps = await taskApi.getEmployments(mbrId);
        setEmploymentList(sortEmploymentList(dbEmps));
        setSuccessMsg('Employment record deleted successfully!');
      }
      setDeleteTargetEmployment(null);
    } catch (err: any) {
      setError(`Failed to delete employment record: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  // Gallery Open Handlers
  const handleOpenTopicGalleryModal = () => {
    setActiveGallerySubordinateId(null);
    setActiveGalleryTitle('Employment & Career');
    setShowEmploymentGalleryModal(true);
  };

  const handleOpenEmploymentSubordinateGalleryModal = (emp: Employment) => {
    setActiveGallerySubordinateId(emp.mbrEmploymentId);
    setActiveGalleryTitle(`Employment (${emp.mbrEmploymentCompany})`);
    setShowEmploymentGalleryModal(true);
  };

  // --- COLUMN SORTING HANDLER ---
  const handleSort = (column: 'order' | 'company' | 'position' | 'date' | 'type') => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection(column === 'date' ? 'desc' : 'asc');
    }
  };

  // Computed Sorted List
  const sortedEmploymentList = useMemo(() => {
    if (!Array.isArray(employmentList)) return [];
    return [...employmentList].sort((a, b) => {
      if (sortColumn === 'order') {
        const orderA = a.mbrEmploymentDisplayOrder ?? Number.MAX_SAFE_INTEGER;
        const orderB = b.mbrEmploymentDisplayOrder ?? Number.MAX_SAFE_INTEGER;
        if (orderA !== orderB) {
          return sortDirection === 'asc' ? orderA - orderB : orderB - orderA;
        }
        const endA = a.mbrEmploymentEndDate || a.mbrEmploymentStartDate || '9999-12-31';
        const endB = b.mbrEmploymentEndDate || b.mbrEmploymentStartDate || '9999-12-31';
        return endB.localeCompare(endA);
      } else if (sortColumn === 'company') {
        const compA = (a.mbrEmploymentCompany || '').toLowerCase();
        const compB = (b.mbrEmploymentCompany || '').toLowerCase();
        const comparison = compA.localeCompare(compB);
        return sortDirection === 'asc' ? comparison : -comparison;
      } else if (sortColumn === 'position') {
        const posA = (a.mbrEmployementPosition || '').toLowerCase();
        const posB = (b.mbrEmployementPosition || '').toLowerCase();
        const comparison = posA.localeCompare(posB);
        return sortDirection === 'asc' ? comparison : -comparison;
      } else if (sortColumn === 'date') {
        const endA = a.mbrEmploymentEndDate || a.mbrEmploymentStartDate || '9999-12-31';
        const endB = b.mbrEmploymentEndDate || b.mbrEmploymentStartDate || '9999-12-31';
        const comparison = endA.localeCompare(endB);
        return sortDirection === 'asc' ? comparison : -comparison;
      } else if (sortColumn === 'type') {
        const typeA = (a.mbrEmploymentTypeCd || '').toLowerCase();
        const typeB = (b.mbrEmploymentTypeCd || '').toLowerCase();
        const comparison = typeA.localeCompare(typeB);
        return sortDirection === 'asc' ? comparison : -comparison;
      }
      return 0;
    });
  }, [employmentList, sortColumn, sortDirection]);

  const persistEmploymentOrder = async (nextOrderedList: Employment[]) => {
    const withOrder = nextOrderedList.map((item, index) => ({
      ...item,
      mbrEmploymentDisplayOrder: index + 1,
    }));
    setSortColumn('order');
    setSortDirection('asc');
    setEmploymentList(withOrder);

    try {
      if (mbrId) {
        sessionStorage.setItem(getEmploymentCacheKey(mbrId, isSandbox), JSON.stringify(withOrder));
      }
    } catch {}

    if (isSandbox) {
      try {
        sessionStorage.setItem('sandbox_employment', JSON.stringify(withOrder));
      } catch {}
      return;
    }

    if (!mbrId) return;
    setReordering(true);
    try {
      const orderedIds = withOrder.map((e) => e.mbrEmploymentId);
      const updated = await taskApi.reorderEmployments(mbrId, orderedIds);
      if (Array.isArray(updated)) {
        setEmploymentList(updated);
        try {
          sessionStorage.setItem(getEmploymentCacheKey(mbrId, false), JSON.stringify(updated));
        } catch {}
      }
    } catch (err) {
      console.error('Failed to persist employment order:', err);
      setError('Failed to save the new display order. Please try again.');
    } finally {
      setReordering(false);
    }
  };

  const handleMoveEmployment = (index: number, direction: 'up' | 'down') => {
    if (readOnly || reordering) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedEmploymentList.length) return;
    const nextList = [...sortedEmploymentList];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIndex, 0, moved);
    void persistEmploymentOrder(nextList);
  };

  const handleDropEmployment = (targetEmpId: string) => {
    if (readOnly || reordering || !draggedEmpId || draggedEmpId === targetEmpId) {
      setDraggedEmpId(null);
      setDragOverEmpId(null);
      return;
    }
    const fromIdx = sortedEmploymentList.findIndex((e) => e.mbrEmploymentId === draggedEmpId);
    const toIdx = sortedEmploymentList.findIndex((e) => e.mbrEmploymentId === targetEmpId);
    setDraggedEmpId(null);
    setDragOverEmpId(null);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
    const nextList = [...sortedEmploymentList];
    const [moved] = nextList.splice(fromIdx, 1);
    nextList.splice(toIdx, 0, moved);
    void persistEmploymentOrder(nextList);
  };

  return (
    <div className="bg-[#FDFCFB] border border-[#EFECE7] hover:border-slate-300/80 rounded-3xl py-4 sm:py-5 px-2.5 sm:px-4 shadow-[0_8px_20px_rgba(0,0,0,0.01)] hover:shadow-[0_12px_28px_rgba(0,0,0,0.06)] transition-all duration-300 flex flex-col gap-4 sm:gap-5 relative overflow-hidden group">
      {/* Top Accent Line */}
      <div className="absolute top-0 left-0 right-0 h-1 group-hover:h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-all duration-300" />

      {/* --- PANEL HEADER --- */}
      <div className="flex items-center justify-between gap-2 sm:gap-4 pb-3 sm:pb-4 border-b border-[#EFECE7]">
        {/* Left Side: Topic Title & Status Badge */}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('open-story-editor', {
            detail: { topicId: resolvedTopicId, chIntentId: resolvedChIntentId, topicTitle: 'Employment and Career', componentName: 'sbMbrStryEmployment' }
          }))}
          className="flex items-center gap-2 sm:gap-3 group/topic cursor-pointer text-left focus:outline-none transition-transform active:scale-98 min-w-0"
          title={readOnly ? "View Stories" : "Story Editor"}
        >
          <div className="p-2 sm:p-2.5 bg-emerald-50/50 group-hover/topic:bg-emerald-100/70 border border-emerald-100 group-hover/topic:border-emerald-200 text-emerald-700 rounded-xl transition-all shadow-2xs shrink-0">
            <Briefcase className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover/topic:scale-105" />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block truncate">
              {headerStoryCount > 0 ? `Status: ${headerStoryCount} Stories` : 'Status: Draft'}
            </span>
            <span className="block font-serif text-base sm:text-lg font-bold text-slate-800 group-hover/topic:text-emerald-700 transition-colors truncate">
              Employment & Career
            </span>
          </div>
        </button>

        {/* Right Side: Add Button and Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {!readOnly && (
            <button
              onClick={handleOpenAddModal}
              disabled={loading}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white text-[11px] sm:text-xs font-bold rounded-xl cursor-pointer shadow-sm transition-all active:scale-95 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">Add Employment</span>
              <span className="xs:hidden">Add</span>
            </button>
          )}

          {/* Desktop Expanded Icon Bar */}
          <div className="hidden sm:flex items-center gap-2">
            {/* Photo Gallery Button with Count Badge */}
            <button
              onClick={handleOpenTopicGalleryModal}
              className="relative p-2 text-slate-400 hover:text-emerald-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer transition-colors"
              title={`Employment Photo Gallery${headerPhotoCount > 0 ? ` (${headerPhotoCount} photos)` : ''}`}
            >
              <Images className="w-4 h-4 text-emerald-600" />
              {headerPhotoCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 px-1.5 min-w-[16px] h-4 flex items-center justify-center text-[9px] font-bold bg-emerald-600 text-white rounded-full leading-none shadow-xs">
                  {headerPhotoCount}
                </span>
              )}
            </button>

            {!readOnly && (
              <button
                onClick={() => setShowPrivacyModal(true)}
                className="p-2 text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl cursor-pointer transition-colors"
                title="Privacy settings"
              >
                <ShieldAlert className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mobile Top Panel Vertical Ellipsis Dropdown Menu */}
          <div className="sm:hidden relative inline-flex items-center employment-header-menu-container">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowHeaderMenu(!showHeaderMenu);
              }}
              className={`relative p-1.5 rounded-xl border transition-colors cursor-pointer ${
                showHeaderMenu
                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                  : 'text-slate-400 hover:text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200'
              }`}
              title="More options"
              aria-label="More options"
            >
              <MoreVertical className="w-4 h-4" />
              {(headerPhotoCount > 0 || headerStoryCount > 0) && (
                <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
              )}
            </button>

            <AnimatePresence>
              {showHeaderMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.12 }}
                  className="absolute right-0 top-full mt-1.5 z-40 bg-white border border-[#EFECE7] rounded-xl shadow-xl py-1 min-w-[165px] text-left divide-y divide-slate-100"
                >
                  <div className="py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowHeaderMenu(false);
                        handleOpenTopicGalleryModal();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <Images className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Photo Gallery</span>
                      </div>
                      {headerPhotoCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-700">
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
                          setShowPrivacyModal(true);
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

      {/* --- STATUS NOTIFICATIONS --- */}
      {error && (
        <div className="bg-rose-50 border-l-4 border-rose-500 text-rose-800 p-3 sm:p-3.5 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-400 hover:text-rose-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border-l-4 border-emerald-500 text-emerald-800 p-3 sm:p-3.5 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-emerald-600 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* --- EMPLOYMENT GRID / TABLE VIEW --- */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-xs font-serif">Loading employment records...</span>
        </div>
      ) : sortedEmploymentList.length === 0 ? (
        <div className="py-10 flex flex-col items-center justify-center text-center p-4 border border-dashed border-[#EFECE7] rounded-2xl bg-white/50">
          <Briefcase className="w-8 h-8 text-slate-300 mb-2" />
          <h4 className="font-serif font-bold text-sm text-slate-700">No employment records registered</h4>
          <p className="text-xs text-slate-400 font-serif max-w-sm mt-1 mb-4">
            {readOnly
              ? "This member hasn't added any employment history to their backstory yet."
              : "Document companies, positions, career milestones, and professional experiences."}
          </p>
          {!readOnly && (
            <button
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Employment Record</span>
            </button>
          )}
        </div>
      ) : (
        <div className="border border-[#EFECE7] rounded-2xl bg-white shadow-xs overflow-hidden w-full max-w-full">
          <div className="max-h-[320px] overflow-y-auto overflow-x-hidden rounded-t-2xl w-full">
            <table className="w-full text-left border-collapse table-fixed">
              <thead>
                <tr className="bg-[#FAF8F5] border-b border-[#EFECE7] text-[10px] sm:text-[11px] font-serif font-bold text-slate-500 uppercase tracking-wider sticky top-0 z-10">
                  {/* Company & Position Column */}
                  <th className="py-2 sm:py-2.5 pl-2 sm:pl-3 pr-1 sm:pr-2 align-bottom w-[42%] sm:w-[38%] rounded-tl-2xl">
                    <button
                      type="button"
                      onClick={() => handleSort('company')}
                      className="group/btn inline-flex items-center gap-1 cursor-pointer select-none text-left font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <span>Company & Position</span>
                      {sortColumn === 'company' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                      )}
                    </button>
                  </th>

                  {/* Dates / Period Column */}
                  <th className="py-2 sm:py-2.5 px-1 sm:px-2 align-bottom w-[32%] sm:w-[28%] text-left">
                    <button
                      type="button"
                      onClick={() => handleSort('date')}
                      className="group/btn inline-flex items-center gap-0.5 sm:gap-1 cursor-pointer select-none font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <span>Period</span>
                      {sortColumn === 'date' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                      )}
                    </button>
                  </th>

                  {/* Type Column */}
                  <th className="py-2 sm:py-2.5 px-1 sm:px-2 align-bottom w-[14%] sm:w-[16%]">
                    <button
                      type="button"
                      onClick={() => handleSort('type')}
                      className="group/btn inline-flex items-center gap-0.5 sm:gap-1 cursor-pointer select-none text-left font-serif font-bold text-slate-500 hover:text-slate-800 transition-colors uppercase tracking-wider text-[10px] sm:text-[11px]"
                    >
                      <span>Type</span>
                      {sortColumn === 'type' ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" /> : <ArrowDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-600 shrink-0" />
                      ) : (
                        <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400 group-hover/btn:text-slate-600 opacity-60 group-hover/btn:opacity-100 shrink-0" />
                      )}
                    </button>
                  </th>

                  {/* Actions Column */}
                  <th className="py-2 sm:py-2.5 pr-2 sm:pr-3 pl-1 sm:pl-2 text-right align-bottom w-[12%] sm:w-[18%] rounded-tr-2xl">
                    <span className="hidden sm:inline-block uppercase tracking-wider">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE7]/70 text-xs">
                {sortedEmploymentList.map((emp, idx) => {
                  const photoCount = employmentPhotosMap[emp.mbrEmploymentId] || 0;
                  const hasContent = photoCount > 0;
                  const isCurrent = !emp.mbrEmploymentEndDate && !!emp.mbrEmploymentStartDate;

                  return (
                    <tr
                      key={emp.mbrEmploymentId}
                      draggable={!readOnly && sortedEmploymentList.length > 1}
                      onDragStart={() => setDraggedEmpId(emp.mbrEmploymentId)}
                      onDragOver={(e) => {
                        if (readOnly || !draggedEmpId) return;
                        e.preventDefault();
                        if (dragOverEmpId !== emp.mbrEmploymentId) {
                          setDragOverEmpId(emp.mbrEmploymentId);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverEmpId === emp.mbrEmploymentId) {
                          setDragOverEmpId(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropEmployment(emp.mbrEmploymentId);
                      }}
                      onDragEnd={() => {
                        setDraggedEmpId(null);
                        setDragOverEmpId(null);
                      }}
                      className={`hover:bg-blue-50/60 transition-colors duration-150 group ${
                        draggedEmpId === emp.mbrEmploymentId ? 'opacity-45' : ''
                      } ${
                        dragOverEmpId === emp.mbrEmploymentId && draggedEmpId !== emp.mbrEmploymentId
                          ? 'ring-2 ring-inset ring-blue-400 bg-blue-50/70'
                          : ''
                      }`}
                    >
                      {/* Company & Position details */}
                      <td className="py-2 sm:py-2.5 pl-2 sm:pr-2">
                        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
                          {!readOnly && sortedEmploymentList.length > 1 && (
                            <div className="flex items-center gap-0.5 shrink-0">
                              <span
                                title="Drag to reorder"
                                className="p-0.5 text-slate-300 hover:text-slate-600 cursor-grab active:cursor-grabbing hidden sm:inline-flex"
                              >
                                <GripVertical className="w-3.5 h-3.5" />
                              </span>
                              <div className="flex flex-col">
                                <button
                                  type="button"
                                  disabled={idx === 0 || reordering}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveEmployment(idx, 'up');
                                  }}
                                  title="Move up"
                                  aria-label="Move employment record up"
                                  className="p-0.5 text-slate-400 hover:text-blue-600 disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer leading-none"
                                >
                                  <ChevronUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === sortedEmploymentList.length - 1 || reordering}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveEmployment(idx, 'down');
                                  }}
                                  title="Move down"
                                  aria-label="Move employment record down"
                                  className="p-0.5 text-slate-400 hover:text-blue-600 disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer leading-none"
                                >
                                  <ChevronDown className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          )}
                          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
                            <Briefcase className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          </div>
                          <div className="flex flex-col min-w-0 justify-center">
                            <span className="font-serif font-bold text-slate-800 truncate text-[11px] sm:text-xs">
                              {emp.mbrEmploymentCompany}
                            </span>
                            <span className="text-[10px] text-slate-500 font-serif font-medium truncate leading-tight">
                              {emp.mbrEmployementPosition}
                              {emp.mbrEmployementLocation && ` • ${emp.mbrEmployementLocation}`}
                            </span>
                            {hasContent && (
                              <div className="flex items-center gap-1 mt-0.5">
                                {photoCount > 0 && (
                                  <span
                                    className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded text-[8px] sm:text-[9px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/70"
                                    title={`${photoCount} ${photoCount === 1 ? 'photo' : 'photos'} available`}
                                  >
                                    <Images className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                                    <span>{photoCount}</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Period Range Stacked: To on top, From underneath, colons right-justified */}
                      <td className="py-2 sm:py-2.5 px-1 sm:px-2">
                        <div className="flex flex-col min-w-0 font-mono text-[9px] sm:text-[10px] leading-snug text-slate-700">
                          <div className="flex items-center truncate">
                            <span className="inline-block w-7 sm:w-8 text-right font-serif font-bold text-slate-400 text-[8.5px] sm:text-[9px] mr-1 shrink-0">
                              To:
                            </span>
                            <span className={isCurrent ? 'font-bold text-indigo-600 truncate' : 'font-semibold truncate'}>
                              {isCurrent ? 'Present' : (emp.mbrEmploymentEndDate ? formatMonYear(emp.mbrEmploymentEndDate) : '—')}
                            </span>
                          </div>
                          <div className="flex items-center truncate mt-0.5">
                            <span className="inline-block w-7 sm:w-8 text-right font-serif font-bold text-slate-400 text-[8.5px] sm:text-[9px] mr-1 shrink-0">
                              From:
                            </span>
                            <span className="font-semibold truncate">
                              {formatMonYear(emp.mbrEmploymentStartDate)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Type Badge */}
                      <td className="py-2 sm:py-2.5 px-1 sm:px-2">
                        <span className={`inline-flex items-center px-1.5 py-0.5 text-[8px] sm:text-[8.5px] font-bold border rounded-full uppercase tracking-wider truncate max-w-full font-mono ${getTypeBadgeColor(emp.mbrEmploymentTypeCd)}`}>
                          {emp.mbrEmploymentTypeCd || 'Full-time'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-2 sm:py-2.5 pr-2 sm:pr-3 pl-1 sm:pl-2 text-right">
                        {/* Desktop Action Icons */}
                        <div className="hidden sm:inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEmploymentSubordinateGalleryModal(emp)}
                            title={`Photo Gallery for ${emp.mbrEmploymentCompany}${photoCount > 0 ? ` (${photoCount} photos)` : ''}`}
                            className="relative p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <Images className={`w-3.5 h-3.5 ${photoCount > 0 ? 'text-emerald-600' : ''}`} />
                            {photoCount > 0 && (
                              <span className="absolute -top-1 -right-1 px-1 min-w-[14px] h-3.5 flex items-center justify-center text-[8.5px] font-bold bg-emerald-600 text-white rounded-full leading-none shadow-xs">
                                {photoCount}
                              </span>
                            )}
                          </button>

                          {!readOnly && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(emp)}
                                title="Edit Employment Record"
                                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => promptDeleteEmployment(emp)}
                                title="Delete Employment Record"
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>

                        {/* Mobile 3-Dots Dropdown Menu Trigger (menu rendered in portal to avoid table overflow clipping) */}
                        <div className="sm:hidden relative inline-flex items-center justify-end employment-action-menu-container">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (activeActionMenuId === emp.mbrEmploymentId) {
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
                                setActiveActionMenuId(emp.mbrEmploymentId);
                              }
                            }}
                            className={`relative p-1 rounded-md transition-colors cursor-pointer ${
                              activeActionMenuId === emp.mbrEmploymentId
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

      {/* --- PORTALED MOBILE ROW ACTION MENU (prevents overflow clipping by table/card containers) --- */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {activeActionMenuId && actionMenuPos && (() => {
            const activeEmp = sortedEmploymentList.find((item) => item.mbrEmploymentId === activeActionMenuId);
            if (!activeEmp) return null;
            const activePhotoCount = employmentPhotosMap[activeEmp.mbrEmploymentId] || 0;
            return (
              <div
                key={`emp-row-menu-${activeEmp.mbrEmploymentId}`}
                className="employment-action-menu-container fixed z-[9999]"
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
                        handleOpenEmploymentSubordinateGalleryModal(activeEmp);
                      }}
                      className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-2">
                        <Images className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Photo Gallery</span>
                      </div>
                      {activePhotoCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-emerald-100 text-emerald-700">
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
                          handleOpenEditModal(activeEmp);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer text-left"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>Edit Record</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeActionMenu();
                          promptDeleteEmployment(activeEmp);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span>Delete Record</span>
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

      {/* --- ADD / EDIT EMPLOYMENT POP-UP MODAL DIALOG --- */}
      <AnimatePresence>
        {showModal && (
          <div 
            key="employment-modal-backdrop"
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                handleRequestCloseModal();
              }
            }}
          >
            <motion.div
              key="employment-modal-dialog"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white border border-[#EFECE7] rounded-3xl p-5 sm:p-6 shadow-2xl max-w-lg w-full relative flex flex-col max-h-[90vh] overflow-hidden text-left"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between pb-3.5 border-b border-[#EFECE7] shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-2xl shrink-0">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-base sm:text-lg font-bold text-slate-850 leading-tight">
                      {editingEmploymentId ? 'Edit Employment' : 'Add Employment'}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-serif mt-0.5 flex items-center gap-1.5">
                      <span>Document a job, career position, or professional work experience.</span>
                      {hasModalUnsavedChanges && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 shrink-0">
                          Unsaved edits
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRequestCloseModal}
                  disabled={saving}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body / Form */}
              <form onSubmit={handleSaveModal} className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
                {modalError && (
                  <div className="bg-rose-50 border-l-4 border-rose-500 text-rose-800 p-3 rounded-xl text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}

                {/* Company & Position Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-serif font-bold text-slate-700">
                      Company / Employer <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Lincoln Elementary, Self-Employed"
                      value={formCompany}
                      onChange={(e) => setFormCompany(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-serif font-bold text-slate-700">
                      Position / Title <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Lead Teacher, Software Engineer"
                      value={formPosition}
                      onChange={(e) => setFormPosition(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Type & Location Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-serif font-bold text-slate-700">
                      Employment Type
                    </label>
                    <select
                      value={formType}
                      onChange={(e) => setFormType(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-800 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors cursor-pointer"
                    >
                      {TYPE_OPTIONS.map((opt) => (
                        <option key={opt.cdValue} value={opt.cdValue}>
                          {opt.cdDesc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-serif font-bold text-slate-700">
                      Location (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Portland, OR"
                      value={formLocation}
                      onChange={(e) => setFormLocation(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Start Date & End Date */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-serif font-bold text-slate-700">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={formStartDate}
                      onChange={(e) => setFormStartDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-serif font-bold text-slate-700">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={formEndDate}
                      disabled={formCurrentInd}
                      onChange={(e) => setFormEndDate(e.target.value)}
                      className={`w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors ${
                        formCurrentInd ? 'opacity-40 cursor-not-allowed bg-slate-100' : ''
                      }`}
                    />
                  </div>
                </div>

                {/* Currently Employed Checkbox */}
                <div className="flex items-center gap-2 pt-1">
                  <label className="flex items-center gap-2 p-2 bg-slate-50 hover:bg-slate-100 rounded-xl cursor-pointer transition-colors border border-slate-200/60 w-full sm:w-auto">
                    <input
                      type="checkbox"
                      checked={formCurrentInd}
                      onChange={(e) => {
                        setFormCurrentInd(e.target.checked);
                        if (e.target.checked) setFormEndDate('');
                      }}
                      className="rounded text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span className="text-xs font-serif font-bold text-slate-700">Currently Working Here / Present</span>
                  </label>
                </div>

                {/* Key Responsibilities */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-serif font-bold text-slate-700">
                    Key Responsibilities & Projects
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Led classroom instruction, designed curriculum programs, organized workshops..."
                    value={formResp}
                    onChange={(e) => setFormResp(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors resize-y"
                  />
                </div>

                {/* Notes / Description */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-serif font-bold text-slate-700">
                    Additional Summary / Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Provide additional personal context, milestones, or memorable accomplishments..."
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-sans text-slate-800 placeholder-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none transition-colors resize-y"
                  />
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end gap-3 pt-3.5 border-t border-[#EFECE7] shrink-0">
                  <button
                    type="button"
                    onClick={handleRequestCloseModal}
                    disabled={saving}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer disabled:opacity-50 font-sans"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/10 transition-all cursor-pointer disabled:opacity-50 border border-blue-600 font-sans"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>{editingEmploymentId ? 'Save Changes' : 'Save Record'}</span>
                  </button>
                </div>
              </form>

              {/* Discard Changes Prompt Overlay */}
              <AnimatePresence>
                {showModalDiscardConfirm && (
                  <div key="employment-discard-confirm-overlay" className="absolute inset-0 z-50 bg-slate-900/60 backdrop-blur-xs rounded-3xl flex items-center justify-center p-4">
                    <motion.div
                      key="employment-discard-confirm-dialog"
                      initial={{ opacity: 0, scale: 0.92, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.92, y: 8 }}
                      className="bg-white rounded-2xl p-5 shadow-2xl border border-slate-200 max-w-sm w-full text-center flex flex-col items-center"
                    >
                      <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mb-3">
                        <AlertTriangle className="w-5 h-5" />
                      </div>
                      <h4 className="font-serif font-bold text-base text-slate-800">Discard Unsaved Changes?</h4>
                      <p className="text-xs text-slate-500 font-serif mt-1.5 mb-5 leading-relaxed">
                        You have unsaved changes to this employment record. If you leave now, these changes will be discarded.
                      </p>
                      <div className="flex items-center gap-2.5 w-full">
                        <button
                          type="button"
                          onClick={handleCancelDiscardModal}
                          className="flex-1 py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                        >
                          Keep Editing
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmDiscardModal}
                          className="flex-1 py-2 px-3 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-sm"
                        >
                          Discard Changes
                        </button>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- DELETE CONFIRMATION MODAL DIALOG --- */}
      <AnimatePresence>
        {deleteTargetEmployment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white border border-[#EFECE7] rounded-3xl p-5 sm:p-6 shadow-2xl max-w-sm w-full relative flex flex-col text-center"
            >
              <div className="mx-auto w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mb-3 border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-base font-bold text-slate-800">
                Delete Employment Record
              </h3>
              <p className="text-xs text-slate-500 font-serif mt-1 mb-5">
                Are you sure you want to delete <span className="font-bold text-slate-700">"{deleteTargetEmployment.mbrEmploymentCompany}"</span>? This action cannot be undone.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteTargetEmployment(null)}
                  disabled={deleting}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer font-sans"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeDeleteEmployment}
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
        isOpen={showEmploymentGalleryModal}
        onClose={() => {
          setShowEmploymentGalleryModal(false);
          loadSubordinateCounts(mbrId, employmentList);
        }}
        mbrId={mbrId}
        categoryCd="Employment"
        categoryTitle={activeGalleryTitle}
        subordinateId={activeGallerySubordinateId}
        isSandbox={isSandbox}
        maxPhotos={activeGallerySubordinateId ? 12 : 40}
        readOnly={readOnly}
      />

      {/* Reusable Topic Privacy Settings Modal */}
      <MbrTopicPrivacyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
        mbrId={mbrId}
        topicName="Employment & Career"
        topicItems={employmentList}
        isSandbox={isSandbox}
      />

      <AdminComponentTag name="mbrStoryEmploymentPanel" />
    </div>
  );
}

export { MbrStoryEmploymentPanel, MbrStoryEmploymentPanel as mbrStoryEmploymentPanel, MbrStoryEmploymentPanel as SbMbrStryEmployment };
