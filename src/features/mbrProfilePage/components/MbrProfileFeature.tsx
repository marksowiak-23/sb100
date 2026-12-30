/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, User, Calendar, Save, Loader2, 
  CheckCircle2, AlertCircle, Image as ImageIcon, Sparkles, Upload,
  AlertTriangle, X, Heart, MapPin, Briefcase, GraduationCap, Home, Plus, Trash2, Check,
  Sliders, ShieldCheck, Eye, RotateCcw, Mic, HeartHandshake
} from 'lucide-react';
import { taskApi, mediaApi, resolveMediaUrl, MbrMedia, API_BASE_URL, MEDIA_API_BASE_URL, isAudioMedia } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import StoryMateChatbotDrawer from '@/src/features/mbrAuthorPage/components/StoryMateChatbotDrawer';
import ImageCropModal from './ImageCropModal';
import MbrProfileDisplaySettingsPanel from './MbrProfileDisplaySettingsPanel';
import MbrVoiceTranslationPanel from './MbrVoiceTranslationPanel';
import MbrLegacyContactsPanel from './MbrLegacyContactsPanel';
import ProfilePageHeaderPanel from './ProfilePageHeaderPanel';
import ProfileNavigationMenu, { ProfileSubTab } from './ProfileNavigationMenu';
import { useMemberCredits } from '@/src/services/creditBalanceService';
import { useCoachMarks, CoachTourTriggerButton } from '@/src/features/coachMarks';


interface MbrProfileFeatureProps {
  isSandbox: boolean;
  onClickBack: (targetTab?: any) => void;
  onDirtyChange?: (dirty: boolean) => void;
  initialSubTab?: ProfileSubTab;
}




