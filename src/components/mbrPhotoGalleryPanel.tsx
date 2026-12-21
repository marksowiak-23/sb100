import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Images, ChevronLeft, ChevronRight, Upload, Trash2, X, Loader2, Save, Edit3, GripVertical } from 'lucide-react';
import { taskApi, mediaApi, resolveMediaUrl, MbrMedia, MEDIA_API_BASE_URL } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface MbrPhotoGalleryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  mbrId: string;
  categoryCd: string;
  categoryTitle: string;
  isSandbox: boolean;
  maxPhotos?: number;
  subordinateId?: string | null;
  readOnly?: boolean;
}

export type SbPhotoGalleryModalProps = MbrPhotoGalleryPanelProps;
export type mbrPhotoGalleryPanelProps = MbrPhotoGalleryPanelProps;

export default function MbrPhotoGalleryPanel({
  isOpen,
  onClose,
  mbrId,
  categoryCd,
  categoryTitle,
  isSandbox,
  maxPhotos = 40,
  subordinateId,
  readOnly = false
}: MbrPhotoGalleryPanelProps) {
  const [loading, setLoading] = useState(false);
  const [mediaItems, setMediaItems] = useState<MbrMedia[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [canUpload, setCanUpload] = useState(false);

  // Photo description editing state
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editDescriptionInput, setEditDescriptionInput] = useState('');
  const [savingDescription, setSavingDescription] = useState(false);

  // Thumbnail drag-and-drop reorder state
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);

  const sortMediaItems = (items: MbrMedia[]): MbrMedia[] => {
    return [...items].sort((a, b) => {
      const ao = a.mbrMediaSortOrder ?? Number.MAX_SAFE_INTEGER;
      const bo = b.mbrMediaSortOrder ?? Number.MAX_SAFE_INTEGER;
      if (ao !== bo) return ao - bo;
      const at = a.mbrMediaCreatedAt ? new Date(a.mbrMediaCreatedAt).getTime() : 0;
      const bt = b.mbrMediaCreatedAt ? new Date(b.mbrMediaCreatedAt).getTime() : 0;
      return at - bt;
    });
  };

  // Check ownership / author authorization
  useEffect(() => {
    let isMounted = true;
    const checkCanUpload = async () => {
      if (readOnly) {
        if (isMounted) setCanUpload(false);
        return;
      }

      if (isSandbox) {
        const savedMbr = sessionStorage.getItem('sandbox_mbr');
        if (savedMbr) {
          try {
            const mbr = JSON.parse(savedMbr);
            if (isMounted) {
              setCanUpload(!mbrId || mbr.mbrId === mbrId || mbrId === 'sandbox-id-eleanor' || mbrId === '9edb4311-a4bc-428a-8317-833f0f08fea1');
            }
            return;
          } catch {
            if (isMounted) setCanUpload(true);
            return;
          }
        }
        if (isMounted) setCanUpload(true);
        return;
      }

      const userStr = sessionStorage.getItem('user');
      if (!userStr) {
        if (isMounted) setCanUpload(false);
        return;
      }

      try {
        const u = JSON.parse(userStr);
        const mbrProfile = await taskApi.getMemberByUserId(u.user_id);
        if (isMounted) {
          if (mbrProfile && mbrProfile.mbrId && mbrProfile.mbrId === mbrId) {
            setCanUpload(true);
          } else {
            setCanUpload(false);
          }
        }
      } catch (e) {
        console.warn("Could not verify member profile ownership for photo upload:", e);
        if (isMounted) setCanUpload(false);
      }
    };

    if (isOpen) {
      checkCanUpload();
    }
    return () => {
      isMounted = false;
    };
  }, [isOpen, mbrId, isSandbox, readOnly]);

  // Fetch photos for categoryCd when modal opens
  useEffect(() => {
    if (isOpen && mbrId) {
      loadCategoryPhotos();
    }
  }, [isOpen, mbrId, categoryCd, subordinateId]);

  const isAudioOrNarration = (m: MbrMedia) => {
    const mime = (m.mbrMediaMimeType || '').toLowerCase();
    const path = (m.mbrMediaPath || '').toLowerCase();
    const filename = (m.mbrMediaOriginalFilename || '').toLowerCase();
    const desc = (m.mbrMediaDescription || '').toLowerCase();
    const cat = (m.mbrMediaCategoryCd || '').toLowerCase();
    return (
      mime.startsWith('audio/') ||
      path.endsWith('.wav') || path.endsWith('.mp3') || path.endsWith('.ogg') || path.endsWith('.m4a') ||
      filename.endsWith('.wav') || filename.endsWith('.mp3') || filename.endsWith('.ogg') || filename.endsWith('.m4a') ||
      filename.startsWith('narration_') || filename.startsWith('voice_sample_') ||
      desc.includes('voice narration') || desc.includes('ai voice narration') ||
      cat === 'voiceprofile' || cat === 'narration'
    );
  };

  const loadCategoryPhotos = async () => {
    setLoading(true);
    setError(null);
    setSuccessMsg(null);
    setCurrentIndex(0);
    setIsEditingDescription(false);

    try {
      if (!isSandbox) {
        const list = await taskApi.getMemberMedia(mbrId, { excludeAudio: true });
        if (list && Array.isArray(list)) {
          const filtered = list.filter((m) => {
            if (isAudioOrNarration(m)) return false;
            if (subordinateId) {
              return m.mbrMediaSubordinateId === subordinateId;
            }
            const cat = (m.mbrMediaCategoryCd || '').toLowerCase();
            const targetCat = categoryCd.toLowerCase();
            return (
              cat === targetCat ||
              (targetCat.startsWith('activ') && (cat.startsWith('activ') || cat.startsWith('hobb'))) ||
              (targetCat.startsWith('hobb') && (cat.startsWith('activ') || cat.startsWith('hobb'))) ||
              (targetCat.startsWith('residen') && (cat.startsWith('residen') || cat === 'home')) ||
              (targetCat.startsWith('cust') && (cat.startsWith('cust') || cat.startsWith('other'))) ||
              (targetCat.startsWith('other') && (cat.startsWith('cust') || cat.startsWith('other')))
            );
          });
          setMediaItems(sortMediaItems(filtered));
        } else {
          setMediaItems([]);
        }
      } else {
        // Sandbox mode initial list from sessionStorage
        const savedMedia = sessionStorage.getItem('sandbox_media');
        if (savedMedia) {
          try {
            const list: MbrMedia[] = JSON.parse(savedMedia);
            if (Array.isArray(list)) {
              const filtered = list.filter((m) => {
                if (isAudioOrNarration(m)) return false;
                if (subordinateId) {
                  return m.mbrMediaSubordinateId === subordinateId;
                }
                const cat = (m.mbrMediaCategoryCd || '').toLowerCase();
                const targetCat = categoryCd.toLowerCase();
                return (
                  cat === targetCat ||
                  (targetCat.startsWith('activ') && (cat.startsWith('activ') || cat.startsWith('hobb'))) ||
                  (targetCat.startsWith('hobb') && (cat.startsWith('activ') || cat.startsWith('hobb'))) ||
                  (targetCat.startsWith('residen') && (cat.startsWith('residen') || cat === 'home')) ||
                  (targetCat.startsWith('cust') && (cat.startsWith('cust') || cat.startsWith('other'))) ||
                  (targetCat.startsWith('other') && (cat.startsWith('cust') || cat.startsWith('other')))
                );
              });
              setMediaItems(sortMediaItems(filtered));
            }
          } catch {
            setMediaItems([]);
          }
        } else {
          setMediaItems([]);
        }
      }
    } catch (err: any) {
      console.warn(`Could not load ${categoryTitle} photos:`, err);
      setMediaItems([]);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles: File[] = e.target.files ? Array.from(e.target.files) : [];
    if (selectedFiles.length === 0) return;

    const remainingSlots = Math.max(0, maxPhotos - mediaItems.length);
    if (remainingSlots === 0) {
      setError(`Maximum limit of ${maxPhotos} ${categoryTitle.toLowerCase()} photos reached. Please delete an existing photo first.`);
      e.target.value = '';
      return;
    }

    const validMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
    const validExtensions = /\.(jpg|jpeg|png|gif|webp|svg)$/i;

    const validFiles: File[] = [];
    const skippedReasons: string[] = [];

    for (const file of selectedFiles) {
      if (!validMimeTypes.includes(file.type) && !validExtensions.test(file.name)) {
        skippedReasons.push(`${file.name} (unsupported format)`);
        continue;
      }
      if (file.size > 20 * 1024 * 1024) {
        skippedReasons.push(`${file.name} (exceeds 20MB)`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      setError(
        skippedReasons.length > 0
          ? `Could not upload selected file(s): ${skippedReasons.join(', ')}.`
          : 'Invalid file format. Please upload image files.'
      );
      e.target.value = '';
      return;
    }

    let filesToUpload = validFiles;
    if (validFiles.length > remainingSlots) {
      const droppedCount = validFiles.length - remainingSlots;
      filesToUpload = validFiles.slice(0, remainingSlots);
      skippedReasons.push(`${droppedCount} file${droppedCount === 1 ? '' : 's'} skipped (limit ${maxPhotos})`);
    }

    setUploading(true);
    setUploadProgress({ current: 0, total: filesToUpload.length });
    setError(null);
    setSuccessMsg(null);

    const uploadedRecords: MbrMedia[] = [];
    const failedNames: string[] = [];
    let completedCount = 0;

    try {
      const batchSize = 3;
      const mediaBase = MEDIA_API_BASE_URL;

      for (let i = 0; i < filesToUpload.length; i += batchSize) {
        const batch = filesToUpload.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map(async (file, offset) => {
            try {
              const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
              const destinationPath = subordinateId
                ? `member/${mbrId}/${categoryCd.toLowerCase()}/${subordinateId}/${cleanFileName}`
                : `member/${mbrId}/${categoryCd.toLowerCase()}/${cleanFileName}`;

              const uploadRes = await mediaApi.uploadMedia(file, destinationPath);
              const rawUrl = uploadRes.data?.name
                ? `${mediaBase}/media/read/${uploadRes.data.name}`
                : `${mediaBase}/media/read/${destinationPath}`;
              const storageUrl = resolveMediaUrl(rawUrl);

              if (!isSandbox) {
                return await taskApi.createMemberMedia({
                  mbrId: mbrId,
                  mbrMediaSubordinateId: subordinateId || undefined,
                  mbrMediaPath: storageUrl,
                  mbrMediaOriginalFilename: file.name,
                  mbrMediaMimeType: file.type,
                  mbrMediaCategoryCd: categoryCd,
                  mbrMediaDescription: '',
                });
              } else {
                const mockItem: MbrMedia = {
                  mbrMediaId: `${categoryCd.toLowerCase()}-mock-${Date.now()}-${i + offset}`,
                  mbrId: mbrId,
                  mbrMediaSubordinateId: subordinateId || undefined,
                  mbrMediaPath: storageUrl,
                  mbrMediaOriginalFilename: file.name,
                  mbrMediaMimeType: file.type,
                  mbrMediaCategoryCd: categoryCd,
                  mbrMediaDescription: '',
                  mbrMediaCreatedAt: new Date().toISOString(),
                };
                return mockItem;
              }
            } catch (fileErr) {
              console.error(`Error uploading ${file.name}:`, fileErr);
              failedNames.push(file.name);
              return null;
            } finally {
              completedCount += 1;
              setUploadProgress({ current: completedCount, total: filesToUpload.length });
            }
          })
        );

        for (const rec of batchResults) {
          if (rec) uploadedRecords.push(rec);
        }
      }

      if (uploadedRecords.length > 0) {
        if (isSandbox) {
          const existingStr = sessionStorage.getItem('sandbox_media');
          let existingList: MbrMedia[] = [];
          if (existingStr) {
            try {
              existingList = JSON.parse(existingStr);
            } catch {}
          }
          sessionStorage.setItem('sandbox_media', JSON.stringify([...uploadedRecords, ...existingList]));
        }
        setMediaItems((prev) => [...uploadedRecords, ...prev]);
        setCurrentIndex(0);
        window.dispatchEvent(new CustomEvent('media-updated'));
        setSuccessMsg(
          uploadedRecords.length === 1
            ? `${categoryTitle} photo uploaded successfully.`
            : `${uploadedRecords.length} ${categoryTitle.toLowerCase()} photos uploaded successfully.`
        );
      }

      const warnings: string[] = [];
      if (failedNames.length > 0) {
        warnings.push(`Failed to upload: ${failedNames.join(', ')}`);
      }
      if (skippedReasons.length > 0) {
        warnings.push(`Skipped: ${skippedReasons.join(', ')}`);
      }
      if (warnings.length > 0) {
        setError(warnings.join(' · '));
      }
    } catch (err: any) {
      console.error(`Error uploading ${categoryTitle} photos:`, err);
      setError(`Upload failed: ${err.message || 'Unknown error'}`);
    } finally {
      setUploading(false);
      setUploadProgress(null);
      e.target.value = '';
    }
  };

  const handleDeletePhoto = async (mbrMediaId: string) => {
    if (!mbrMediaId) return;
    setDeletingMediaId(mbrMediaId);
    setError(null);
    setSuccessMsg(null);

    try {
      if (!isSandbox && !mbrMediaId.includes('-mock-')) {
        await taskApi.deleteMemberMedia(mbrMediaId);
      } else {
        const existingStr = sessionStorage.getItem('sandbox_media');
        if (existingStr) {
          try {
            const existingList: MbrMedia[] = JSON.parse(existingStr);
            sessionStorage.setItem('sandbox_media', JSON.stringify(existingList.filter(item => item.mbrMediaId !== mbrMediaId)));
          } catch {}
        }
      }
      setMediaItems((prev) => prev.filter((item) => item.mbrMediaId !== mbrMediaId));
      setCurrentIndex(0);
      setSuccessMsg(`${categoryTitle} photo deleted.`);
    } catch (err: any) {
      console.error(`Error deleting ${categoryTitle} photo:`, err);
      setError(`Delete failed: ${err.message || 'Unknown error'}`);
    } finally {
      setDeletingMediaId(null);
    }
  };

  const handleSaveDescription = async () => {
    const currentItem = mediaItems[currentIndex];
    if (!currentItem?.mbrMediaId) return;
    setSavingDescription(true);
    setError(null);
    setSuccessMsg(null);

    try {
      let updatedDesc = editDescriptionInput.trim();
      if (updatedDesc.toLowerCase() === 'enter a description') {
        updatedDesc = '';
      }
      if (!isSandbox && !currentItem.mbrMediaId.includes('-mock-')) {
        await taskApi.updateMemberMedia(currentItem.mbrMediaId, {
          mbrMediaDescription: updatedDesc
        });
      } else {
        const existingStr = sessionStorage.getItem('sandbox_media');
        if (existingStr) {
          try {
            const existingList: MbrMedia[] = JSON.parse(existingStr);
            sessionStorage.setItem(
              'sandbox_media',
              JSON.stringify(
                existingList.map((item) =>
                  item.mbrMediaId === currentItem.mbrMediaId
                    ? { ...item, mbrMediaDescription: updatedDesc }
                    : item
                )
              )
            );
          } catch {}
        }
      }
      setMediaItems((prev) =>
        prev.map((item) =>
          item.mbrMediaId === currentItem.mbrMediaId
            ? { ...item, mbrMediaDescription: updatedDesc }
            : item
        )
      );
      setSuccessMsg("Photo description updated successfully.");
      setIsEditingDescription(false);
    } catch (err: any) {
      console.error("Failed to update photo description:", err);
      setError(`Failed to save description: ${err.message || 'Unknown error'}`);
    } finally {
      setSavingDescription(false);
    }
  };

  const handlePrevPhoto = () => {
    setIsEditingDescription(false);
    setCurrentIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
  };

  const handleNextPhoto = () => {
    setIsEditingDescription(false);
    setCurrentIndex((prev) => (prev + 1) % mediaItems.length);
  };

  // Keyboard navigation shortcuts (guarded while editing captions or focused in text inputs)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextField = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (e.key === 'Escape') {
        if (isEditingDescription) {
          e.preventDefault();
          setIsEditingDescription(false);
          return;
        }
        onClose();
        return;
      }
      if (isEditingDescription || isTextField) return;
      if (e.key === 'ArrowRight' && mediaItems.length > 0) {
        setCurrentIndex((prev) => (prev + 1) % mediaItems.length);
      } else if (e.key === 'ArrowLeft' && mediaItems.length > 0) {
        setCurrentIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isEditingDescription, mediaItems.length, onClose]);

  if (!isOpen) {
    return <AdminComponentTag name="mbrPhotoGalleryPanel" />;
  }

  const currentPhoto = mediaItems[currentIndex] || mediaItems[0];

  return (
    <>
      <AnimatePresence>
        <div key={`gallery-container-${categoryCd}-${subordinateId || 'main'}`} className="surface-dark fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-6 md:p-10">
          {/* Backdrop Overlay */}
          <motion.div
            key="gallery-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
          />

          {/* Dialog Window */}
          <motion.div
            key="gallery-dialog"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl z-10 flex flex-col max-h-[92vh] sm:max-h-[90vh]"
          >
            {/* Top Accent Line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-80 z-20" />

            {/* Modal Header */}
            <div className="flex items-center justify-between px-3.5 sm:px-6 py-3 sm:py-4 border-b border-slate-800 bg-slate-900/95 text-white shrink-0 gap-2 relative">
              {/* Left Info / Title */}
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                <div className="p-2 sm:p-2.5 bg-blue-500/20 text-blue-400 rounded-xl shrink-0">
                  <Images className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif font-bold text-sm sm:text-base text-slate-100 truncate leading-tight">
                      {categoryTitle} Gallery
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] sm:text-xs text-slate-400 font-mono whitespace-nowrap">
                      Photo {mediaItems.length > 0 ? currentIndex + 1 : 0} of {mediaItems.length}
                    </span>
                    {canUpload && (
                      <span className="text-[10px] text-slate-500 font-mono border-l border-slate-700 pl-2 hidden xs:inline-block">
                        Limit {maxPhotos}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Action Controls */}
              <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                {/* Desktop Actions */}
                {canUpload && (
                  <div className="hidden sm:flex items-center gap-2">
                    <label
                      htmlFor={`gallery-upload-${categoryCd}`}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-white rounded-xl text-xs font-bold font-sans transition-all cursor-pointer ${
                        mediaItems.length >= maxPhotos
                          ? 'bg-slate-700 text-slate-400 border border-slate-600 cursor-not-allowed opacity-60'
                          : uploading
                            ? 'bg-blue-600 opacity-70 cursor-wait'
                            : 'bg-blue-600 hover:bg-blue-700 hover:scale-[1.02] active:scale-[0.98]'
                      }`}
                      title={mediaItems.length >= maxPhotos ? `Maximum limit of ${maxPhotos} photos reached` : `Upload one or more ${categoryTitle} photos`}
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                          <span>
                            {uploadProgress && uploadProgress.total > 1
                              ? `Uploading ${uploadProgress.current}/${uploadProgress.total}...`
                              : 'Uploading...'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>Upload Photos ({mediaItems.length}/{maxPhotos})</span>
                        </>
                      )}
                    </label>

                    {mediaItems.length > 0 && currentPhoto && (
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(currentPhoto.mbrMediaId)}
                        disabled={deletingMediaId === currentPhoto.mbrMediaId}
                        className="p-2 bg-red-600/20 hover:bg-red-600/40 text-red-400 border border-red-500/30 rounded-xl transition-all cursor-pointer"
                        title="Delete Current Photo"
                      >
                        {deletingMediaId === currentPhoto.mbrMediaId ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                )}

                {/* Mobile Actions */}
                {canUpload && (
                  <div className="flex sm:hidden items-center gap-1.5">
                    <label
                      htmlFor={`gallery-upload-${categoryCd}`}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-white rounded-xl text-xs font-bold font-sans transition-all cursor-pointer shrink-0 ${
                        mediaItems.length >= maxPhotos
                          ? 'bg-slate-700 text-slate-400 border border-slate-600 cursor-not-allowed opacity-60'
                          : uploading
                            ? 'bg-blue-600 opacity-70 cursor-wait'
                            : 'bg-blue-600 hover:bg-blue-700 active:scale-95 shadow-xs'
                      }`}
                      title={mediaItems.length >= maxPhotos ? `Max ${maxPhotos} reached` : `Upload Photo`}
                    >
                      {uploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5 shrink-0" />
                          <span className="text-[11px]">Upload</span>
                        </>
                      )}
                    </label>

                    {mediaItems.length > 0 && currentPhoto && (
                      <button
                        type="button"
                        onClick={() => handleDeletePhoto(currentPhoto.mbrMediaId)}
                        disabled={deletingMediaId === currentPhoto.mbrMediaId}
                        className="p-1.5 bg-red-600/20 hover:bg-red-600/40 text-red-400 border border-red-500/30 rounded-xl transition-all cursor-pointer shrink-0"
                        title="Delete Current Photo"
                        aria-label="Delete Current Photo"
                      >
                        {deletingMediaId === currentPhoto.mbrMediaId ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                )}

                {/* Shared Hidden File Input (supports multiple file selection) */}
                {canUpload && (
                  <input
                    id={`gallery-upload-${categoryCd}`}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/gif,image/webp,image/svg+xml"
                    onChange={handleUploadPhoto}
                    disabled={uploading || mediaItems.length >= maxPhotos}
                    className="hidden"
                  />
                )}

                {/* Close Button */}
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 sm:p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  title="Close Gallery (Esc)"
                  aria-label="Close Gallery"
                >
                  <X className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>
            </div>

            {/* Feedback Alerts */}
            {error && (
              <div className="bg-rose-950/60 border-b border-rose-800 text-rose-300 px-6 py-2.5 text-xs font-serif flex items-center justify-between shrink-0">
                <span>{error}</span>
                <button onClick={() => setError(null)} className="text-rose-400 hover:text-rose-200">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {successMsg && (
              <div className="bg-emerald-950/60 border-b border-emerald-800 text-emerald-300 px-6 py-2.5 text-xs font-serif flex items-center justify-between shrink-0">
                <span>{successMsg}</span>
                <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-emerald-200">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Main Photo Viewing Stage */}
            <div className="relative flex-grow flex items-center justify-center bg-black/60 p-4 min-h-[300px] md:min-h-[400px] overflow-hidden select-none">
              {loading ? (
                <div className="flex flex-col items-center justify-center text-slate-400 py-12 gap-2">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                  <span className="text-xs font-serif">Loading gallery photos...</span>
                </div>
              ) : mediaItems.length > 0 ? (
                <>
                  {/* Previous Photo Button */}
                  <button
                    type="button"
                    onClick={handlePrevPhoto}
                    className="absolute left-4 z-20 p-3 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-700/60 shadow-lg hover:scale-110 active:scale-95 transition-all cursor-pointer"
                    title="Previous Photo (Left Arrow)"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>

                  {/* Current Active Photo & Editable Description */}
                  <motion.div
                    key={currentPhoto?.mbrMediaId ? `photo-${currentPhoto.mbrMediaId}-${currentIndex}` : `photo-idx-${currentIndex}`}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-center justify-center max-h-[58vh] w-full"
                  >
                    <div className="relative group max-h-[44vh] max-w-full">
                      <img
                        src={resolveMediaUrl(currentPhoto?.mbrMediaPath)}
                        alt={currentPhoto?.mbrMediaOriginalFilename || `${categoryTitle} Gallery Photo`}
                        className="max-h-[44vh] max-w-full object-contain rounded-2xl shadow-xl border border-slate-800"
                      />
                      {canUpload && (
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(currentPhoto.mbrMediaId)}
                          disabled={deletingMediaId === currentPhoto.mbrMediaId}
                          className="absolute top-2.5 right-2.5 p-2 bg-rose-600/90 hover:bg-rose-600 text-white rounded-xl shadow-md transition-all cursor-pointer hover:scale-105 active:scale-95 z-20"
                          title="Delete photo from gallery"
                          aria-label="Delete photo from gallery"
                        >
                          {deletingMediaId === currentPhoto.mbrMediaId ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* Photo Description Editable Control */}
                    {currentPhoto && (
                      <div className="mt-3 max-w-xl w-full px-4 select-text">
                        {canUpload && isEditingDescription ? (
                          <div className="flex items-center gap-2 bg-slate-900/90 p-1.5 rounded-2xl border border-blue-500/60 shadow-lg">
                            <input
                              type="text"
                              value={editDescriptionInput}
                              onChange={(e) => setEditDescriptionInput(e.target.value)}
                              placeholder="Enter a Description"
                              className="flex-grow bg-transparent text-slate-100 text-xs font-serif px-3 py-1 outline-none placeholder-slate-500"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveDescription();
                                if (e.key === 'Escape') setIsEditingDescription(false);
                              }}
                            />
                            <button
                              type="button"
                              onClick={handleSaveDescription}
                              disabled={savingDescription}
                              className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold font-sans flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                            >
                              {savingDescription ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setIsEditingDescription(false)}
                              className="p-1 text-slate-400 hover:text-slate-200 rounded-lg cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : canUpload ? (
                          <div
                            onClick={() => {
                              const existingDesc = currentPhoto.mbrMediaDescription?.trim() || '';
                              setEditDescriptionInput(
                                existingDesc.toLowerCase() === 'enter a description' ? '' : existingDesc
                              );
                              setIsEditingDescription(true);
                            }}
                            className="group flex items-center justify-center gap-2 bg-slate-900/70 hover:bg-slate-900/90 text-slate-300 hover:text-white px-4 py-1.5 rounded-full border border-slate-800 hover:border-slate-700 cursor-pointer transition-all mx-auto text-center"
                            title="Click to edit photo description"
                          >
                            <span className="text-xs md:text-sm font-serif truncate max-w-md">
                              {currentPhoto.mbrMediaDescription?.trim() &&
                              currentPhoto.mbrMediaDescription.trim().toLowerCase() !== 'enter a description' ? (
                                currentPhoto.mbrMediaDescription
                              ) : (
                                <span className="italic text-slate-400 group-hover:text-slate-300">Enter a Description</span>
                              )}
                            </span>
                            <Edit3 className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-400 shrink-0 transition-colors" />
                          </div>
                        ) : currentPhoto.mbrMediaDescription?.trim() &&
                          currentPhoto.mbrMediaDescription.trim().toLowerCase() !== 'enter a description' ? (
                          <div className="flex items-center justify-center bg-slate-900/70 text-slate-300 px-4 py-1.5 rounded-full border border-slate-800 mx-auto text-center">
                            <span className="text-xs md:text-sm font-serif truncate max-w-md">
                              {currentPhoto.mbrMediaDescription}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </motion.div>

                  {/* Next Photo Button */}
                  <button
                    type="button"
                    onClick={handleNextPhoto}
                    className="absolute right-4 z-20 p-3 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white border border-slate-700/60 shadow-lg hover:scale-110 active:scale-95 transition-all cursor-pointer"
                    title="Next Photo (Right Arrow)"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              ) : (
                /* Empty State Prompt Message */
                <div className="flex flex-col items-center justify-center text-center text-slate-300 py-12 px-6 space-y-4 max-w-md mx-auto">
                  <div className="p-4 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-3xl">
                    <Images className="w-10 h-10" />
                  </div>
                  <div className="space-y-1.5">
                    <h4 className="font-serif text-lg font-bold text-slate-100">No {categoryTitle} Photos Found</h4>
                    <p className="text-xs font-serif text-slate-400 leading-relaxed">
                      {canUpload
                        ? `No photos with the category "${categoryCd}" were found in your gallery. Click the button below to upload ${categoryTitle.toLowerCase()} photos.`
                        : `No photos are currently available for this section.`}
                    </p>
                  </div>
                  {canUpload && (
                    <label
                      htmlFor={`gallery-upload-${categoryCd}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold font-sans cursor-pointer shadow-md transition-all hover:scale-105 active:scale-95"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Add {categoryTitle} Photos</span>
                    </label>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Thumbnail Strip */}
            {mediaItems.length > 1 && (
              <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 shrink-0 overflow-x-auto">
                {canUpload && (
                  <div className="flex items-center justify-center gap-1.5 mb-2 text-[10px] font-mono text-slate-400">
                    <GripVertical className="w-3 h-3 text-slate-500" />
                    <span>{reordering ? 'Saving photo order...' : 'Drag thumbnails to reorder'}</span>
                  </div>
                )}
                <div className="flex items-center justify-center gap-2.5 min-w-max mx-auto">
                  {mediaItems.map((item, idx) => {
                    const isCurrent = idx === currentIndex;
                    const isDragging = draggedIndex === idx;
                    const isDragOver = dragOverIndex === idx && draggedIndex !== null && draggedIndex !== idx;
                    return (
                      <button
                        key={item.mbrMediaId ? `thumb-${item.mbrMediaId}` : `thumb-idx-${idx}`}
                        type="button"
                        draggable={canUpload && !reordering}
                        onDragStart={(e) => {
                          if (!canUpload) return;
                          setDraggedIndex(idx);
                          e.dataTransfer.effectAllowed = 'move';
                          try {
                            e.dataTransfer.setData('text/plain', String(idx));
                          } catch {}
                        }}
                        onDragOver={(e) => {
                          if (!canUpload || draggedIndex === null) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverIndex !== idx) setDragOverIndex(idx);
                        }}
                        onDragLeave={() => {
                          if (dragOverIndex === idx) setDragOverIndex(null);
                        }}
                        onDrop={async (e) => {
                          e.preventDefault();
                          const fromIdx = draggedIndex;
                          setDraggedIndex(null);
                          setDragOverIndex(null);
                          if (!canUpload || fromIdx === null || fromIdx === idx) return;

                          const activeId = mediaItems[currentIndex]?.mbrMediaId;
                          const reordered = [...mediaItems];
                          const [moved] = reordered.splice(fromIdx, 1);
                          reordered.splice(idx, 0, moved);
                          const withOrder = reordered.map((m, i) => ({
                            ...m,
                            mbrMediaSortOrder: i,
                          }));

                          setMediaItems(withOrder);
                          const nextActiveIdx = activeId
                            ? withOrder.findIndex((m) => m.mbrMediaId === activeId)
                            : idx;
                          setCurrentIndex(nextActiveIdx >= 0 ? nextActiveIdx : idx);

                          setReordering(true);
                          setError(null);
                          try {
                            if (isSandbox) {
                              const savedStr = sessionStorage.getItem('sandbox_media');
                              const existing: MbrMedia[] = savedStr ? JSON.parse(savedStr) : [];
                              const orderMap = new Map(withOrder.map((m, i) => [m.mbrMediaId, i]));
                              const updatedSandbox = existing.map((m) =>
                                orderMap.has(m.mbrMediaId)
                                  ? { ...m, mbrMediaSortOrder: orderMap.get(m.mbrMediaId) }
                                  : m
                              );
                              sessionStorage.setItem('sandbox_media', JSON.stringify(updatedSandbox));
                            } else {
                              await taskApi.reorderMemberMedia(
                                mbrId,
                                withOrder.map((m) => m.mbrMediaId)
                              );
                            }
                            window.dispatchEvent(new CustomEvent('media-updated'));
                            setSuccessMsg('Photo order saved.');
                            setTimeout(() => setSuccessMsg(null), 2000);
                          } catch (reorderErr: any) {
                            console.error('Failed to save photo order:', reorderErr);
                            setError(reorderErr?.message || 'Could not save new photo order.');
                          } finally {
                            setReordering(false);
                          }
                        }}
                        onDragEnd={() => {
                          setDraggedIndex(null);
                          setDragOverIndex(null);
                        }}
                        onClick={() => {
                          setIsEditingDescription(false);
                          setCurrentIndex(idx);
                        }}
                        title={canUpload ? `Photo ${idx + 1} — drag to reorder` : `Photo ${idx + 1}`}
                        className={`relative w-12 h-12 rounded-xl overflow-hidden border-2 transition-all shrink-0 ${
                          canUpload ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                        } ${
                          isDragging
                            ? 'opacity-35 scale-90 border-blue-400'
                            : isDragOver
                            ? 'border-amber-400 scale-110 ring-2 ring-amber-400/60 opacity-100 shadow-lg'
                            : isCurrent
                            ? 'border-blue-500 scale-105 shadow-md ring-2 ring-blue-500/40'
                            : 'border-slate-800 opacity-60 hover:opacity-100 hover:border-slate-600'
                        }`}
                      >
                        <img
                          src={resolveMediaUrl(item.mbrMediaPath)}
                          alt={`Thumbnail ${idx + 1}`}
                          draggable={false}
                          className="w-full h-full object-cover pointer-events-none"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </AnimatePresence>

      <AdminComponentTag name="mbrPhotoGalleryPanel" />
    </>
  );
}

export { MbrPhotoGalleryPanel, MbrPhotoGalleryPanel as mbrPhotoGalleryPanel, MbrPhotoGalleryPanel as SbPhotoGalleryModal };