export default function MbrProfileFeature({ isSandbox, onClickBack, onDirtyChange, initialSubTab = 'profile' }: MbrProfileFeatureProps) {
  // --- SUB-TAB STATE ---
  const [activeSubTab, setActiveSubTab] = useState<ProfileSubTab>(initialSubTab);
  const [isSettingsDirty, setIsSettingsDirty] = useState(false);
  const { requestAutoTour } = useCoachMarks();

  useEffect(() => {
    return requestAutoTour('profile_tour', {
      delayMs: 900,
      blocked: activeSubTab !== 'profile'
    });
  }, [requestAutoTour, activeSubTab]);

  useEffect(() => {
    if (initialSubTab) {
      setActiveSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // --- STATE DEFINITIONS ---
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Member profile state
  const [mbrId, setMbrId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const { isExhausted: hasExhaustedCredits } = useMemberCredits(mbrId || undefined);
  const [formData, setFormData] = useState({
    mbrFirstName: '',
    mbrLastName: '',
    mbrMiddleName: '',
    mbrBirthDate: '',
    mbrDeathDate: '',
    mbrGenderCd: '',
    mbrRelationshipStatusCd: '',
    mbrLivesCityState: '',
    mbrFromCityState: '',
    mbrWorkAt: '',
    mbrStudiedAt: '',
    mbrEmailAddress: '',
    mbrIntroduction: '',
    mbrProfilePic: ''
  });

  // Local state for image upload preview (data URL)
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Unsaved changes tracking state
  const [initialData, setInitialData] = useState<{ formData: typeof formData; previewImage: string | null } | null>(null);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [pendingNav, setPendingNav] = useState<
    { type: 'subtab'; subTab: ProfileSubTab } | { type: 'app'; targetTab?: any } | { type: 'back' } | null
  >(null);
  const [savingBeforeLeave, setSavingBeforeLeave] = useState(false);
  const displaySettingsSaveRef = useRef<(() => Promise<boolean>) | null>(null);
  const [showStoryMate, setShowStoryMate] = useState(false);

  // Member Photo Gallery state
  const [galleryItems, setGalleryItems] = useState<MbrMedia[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [uploadingGalleryPhoto, setUploadingGalleryPhoto] = useState(false);
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null);
  const [deletingProfilePic, setDeletingProfilePic] = useState(false);

  // Listen for StoryMate AI text insertion updates
  useEffect(() => {
    const handleUpdateContent = (e: any) => {
      const detail = e.detail || {};
      const incoming = detail.content || detail.text;
      if (incoming) {
        setFormData((prev) => ({
          ...prev,
          mbrIntroduction: detail.mode === 'append' && prev.mbrIntroduction 
            ? `${prev.mbrIntroduction}\n\n${incoming}`.trim()
            : incoming
        }));
      }
    };
    window.addEventListener('update-story-editor-content', handleUpdateContent);
    return () => window.removeEventListener('update-story-editor-content', handleUpdateContent);
  }, []);

  // Compute dirty status (true if any field was changed from initial loaded state)
  const isProfileDirty = useMemo(() => {
    if (!initialData) return false;
    const norm = (v?: string | null) => (v ?? '').toString();
    return (
      norm(formData.mbrFirstName) !== norm(initialData.formData.mbrFirstName) ||
      norm(formData.mbrLastName) !== norm(initialData.formData.mbrLastName) ||
      norm(formData.mbrMiddleName) !== norm(initialData.formData.mbrMiddleName) ||
      norm(formData.mbrBirthDate) !== norm(initialData.formData.mbrBirthDate) ||
      norm(formData.mbrDeathDate) !== norm(initialData.formData.mbrDeathDate) ||
      norm(formData.mbrGenderCd) !== norm(initialData.formData.mbrGenderCd) ||
      norm(formData.mbrRelationshipStatusCd) !== norm(initialData.formData.mbrRelationshipStatusCd) ||
      norm(formData.mbrLivesCityState) !== norm(initialData.formData.mbrLivesCityState) ||
      norm(formData.mbrFromCityState) !== norm(initialData.formData.mbrFromCityState) ||
      norm(formData.mbrWorkAt) !== norm(initialData.formData.mbrWorkAt) ||
      norm(formData.mbrStudiedAt) !== norm(initialData.formData.mbrStudiedAt) ||
      norm(formData.mbrEmailAddress) !== norm(initialData.formData.mbrEmailAddress) ||
      norm(formData.mbrIntroduction) !== norm(initialData.formData.mbrIntroduction) ||
      norm(formData.mbrProfilePic) !== norm(initialData.formData.mbrProfilePic) ||
      norm(previewImage) !== norm(initialData.previewImage)
    );
  }, [formData, previewImage, initialData]);

  const isDirty = isProfileDirty || isSettingsDirty;

  // Notify parent component of dirty state changes
  useEffect(() => {
    if (onDirtyChange) {
      onDirtyChange(isDirty);
    }
  }, [isDirty, onDirtyChange]);

  // Browser level protection (beforeunload prompt when reloading/closing tab)
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [isDirty]);

  // --- DATA LOADING (useEffect) ---
  useEffect(() => {
    loadMemberProfile();
  }, [isSandbox]);

  const loadMemberProfile = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    const userStr = sessionStorage.getItem('user');
    if (!userStr) {
      setError("No logged-in user session found. Please logon first.");
      setLoading(false);
      return;
    }

    try {
      const u = JSON.parse(userStr);
      setUserId(u.user_id);

      if (isSandbox) {
        // --- SANDBOX MODE ---
        const savedMbr = sessionStorage.getItem('sandbox_mbr');
        if (savedMbr) {
          const mbr = JSON.parse(savedMbr);
          setMbrId(mbr.mbrId);
          setFormData(mbr);
          setPreviewImage(mbr.mbrProfilePic);
          setInitialData({ formData: mbr, previewImage: mbr.mbrProfilePic });
        } else {
          // Initialize default Eleanor Hartwell template for sandbox
          const defaultMbr = {
            mbrFirstName: 'Eleanor',
            mbrLastName: 'Hartwell',
            mbrMiddleName: 'Ruth',
            mbrBirthDate: '1961-10-14',
            mbrDeathDate: '',
            mbrGenderCd: 'Female',
            mbrRelationshipStatusCd: 'Married',
            mbrLivesCityState: 'Coos Bay, Oregon',
            mbrFromCityState: 'Seattle, Washington',
            mbrWorkAt: 'Coos Bay Public Library',
            mbrStudiedAt: 'University of Washington',
            mbrEmailAddress: 'eleanor.hartwell@example.com',
            mbrIntroduction: 'Eleanor Hartwell was born in the coastal town of Coos Bay, Oregon...',
            mbrProfilePic: '/assets/avatars/default_avatar_female_1.jpg'
          };
          sessionStorage.setItem('sandbox_mbr', JSON.stringify({ ...defaultMbr, mbrId: 'sandbox-id-eleanor' }));
          setMbrId('sandbox-id-eleanor');
          setFormData(defaultMbr);
          setPreviewImage(defaultMbr.mbrProfilePic);
          setInitialData({ formData: defaultMbr, previewImage: defaultMbr.mbrProfilePic });
        }
      } else {
        // --- LIVE DATABASE MODE ---
        try {
          const mbr = await taskApi.getMemberByUserId(u.user_id);
          if (mbr) {
            setMbrId(mbr.mbrId);
            const resolvedPic = resolveMediaUrl(mbr.mbrProfilePic || '');
            const loadedForm = {
              mbrFirstName: mbr.mbrFirstName || '',
              mbrLastName: mbr.mbrLastName || '',
              mbrMiddleName: mbr.mbrMiddleName || '',
              mbrBirthDate: mbr.mbrBirthDate || '',
              mbrDeathDate: mbr.mbrDeathDate || '',
              mbrGenderCd: mbr.mbrGenderCd || '',
              mbrRelationshipStatusCd: mbr.mbrRelationshipStatusCd || '',
              mbrLivesCityState: mbr.mbrLivesCityState || '',
              mbrFromCityState: mbr.mbrFromCityState || '',
              mbrWorkAt: mbr.mbrWorkAt || '',
              mbrStudiedAt: mbr.mbrStudiedAt || '',
              mbrEmailAddress: mbr.mbrEmailAddress || '',
              mbrIntroduction: mbr.mbrIntroduction || '',
              mbrProfilePic: resolvedPic
            };
            setFormData(loadedForm);
            // If the saved profile picture is stored locally for session
            const cachedPic = sessionStorage.getItem(`session_pic_${mbr.mbrId}`);
            const finalPreview = resolveMediaUrl(cachedPic) || resolvedPic || '';
            setPreviewImage(finalPreview);
            setInitialData({ formData: loadedForm, previewImage: finalPreview });
          }
        } catch (err: any) {
          if (err.message.includes('404') || err.message.includes('not found')) {
            console.log("No member profile found, initializing creation draft");
            const emailPrefix = u.email ? u.email.split('@')[0] : 'mark.sowiak';
            const names = emailPrefix.split('.');
            const draftForm = {
              mbrFirstName: names[0] ? names[0].charAt(0).toUpperCase() + names[0].slice(1) : 'Mark',
              mbrLastName: names[1] ? names[1].charAt(0).toUpperCase() + names[1].slice(1) : 'Sowiak',
              mbrMiddleName: '',
              mbrBirthDate: '1990-01-01',
              mbrDeathDate: '',
              mbrGenderCd: 'Male',
              mbrRelationshipStatusCd: '',
              mbrLivesCityState: '',
              mbrFromCityState: '',
              mbrWorkAt: '',
              mbrStudiedAt: '',
              mbrEmailAddress: u.email || '',
              mbrIntroduction: 'Co-authored narrative story biography workspace.',
              mbrProfilePic: ''
            };
            setFormData(draftForm);
            setInitialData({ formData: draftForm, previewImage: '' });
          } else {
            throw err;
          }
        }
      }
    } catch (err: any) {
      console.error("Error loading member profile:", err);
      setError(`Failed to retrieve member profile: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // --- FORM SUBMISSION ---
  const performSaveProfile = async (): Promise<boolean> => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    // Form validation
    if (!formData.mbrFirstName.trim() || !formData.mbrLastName.trim()) {
      setError("First Name and Last Name are required.");
      setSaving(false);
      return;
    }

    try {
      const payload: any = {
        mbrFirstName: formData.mbrFirstName.trim(),
        mbrLastName: formData.mbrLastName.trim(),
        mbrMiddleName: formData.mbrMiddleName.trim() || null,
        mbrBirthDate: formData.mbrBirthDate || null,
        mbrDeathDate: formData.mbrDeathDate || null,
        mbrGenderCd: formData.mbrGenderCd || null,
        mbrRelationshipStatusCd: formData.mbrRelationshipStatusCd.trim() || null,
        mbrLivesCityState: formData.mbrLivesCityState.trim() || null,
        mbrFromCityState: formData.mbrFromCityState.trim() || null,
        mbrWorkAt: formData.mbrWorkAt.trim() || null,
        mbrStudiedAt: formData.mbrStudiedAt.trim() || null,
        mbrEmailAddress: formData.mbrEmailAddress.trim() || null,
        mbrIntroduction: formData.mbrIntroduction.trim() || null,
        mbrProfilePic: formData.mbrProfilePic.trim() || null,
        user_id: userId
      };

      if (isSandbox) {
        // Save sandbox state
        const updatedMbr = { ...payload, mbrId: mbrId || 'sandbox-id-eleanor' };
        sessionStorage.setItem('sandbox_mbr', JSON.stringify(updatedMbr));
        
        // Update public stories feed list avatar
        const updatedStories = sessionStorage.getItem('sandbox_stories');
        if (updatedStories) {
          const stories = JSON.parse(updatedStories);
          const idx = stories.findIndex((s: any) => s.id === 'm1');
          if (idx !== -1) {
            stories[idx].name = `${payload.mbrFirstName} ${payload.mbrLastName}`;
            stories[idx].avatarUrl = payload.mbrProfilePic;
            stories[idx].excerpt = payload.mbrIntroduction ? payload.mbrIntroduction.substring(0, 150) + "..." : "";
            sessionStorage.setItem('sandbox_stories', JSON.stringify(stories));
          }
        }

        setSuccess("Sandbox member profile updated successfully!");
        setMbrId(updatedMbr.mbrId);
        const savedSnapshot = { ...formData };
        setInitialData({ formData: savedSnapshot, previewImage: previewImage });
      } else {
        // Save live database
        if (mbrId) {
          // UPDATE
          const res = await taskApi.updateMember(mbrId, payload);
          setSuccess("Member profile updated successfully!");
          if (res.mbrId && payload.mbrProfilePic) {
            sessionStorage.setItem(`session_pic_${res.mbrId}`, payload.mbrProfilePic);
          }
          // Update current stored member in session
          try {
            const currentStored = sessionStorage.getItem('sb_current_mbr');
            if (currentStored) {
              const parsed = JSON.parse(currentStored);
              sessionStorage.setItem('sb_current_mbr', JSON.stringify({ ...parsed, ...payload, mbrId: res.mbrId || mbrId }));
            }
          } catch (e) {
            console.warn('Could not update session member object:', e);
          }
          const savedSnapshot = { ...formData };
          setInitialData({ formData: savedSnapshot, previewImage: previewImage });
        } else {
          // CREATE
          // We call taskApi to create member record using FastAPI POST /mbrs
          const response = await fetch(`${API_BASE_URL}/mbrs`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
            },
            body: JSON.stringify(payload),
          });
          if (!response.ok) {
            const data = await response.json();
            throw new Error(data.detail || "Failed to create member profile.");
          }
          const res = await response.json();
          setMbrId(res.mbrId);
          setSuccess("Member profile created successfully!");
          if (res.mbrId && payload.mbrProfilePic) {
            sessionStorage.setItem(`session_pic_${res.mbrId}`, payload.mbrProfilePic);
          }
          try {
            sessionStorage.setItem('sb_current_mbr', JSON.stringify({ ...payload, mbrId: res.mbrId }));
          } catch (e) {
            console.warn('Could not set session member object:', e);
          }
          const savedSnapshot = { ...formData };
          setInitialData({ formData: savedSnapshot, previewImage: previewImage });
        }
      }

      setShowStoryMate(false);
      if (onDirtyChange) {
        onDirtyChange(false);
      }
      return true;
    } catch (err: any) {
      console.error("Error saving member profile:", err);
      setError(`Failed to save changes: ${err.message}`);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const ok = await performSaveProfile();
    if (ok) {
      setTimeout(() => {
        onClickBack();
      }, 0);
    }
  };

  // State for image crop modal & upload status
  const [uploadingImage, setUploadingImage] = useState(false);
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string>('');
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);

  // --- IMAGE CROP & UPLOAD TO CLOUD STORAGE ---
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type is a valid display image (.jpg, .jpeg, .png, .gif, .webp, .svg)
    const validMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    const validExtensions = /\.(jpg|jpeg|png|gif|webp|svg)$/i;

    if (!validMimeTypes.includes(file.type) && !validExtensions.test(file.name)) {
      setError("Invalid file type. Please select a valid image file (.png, .jpg, .jpeg, .webp, .gif, .svg).");
      e.target.value = '';
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("Please choose an image file under 20MB.");
      e.target.value = '';
      return;
    }

    setError(null);
    setSuccess(null);

    // Open Crop Modal with selected local image
    const rawUrl = URL.createObjectURL(file);
    setPendingUploadFile(file);
    setCropImageSrc(rawUrl);
    setCropModalOpen(true);

    e.target.value = '';
  };

  // Perform Cloud Storage Upload after Crop
  const handleCropComplete = async (croppedBlob: Blob, croppedDataUrl: string) => {
    setCropModalOpen(false);
    setUploadingImage(true);

    const originalName = pendingUploadFile?.name || 'profile.jpg';
    const croppedFile = new File([croppedBlob], originalName, { type: 'image/jpeg' });

    try {
      // Determine member ID or generate a draft ID
      let targetMbrId = mbrId;
      if (!targetMbrId) {
        targetMbrId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `mbr-${Date.now()}`;
        setMbrId(targetMbrId);
      }

      // Required Cloud Storage folder path: /member/{mbrId}/profile/{filename}
      const cleanFileName = croppedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const destinationPath = `member/${targetMbrId}/profile/${cleanFileName}`;

      // Perform upload to Google Cloud Storage via sb-api-media
      const uploadRes = await mediaApi.uploadMedia(croppedFile, destinationPath);

      const mediaBase = MEDIA_API_BASE_URL;
      const rawUrl = uploadRes.data?.name ? `${mediaBase}/media/read/${uploadRes.data.name}` : `${mediaBase}/media/read/${destinationPath}`;
      const storageUrl = resolveMediaUrl(rawUrl);

      // Refresh picture in display window and form state
      setFormData((prev) => ({ ...prev, mbrProfilePic: storageUrl }));
      setPreviewImage(storageUrl);
      setSuccess("Cropped profile picture uploaded successfully.");
    } catch (err: any) {
      console.error("Error uploading cropped image to cloud storage:", err);
      // Fallback to cropped Data URL preview if media service unreachable
      setPreviewImage(croppedDataUrl);
      setFormData((prev) => ({ ...prev, mbrProfilePic: croppedDataUrl }));
      setSuccess("Cropped profile picture updated locally.");
    } finally {
      if (cropImageSrc) {
        URL.revokeObjectURL(cropImageSrc);
      }
      setCropImageSrc('');
      setPendingUploadFile(null);
      setUploadingImage(false);
    }
  };

  const handleCropCancel = () => {
    setCropModalOpen(false);
    if (cropImageSrc) {
      URL.revokeObjectURL(cropImageSrc);
    }
    setCropImageSrc('');
    setPendingUploadFile(null);
  };

  // Load Member Photo Gallery from mbrMedia table
  const loadMemberGallery = async (targetMbrId: string) => {
    if (!targetMbrId || isSandbox) return;
    setLoadingGallery(true);
    try {
      const mediaList = await taskApi.getMemberMedia(targetMbrId, { excludeAudio: true });
      // Filter gallery photos (mbrMediaCategoryCd === 'Profile' or general category), strictly excluding audio
      const profileMedia = mediaList.filter(
        item => !isAudioMedia(item) && (!item.mbrMediaCategoryCd || item.mbrMediaCategoryCd === 'Profile')
      );
      setGalleryItems(profileMedia);
    } catch (err) {
      console.error("Error loading member gallery photos:", err);
    } finally {
      setLoadingGallery(false);
    }
  };

  useEffect(() => {
    if (mbrId && !isSandbox) {
      loadMemberGallery(mbrId);
    }
  }, [mbrId, isSandbox]);

  // Upload and save photo to Member Gallery
  const handleAddGalleryPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (galleryItems.length >= 20) {
      setError("Maximum limit of 20 member gallery photos reached. Please delete an existing photo before adding a new one.");
      e.target.value = '';
      return;
    }

    const validMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    const validExtensions = /\.(jpg|jpeg|png|gif|webp|svg)$/i;

    if (!validMimeTypes.includes(file.type) && !validExtensions.test(file.name)) {
      setError("Invalid file type. Please select a valid image file.");
      e.target.value = '';
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("Please choose an image file under 20MB.");
      e.target.value = '';
      return;
    }

    setUploadingGalleryPhoto(true);
    setError(null);

    try {
      let targetMbrId = mbrId;
      if (!targetMbrId) {
        targetMbrId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `mbr-${Date.now()}`;
        setMbrId(targetMbrId);
      }

      // Required Cloud Storage folder path: member/{mbrId}/profile/gallery/{filename}
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const destinationPath = `member/${targetMbrId}/profile/gallery/${cleanFileName}`;

      // Upload file to Google Cloud Storage
      const uploadRes = await mediaApi.uploadMedia(file, destinationPath);
      const mediaBase = MEDIA_API_BASE_URL;
      const rawUrl = uploadRes.data?.name ? `${mediaBase}/media/read/${uploadRes.data.name}` : `${mediaBase}/media/read/${destinationPath}`;
      const storageUrl = resolveMediaUrl(rawUrl);

      if (!isSandbox) {
        // Create database record in mbrMedia table
        const newMediaRecord = await taskApi.createMemberMedia({
          mbrId: targetMbrId,
          mbrMediaPath: storageUrl,
          mbrMediaOriginalFilename: file.name,
          mbrMediaMimeType: file.type,
          mbrMediaCategoryCd: 'Profile',
          mbrMediaDescription: ''
        });

        setGalleryItems((prev) => [newMediaRecord, ...prev]);
      } else {
        const mockItem: MbrMedia = {
          mbrMediaId: `gallery-mock-${Date.now()}`,
          mbrId: targetMbrId,
          mbrMediaPath: storageUrl,
          mbrMediaOriginalFilename: file.name,
          mbrMediaMimeType: file.type,
          mbrMediaCategoryCd: 'Profile',
          mbrMediaCreatedAt: new Date().toISOString()
        };
        setGalleryItems((prev) => [mockItem, ...prev]);
      }

      // Gallery photo added and saved to mbrMedia table
      setSuccess("Gallery photo uploaded and saved successfully.");
    } catch (err: any) {
      console.error("Error adding gallery photo:", err);
      setError(`Failed to upload gallery photo: ${err.message || 'Unknown error'}`);
    } finally {
      setUploadingGalleryPhoto(false);
      e.target.value = '';
    }
  };

  // Delete photo from Member Gallery
  const handleDeleteGalleryPhoto = async (mbrMediaId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    if (!mbrMediaId) return;

    setDeletingMediaId(mbrMediaId);
    try {
      if (!isSandbox && !mbrMediaId.startsWith('gallery-mock-')) {
        await taskApi.deleteMemberMedia(mbrMediaId);
      }
      setGalleryItems((prev) => prev.filter((item) => item.mbrMediaId !== mbrMediaId));
      setSuccess("Gallery photo deleted.");
    } catch (err: any) {
      console.error("Error deleting gallery photo:", err);
      setError(`Failed to delete photo: ${err.message || 'Unknown error'}`);
    } finally {
      setDeletingMediaId(null);
    }
  };

  // Delete Profile Picture (Avatar)
  const handleDeleteProfilePicture = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    setDeletingProfilePic(true);
    setError(null);
    setSuccess(null);

    try {
      setPreviewImage(null);
      setFormData((prev) => ({ ...prev, mbrProfilePic: '' }));

      if (mbrId) {
        sessionStorage.removeItem(`session_pic_${mbrId}`);
      }

      if (isSandbox) {
        const saved = sessionStorage.getItem('sandbox_mbr');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            sessionStorage.setItem('sandbox_mbr', JSON.stringify({ ...parsed, mbrProfilePic: '' }));
          } catch {}
        }
      } else if (mbrId) {
        await taskApi.updateMember(mbrId, { ...formData, mbrProfilePic: '' });
      }

      try {
        const currentStored = sessionStorage.getItem('sb_current_mbr');
        if (currentStored) {
          const parsed = JSON.parse(currentStored);
          sessionStorage.setItem('sb_current_mbr', JSON.stringify({ ...parsed, mbrProfilePic: '' }));
        }
      } catch (err) {
        console.warn('Could not update session member object:', err);
      }

      if (initialData) {
        setInitialData({
          ...initialData,
          formData: { ...initialData.formData, mbrProfilePic: '' },
          previewImage: null
        });
      }

      setSuccess("Profile picture removed successfully.");
    } catch (err: any) {
      console.error("Error removing profile picture:", err);
      setError(`Failed to remove profile picture: ${err.message || 'Unknown error'}`);
    } finally {
      setDeletingProfilePic(false);
    }
  };

  // Select photo from Member Gallery
  const handleSelectGalleryPhoto = (_url: string) => {
    // Gallery photos remain in gallery without mutating primary profile avatar
  };

  // Handler for explicit Cancel button: directly reverts changes and leaves without popup prompt
  const handleExplicitCancel = () => {
    if (initialData) {
      setFormData(initialData.formData);
      setPreviewImage(initialData.previewImage);
    }
    if (onDirtyChange) {
      onDirtyChange(false);
    }
    setTimeout(() => {
      onClickBack();
    }, 0);
  };

  // Execute pending navigation after save or discard
  const executePendingNav = (nav: typeof pendingNav) => {
    setPendingNav(null);
    if (!nav || nav.type === 'back') {
      setTimeout(() => onClickBack(), 0);
      return;
    }
    if (nav.type === 'subtab') {
      setActiveSubTab(nav.subTab);
      return;
    }
    if (nav.type === 'app') {
      setTimeout(() => onClickBack(nav.targetTab), 0);
    }
  };

  // Listen for app-level navigation attempts while profile/settings have unsaved edits
  useEffect(() => {
    const onAttemptNav = (e: Event) => {
      const detail = (e as CustomEvent<{ targetTab?: any }>).detail;
      setPendingNav({ type: 'app', targetTab: detail?.targetTab });
      setShowDiscardModal(true);
    };
    window.addEventListener('attempt-profile-navigation', onAttemptNav);
    return () => window.removeEventListener('attempt-profile-navigation', onAttemptNav);
  }, []);

  // Guard switching between Profile sub-tabs when edits are unsaved
  const handleSelectSubTab = (nextTab: ProfileSubTab) => {
    if (nextTab === activeSubTab) return;
    if (isDirty) {
      setPendingNav({ type: 'subtab', subTab: nextTab });
      setShowDiscardModal(true);
    } else {
      setActiveSubTab(nextTab);
    }
  };

  // Navigation guard helper for top back button
  const handleAttemptBack = () => {
    if (isDirty) {
      setPendingNav({ type: 'back' });
      setShowDiscardModal(true);
    } else {
      onClickBack();
    }
  };

  const handleConfirmDiscard = () => {
    const target = pendingNav;
    setShowDiscardModal(false);
    if (initialData) {
      setFormData(initialData.formData);
      setPreviewImage(initialData.previewImage);
    }
    setIsSettingsDirty(false);
    if (onDirtyChange) {
      onDirtyChange(false);
    }
    executePendingNav(target);
  };

  const handleSaveAndContinue = async () => {
    const target = pendingNav;
    setSavingBeforeLeave(true);
    try {
      let ok = true;
      if (isProfileDirty) {
        ok = await performSaveProfile();
      }
      if (ok && isSettingsDirty && displaySettingsSaveRef.current) {
        ok = await displaySettingsSaveRef.current();
      }
      if (ok) {
        setShowDiscardModal(false);
        setIsSettingsDirty(false);
        if (onDirtyChange) {
          onDirtyChange(false);
        }
        executePendingNav(target);
      } else {
        setShowDiscardModal(false);
        setPendingNav(null);
      }
    } finally {
      setSavingBeforeLeave(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full min-h-[50vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
          <p className="text-xs text-slate-400 font-serif">Retrieving member profile record...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full relative space-y-4 lg:space-y-0">
      {/* Mobile Sticky Profile Navigation Menu (pinned to bottom edge of top header) */}
      <ProfileNavigationMenu
        variant="mobile"
        activeSubTab={activeSubTab}
        onSelectTab={handleSelectSubTab}
        isProfileDirty={isProfileDirty}
        isSettingsDirty={isSettingsDirty}
      />

      <AdminComponentTag name="MbrProfileFeature.tsx" />
      
      {/* --- UNSAVED CHANGES CONFIRMATION MODAL --- */}
      <AnimatePresence>
        {showDiscardModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl space-y-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 shadow-xs">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <button
                  type="button"
                  onClick={() => setShowDiscardModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="font-serif font-bold text-lg text-slate-900 dark:text-white">Unsaved Profile Changes</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-serif leading-relaxed">
                  You have unsaved changes on your profile. Would you like to save your changes before leaving, or discard them?
                </p>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={savingBeforeLeave}
                  onClick={() => {
                    setShowDiscardModal(false);
                    setPendingNav(null);
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold font-sans transition-all cursor-pointer disabled:opacity-50"
                >
                  Keep Editing
                </button>
                <button
                  type="button"
                  disabled={savingBeforeLeave}
                  onClick={handleConfirmDiscard}
                  className="w-full sm:w-auto px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold font-sans transition-all cursor-pointer shadow-xs disabled:opacity-50"
                >
                  Discard Changes
                </button>
                <button
                  type="button"
                  disabled={savingBeforeLeave}
                  onClick={handleSaveAndContinue}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold font-sans transition-all cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {savingBeforeLeave ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- TWO-COLUMN GRID LAYOUT --- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6 lg:gap-8 max-w-7xl w-full mx-auto items-start">
        
        {/* LEFT COLUMN: BRAND HEADER & NAVIGATION MENU (Desktop only, sticky on scroll) */}
        <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20 lg:self-start space-y-2.5 sm:space-y-4 lg:space-y-6">
          <ProfilePageHeaderPanel />

          <div className="hidden lg:block" data-coach-mark="profile-nav">
            <ProfileNavigationMenu
              variant="desktop"
              activeSubTab={activeSubTab}
              onSelectTab={handleSelectSubTab}
              isProfileDirty={isProfileDirty}
              isSettingsDirty={isSettingsDirty}
            />
          </div>

          {/* Quick Context / Privacy Info Card */}
          <div className="hidden lg:block bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 space-y-2.5 shadow-xs">
            <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h4 className="text-xs font-bold font-serif">Display & Privacy Guidance</h4>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif leading-relaxed">
              Use <strong>My Profile</strong> to maintain your life details, locations, education, and photo gallery.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif leading-relaxed">
              Use <strong>My Profile Display Settings</strong> to toggle whether individual attributes are displayed on public and shared member views.
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif leading-relaxed">
              Use <strong>My Voice Translation</strong> to record a sample script and clone your own voice with Google Cloud Vertex AI for story narration.
            </p>
          </div>
        </aside>

        {/* RIGHT COLUMN: MAIN CONTENT AREA & HEADER */}
        <main className="lg:col-span-8 xl:col-span-9 min-w-0">
          
          {/* Header Section matching ConnectionHeader */}
          <div className="relative mb-4 sm:mb-6 lg:mb-8 pb-4 sm:pb-6 border-b border-slate-200 dark:border-slate-800">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-600/20 text-white">
                    {activeSubTab === 'profile' ? (
                      <User className="w-5 h-5" />
                    ) : activeSubTab === 'display-settings' ? (
                      <Sliders className="w-5 h-5" />
                    ) : activeSubTab === 'legacy-contacts' ? (
                      <HeartHandshake className="w-5 h-5" />
                    ) : (
                      <Mic className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold font-serif text-slate-900 dark:text-white tracking-tight">
                      {activeSubTab === 'profile'
                        ? 'My Profile'
                        : activeSubTab === 'display-settings'
                        ? 'My Profile Display Settings'
                        : activeSubTab === 'legacy-contacts'
                        ? 'My Legacy Contacts'
                        : 'My Voice Translation'}
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {activeSubTab === 'profile' 
                        ? 'Your story starts here with knowing your basic demographics and personal introduction.'
                        : activeSubTab === 'display-settings'
                        ? 'Control which attributes and sections of your member profile are visible to visitors and community members.'
                        : activeSubTab === 'legacy-contacts'
                        ? 'Designate and manage trusted memorial contacts and custodians to preserve your life stories.'
                        : 'Record a guided calibration script so Google Cloud Vertex AI can narrate your stories in your own personal voice.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Global Top Action Buttons & Page Tour */}
              <div className="flex items-center gap-2.5 flex-wrap">
                <CoachTourTriggerButton tourId="profile_tour" label="Profile Tour" />
                {activeSubTab === 'profile' && isProfileDirty && (
                  <>
                    <button
                      type="button"
                      onClick={() => void performSaveProfile()}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span>{saving ? 'Saving...' : 'Save Profile'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleExplicitCancel}
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Discard Changes</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Notifications / Feedback Alerts */}
            <AnimatePresence>
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mt-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center gap-3 shadow-xs"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="text-sm font-medium">{success}</span>
                </motion.div>
              )}

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="mt-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-center gap-3 shadow-xs"
                >
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
                  <span className="text-sm font-medium">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* TAB 1: MY PROFILE FORM */}
          {activeSubTab === 'profile' && (
            <div>
              {/* --- PROFILE FORM CONTAINER --- */}
              <div className="space-y-8">
                
                {/* PROFILE PICTURE PANEL */}
                <div data-coach-mark="profile-photo-gallery" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-white">Profile Picture & Gallery</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif">Manage your avatar and member photo portfolio.</p>
                    </div>
                  </div>

                  <div className="flex flex-col md:flex-row items-center gap-8">
                    {/* Avatar Preview & Upload Button */}
                    <div className="flex flex-col items-center gap-3 shrink-0">
                      <div className="w-28 h-28 rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 shadow-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center relative group">
                        {previewImage ? (
                          <>
                            <img 
                              src={previewImage} 
                              alt="Profile Preview" 
                              className="w-full h-full object-cover" 
                            />
                            {!uploadingImage && (
                              <button
                                type="button"
                                onClick={handleDeleteProfilePicture}
                                disabled={deletingProfilePic}
                                className="absolute top-1.5 right-1.5 w-7 h-7 rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-md transition-all cursor-pointer z-10 hover:scale-105 active:scale-95"
                                title="Delete profile picture"
                                aria-label="Delete profile picture"
                              >
                                {deletingProfilePic ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </>
                        ) : (
                          <User className="w-12 h-12 text-slate-400 dark:text-slate-500" />
                        )}

                        {uploadingImage && (
                          <div className="absolute inset-0 bg-slate-900/70 flex flex-col items-center justify-center text-white gap-1.5 z-10">
                            <Loader2 className="w-6 h-6 animate-spin text-blue-400" />
                            <span className="text-[9px] font-bold">Uploading...</span>
                          </div>
                        )}
                      </div>
                      
                      <label 
                        htmlFor="avatar-upload" 
                        className={`inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-sm transition-all duration-150 ${
                          uploadingImage ? 'opacity-50 pointer-events-none' : 'hover:scale-[1.02] active:scale-[0.98]'
                        }`}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                      </label>
                      
                      <input 
                        id="avatar-upload"
                        type="file"
                        accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                        onChange={handleImageChange}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </div>

                    {/* Member Photo Gallery Section */}
                    <div className="flex-grow space-y-2.5 w-full">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Member Photo Gallery</span>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif leading-relaxed">Add photos that will be displayed as part of your Member Profile.</p>
                        </div>

                        {/* Add Photo Button with (count/20) indicator */}
                        <label 
                          htmlFor="gallery-photo-upload" 
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                            galleryItems.length >= 20 
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700 cursor-not-allowed'
                              : uploadingGalleryPhoto 
                                ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 opacity-50 pointer-events-none' 
                                : 'bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 cursor-pointer hover:scale-[1.02] active:scale-[0.98]'
                          }`}
                          title={galleryItems.length >= 20 ? 'Maximum 20 photos reached' : 'Add Photo to Gallery'}
                        >
                          {uploadingGalleryPhoto ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                              <span>Adding...</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Photo ({galleryItems.length}/20)</span>
                            </>
                          )}
                        </label>
                        <input 
                          id="gallery-photo-upload"
                          type="file"
                          accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                          onChange={handleAddGalleryPhoto}
                          disabled={uploadingGalleryPhoto || galleryItems.length >= 20}
                          className="hidden"
                        />
                      </div>

                      {/* Vertical Scrollable Container for Gallery Thumbnails */}
                      <div className="max-h-[195px] overflow-y-auto pr-2 space-y-2 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 bg-slate-50/50 dark:bg-slate-800/40 shadow-inner min-h-[120px]">
                        {loadingGallery ? (
                          <div className="flex items-center justify-center h-24 text-slate-400 gap-2 text-xs font-serif">
                            <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                            <span>Loading gallery photos...</span>
                          </div>
                        ) : galleryItems.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-6 text-center text-slate-400 gap-1.5">
                            <ImageIcon className="w-8 h-8 opacity-40 text-slate-400" />
                            <p className="text-xs font-serif text-slate-500 dark:text-slate-400">No profile gallery photos saved yet.</p>
                            <p className="text-[10px] text-slate-400 font-sans">Click "Add Photo" above to upload photos to your gallery.</p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                            {galleryItems.map((item) => {
                              const itemUrl = resolveMediaUrl(item.mbrMediaPath);
                              const isDeleting = deletingMediaId === item.mbrMediaId;

                              return (
                                <div 
                                  key={item.mbrMediaId}
                                  className="group relative aspect-square rounded-2xl overflow-hidden border p-1 bg-white dark:bg-slate-800 transition-all border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 shadow-xs"
                                  title={item.mbrMediaOriginalFilename || 'Member Gallery Photo'}
                                >
                                  <img 
                                    src={itemUrl} 
                                    alt={item.mbrMediaOriginalFilename || 'Gallery Thumbnail'} 
                                    className="w-full h-full object-cover rounded-xl" 
                                  />

                                  {/* Delete Photo Button */}
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteGalleryPhoto(item.mbrMediaId, e)}
                                    disabled={isDeleting}
                                    className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-lg bg-rose-600/90 hover:bg-rose-700 text-white flex items-center justify-center shadow-xs cursor-pointer z-10 transition-transform hover:scale-105 active:scale-95"
                                    title="Delete photo from gallery"
                                    aria-label="Delete photo from gallery"
                                  >
                                    {isDeleting ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <Trash2 className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* DEMOGRAPHIC NAMES SECTION */}
                <div data-coach-mark="profile-demographics" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-white">Demographics</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif">Basic identification, birth date, and relationship info.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">First Name *</label>
                      <input 
                        type="text" 
                        value={formData.mbrFirstName}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrFirstName: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-all"
                        required
                      />
                    </div>
            
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Middle Name</label>
                      <input 
                        type="text" 
                        value={formData.mbrMiddleName}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrMiddleName: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Last Name *</label>
                      <input 
                        type="text" 
                        value={formData.mbrLastName}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrLastName: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Birth Date</label>
                      <input 
                        type="date" 
                        value={formData.mbrBirthDate}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrBirthDate: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Gender Classification</label>
                      <select 
                        value={formData.mbrGenderCd}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrGenderCd: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3 py-2.5 text-slate-800 dark:text-slate-100 transition-all"
                      >
                        <option value="">-- Choose Gender --</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Rather not say">Rather not say</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Relationship Status</label>
                      <select 
                        value={formData.mbrRelationshipStatusCd}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrRelationshipStatusCd: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3 py-2.5 text-slate-800 dark:text-slate-100 transition-all"
                      >
                        <option value="">-- Choose Relationship Status --</option>
                        <option value="Single">Single</option>
                        <option value="In a relationship">In a relationship</option>
                        <option value="Engaged">Engaged</option>
                        <option value="Married">Married</option>
                        <option value="Separated">Separated</option>
                        <option value="Divorced">Divorced</option>
                        <option value="Widowed">Widowed</option>
                        <option value="Rather not say">Rather not say</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* PERSONAL BACKGROUND & PLACES */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-white">Background & Places</h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif">Locations, work history, school, and contact details.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Lives In (City, State)</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Coos Bay, Oregon"
                        value={formData.mbrLivesCityState}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrLivesCityState: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">From / Hometown (City, State)</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Seattle, Washington"
                        value={formData.mbrFromCityState}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrFromCityState: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Works At (Company / Organization)</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Coos Bay Library"
                        value={formData.mbrWorkAt}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrWorkAt: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Studied At (School / University)</label>
                      <input 
                        type="text" 
                        placeholder="e.g. University of Washington"
                        value={formData.mbrStudiedAt}
                        onChange={(e) => setFormData((prev) => ({ ...prev, mbrStudiedAt: e.target.value }))}
                        className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-xl px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-all"
                      />
                    </div>
                  </div>
                </div>

                {/* LONG FORM BIOGRAPHY / CONTEXT */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600 dark:text-blue-400">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-white">Introduction</h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-serif">This Personal Introduction will be made visible to others per your Privacy settings. Provide a brief introduction about yourself.</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!showStoryMate) {
                          setShowStoryMate(true);
                          window.setTimeout(() => {
                            window.dispatchEvent(new CustomEvent('open-storymate-chatbot'));
                          }, 50);
                        } else {
                          window.dispatchEvent(new CustomEvent('open-storymate-chatbot'));
                        }
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 border border-amber-200/80 dark:border-amber-800 text-amber-800 dark:text-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                      title="StoryMate AI Assistant for Profile Introduction"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>StoryMate AI</span>
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono block">Introduction / Biography / Co-authored Story Context</label>
                    <textarea 
                      rows={6}
                      placeholder="Write a brief paragraph that introduces yourself to others. Use your StoryMate to help or author it yourself."
                      value={formData.mbrIntroduction}
                      onFocus={() => setShowStoryMate(true)}
                      onClick={() => setShowStoryMate(true)}
                      onChange={(e) => setFormData((prev) => ({ ...prev, mbrIntroduction: e.target.value }))}
                      className="w-full text-xs font-serif bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none rounded-2xl px-3.5 py-3 text-slate-800 dark:text-slate-100 placeholder-slate-400 transition-all resize-y leading-relaxed"
                    />
                  </div>
                </div>

                {/* --- BOTTOM ACTION BUTTONS --- */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={handleExplicitCancel}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={saving || !isProfileDirty}
                    className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold font-sans transition-all ${
                      isProfileDirty && !saving
                        ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30 active:scale-98 cursor-pointer'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none opacity-65'
                    }`}
                    title={!isProfileDirty ? "Make an edit to enable saving" : "Save changes to your member profile"}
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving Changes...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Save Profile</span>
                      </>
                    )}
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* TAB 2: PROFILE DISPLAY SETTINGS */}
          {activeSubTab === 'display-settings' && (
            <MbrProfileDisplaySettingsPanel
              isSandbox={isSandbox}
              mbrId={mbrId}
              onDirtyChange={setIsSettingsDirty}
              saveHandlerRef={displaySettingsSaveRef}
              onCancel={() => {
                setIsSettingsDirty(false);
                if (onDirtyChange) {
                  onDirtyChange(false);
                }
                setTimeout(() => {
                  onClickBack();
                }, 0);
              }}
            />
          )}

          {/* TAB 3: MY VOICE TRANSLATION (PERSONAL AI VOICE CLONING) */}
          {activeSubTab === 'voice-translation' && (
            hasExhaustedCredits ? (
              <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-3xl p-8 text-center space-y-4 max-w-2xl mx-auto shadow-sm">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <Mic className="w-6 h-6" />
                </div>
                <h3 className="font-serif font-bold text-lg text-slate-900 dark:text-white">
                  Voice Translation Paused
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                  You have exhausted your allocated credits. Voice translation and AI cloning features require an active credit balance. Additional credits can be purchased via the My Account menu.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('open-member-account'));
                    window.dispatchEvent(new CustomEvent('navigate-tab', { detail: { tab: 'mbrAccountPage' } }));
                  }}
                  className="px-5 py-2.5 rounded-xl text-xs font-serif font-bold bg-[#13547A] hover:bg-[#0E3E5B] text-white shadow-md transition-all cursor-pointer"
                >
                  Go to My Account
                </button>
              </div>
            ) : (
              <MbrVoiceTranslationPanel
                isSandbox={isSandbox}
                mbrId={mbrId}
                memberFirstName={formData.mbrFirstName}
              />
            )
          )}

          {/* TAB 4: MY LEGACY CONTACTS (MEMORIAL CARETAKERS & CUSTODIANS) */}
          {activeSubTab === 'legacy-contacts' && (
            <MbrLegacyContactsPanel
              isSandbox={isSandbox}
              mbrId={mbrId}
              memberName={`${formData.mbrFirstName} ${formData.mbrLastName}`.trim()}
            />
          )}
        </main>
      </div>

      <ImageCropModal
        isOpen={cropModalOpen}
        imageSrc={cropImageSrc}
        onCropComplete={handleCropComplete}
        onCancel={handleCropCancel}
      />

      {/* Floating StoryMate AI ChatBot Button & Drawer (appears with sound & pulse when StoryMate AI is clicked or Introduction textarea is focused) */}
      <StoryMateChatbotDrawer
        isEditing={activeSubTab === 'profile' && showStoryMate}
        sessionKey={`mbr_profile_intro_${mbrId || 'default'}`}
        memberName={formData.mbrFirstName || 'Member'}
        componentName="SbMbrProfile"
        storyTitle="Member Profile Introduction"
        storyContent={formData.mbrIntroduction}
        onApplyStory={(generatedContent) => {
          if (generatedContent) {
            setFormData((prev) => ({ ...prev, mbrIntroduction: generatedContent }));
          }
        }}
      />

      <AdminComponentTag name="MbrProfileFeature" />
    </div>
  );
}
