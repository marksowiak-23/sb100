/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, Edit3, FolderMinus, GripVertical, Trash2 } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import type { PhotoItem } from '../MbrPhotoBookPage';

export interface PhotoCardProps {
  key?: React.Key;
  index?: number;
  photo: PhotoItem;
  albumName?: string;
  isSelected?: boolean;
  onToggleSelect?: (e: React.MouseEvent) => void;
  onClick: () => void;
  onEdit?: (e: React.MouseEvent) => void;
  onDelete?: (e: React.MouseEvent) => void;
  onRemoveFromAlbum?: (e: React.MouseEvent) => void;
  onSetAsCover?: (e: React.MouseEvent) => void;
  draggable?: boolean;
  isDragging?: boolean;
  isDragOver?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragOver?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragLeave?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd?: (e: React.DragEvent<HTMLDivElement>) => void;
  onMovePrev?: (e: React.MouseEvent) => void;
  onMoveNext?: (e: React.MouseEvent) => void;
}

function PhotoCard({
  photo,
  albumName,
  isSelected = false,
  onToggleSelect,
  onClick,
  onEdit,
  onDelete,
  onRemoveFromAlbum,
  onSetAsCover,
  draggable = false,
  isDragging = false,
  isDragOver = false,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  onMovePrev,
  onMoveNext,
}: PhotoCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState<boolean>(() => typeof IntersectionObserver === 'undefined');
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  // Reset loaded state if image URL changes
  useEffect(() => {
    setIsLoaded(false);
  }, [photo.url]);

  // Defer image network fetch until card approaches viewport
  useEffect(() => {
    if (shouldLoad) return;
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad]);

  return (
    <div
      ref={cardRef}
      draggable={draggable}
      onDragStart={draggable ? onDragStart : undefined}
      onDragOver={draggable ? onDragOver : undefined}
      onDragLeave={draggable ? onDragLeave : undefined}
      onDrop={draggable ? onDrop : undefined}
      onDragEnd={draggable ? onDragEnd : undefined}
      onClick={onClick}
      className={`group bg-white rounded-2xl overflow-hidden shadow-2xs hover:shadow-md transition-all flex flex-col relative [content-visibility:auto] [contain-intrinsic-size:auto_280px] ${
        draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      } ${
        isDragging
          ? 'opacity-45 scale-[0.98] border-2 border-amber-500 ring-2 ring-amber-400/40'
          : isDragOver
          ? 'border-2 border-amber-600 ring-2 ring-amber-500/40 bg-amber-50/30 scale-[1.01] shadow-lg'
          : isSelected
          ? 'border-2 border-amber-800 ring-2 ring-amber-800/20 shadow-sm'
          : 'border border-[#EAE5DC] hover:border-amber-400/80'
      }`}
    >
      <div className="relative aspect-4/3 overflow-hidden bg-slate-100">
        {!isLoaded && (
          <div className="absolute inset-0 bg-gradient-to-br from-slate-100 via-slate-200/70 to-slate-100 animate-pulse" />
        )}
        {shouldLoad && (
          <img
            src={photo.url}
            alt={photo.title}
            draggable={false}
            onLoad={() => setIsLoaded(true)}
            onError={() => setIsLoaded(true)}
            className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-500 select-none ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
            loading="lazy"
            decoding="async"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

        {/* Selection Checkbox Button */}
        {onToggleSelect && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleSelect(e);
            }}
            className={`absolute top-2.5 left-2.5 z-20 w-7 h-7 sm:w-6 sm:h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
              isSelected
                ? 'bg-amber-800 text-white shadow-md ring-2 ring-white opacity-100'
                : 'bg-black/45 text-white/90 hover:bg-black/60 hover:text-white opacity-85 sm:opacity-0 sm:group-hover:opacity-100 backdrop-blur-xs'
            }`}
            title={isSelected ? 'Deselect photo' : 'Select photo'}
          >
            <Check className={`w-3.5 h-3.5 ${isSelected ? 'stroke-[3]' : 'stroke-[2]'}`} />
          </button>
        )}

        {/* Top Badges */}
        <div className={`absolute top-2.5 right-2.5 flex items-center justify-between ${onToggleSelect ? 'left-11' : 'left-2.5'}`}>
          {albumName ? (
            <span className="text-[10px] font-serif font-bold text-white bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-full border border-white/20 truncate max-w-[130px]">
              {albumName}
            </span>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            {photo.isCover && (
              <span className="text-[10px] font-serif font-bold text-amber-900 bg-amber-200/95 border border-amber-300 px-2 py-0.5 rounded-full shadow-xs shrink-0 flex items-center gap-1">
                <Camera className="w-2.5 h-2.5" />
                Cover
              </span>
            )}
            {draggable && (
              <span
                className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded-lg bg-black/45 text-white/90 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity"
                title="Drag to reorder"
              >
                <GripVertical className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        </div>

        {/* Action icons on hover (desktop only; mobile uses card footer to avoid duplicate edit/delete icons) */}
        {(onSetAsCover || onRemoveFromAlbum || onEdit || onDelete) && (
          <div className="hidden sm:flex absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity items-center gap-1 z-20">
            {onSetAsCover && !photo.isCover && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onSetAsCover(e);
                }}
                className="p-1.5 bg-white/95 hover:bg-amber-100 text-amber-900 rounded-lg shadow-xs transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Set as Album Cover Photo"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            )}
            {onRemoveFromAlbum && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onRemoveFromAlbum(e);
                }}
                className="p-1.5 bg-white/95 hover:bg-white text-amber-900 hover:text-amber-950 rounded-lg shadow-xs transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Remove from Album (Keep in Collection)"
              >
                <FolderMinus className="w-3.5 h-3.5" />
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onEdit(e);
                }}
                className="p-1.5 bg-white/95 hover:bg-white text-slate-800 rounded-lg shadow-xs transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Edit Photo Details"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDelete(e);
                }}
                className="p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-md transition-all cursor-pointer hover:scale-110 active:scale-95"
                title="Delete Photo"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0 flex-1">
            <h4 className="font-serif text-xs font-bold text-slate-900 group-hover:text-amber-950 truncate" title={photo.title}>
              {photo.title}
            </h4>
            {(photo.date || photo.location) && (
              <p className="text-[10px] font-serif text-slate-500 truncate">
                {[photo.location, photo.date].filter(Boolean).join(' • ')}
              </p>
            )}
            {photo.description && (
              <p className="text-[11px] font-serif text-slate-600 line-clamp-2 leading-relaxed">
                {photo.description}
              </p>
            )}
          </div>

          {/* Direct Card Actions (mobile only; desktop uses image hover overlay to avoid duplicate buttons) */}
          {(onMovePrev || onMoveNext || onDelete || onEdit) && (
            <div className="flex sm:hidden items-center gap-0.5 shrink-0 -mt-0.5">
              {onMovePrev && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onMovePrev(e);
                  }}
                  className="p-1.5 text-slate-400 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-all cursor-pointer active:scale-95"
                  title="Move Earlier"
                  aria-label="Move photo earlier"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              )}
              {onMoveNext && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onMoveNext(e);
                  }}
                  className="p-1.5 text-slate-400 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition-all cursor-pointer active:scale-95"
                  title="Move Later"
                  aria-label="Move photo later"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
              {onEdit && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onEdit(e);
                  }}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all cursor-pointer hover:scale-105 active:scale-95"
                  title="Edit Photo Details"
                  aria-label="Edit Photo Details"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onDelete(e);
                  }}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer hover:scale-110 active:scale-95 group/del"
                  title="Delete Photo"
                  aria-label="Delete Photo"
                >
                  <Trash2 className="w-4 h-4 text-slate-400 group-hover/del:text-rose-600 transition-colors" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <AdminComponentTag name="PhotoCard" />
    </div>
  );
}

export default React.memo(PhotoCard, (prev, next) => {
  return (
    prev.index === next.index &&
    prev.photo.id === next.photo.id &&
    prev.photo.url === next.photo.url &&
    prev.photo.title === next.photo.title &&
    prev.photo.description === next.photo.description &&
    prev.photo.date === next.photo.date &&
    prev.photo.location === next.photo.location &&
    prev.photo.isCover === next.photo.isCover &&
    prev.albumName === next.albumName &&
    prev.isSelected === next.isSelected &&
    Boolean(prev.onToggleSelect) === Boolean(next.onToggleSelect) &&
    Boolean(prev.onEdit) === Boolean(next.onEdit) &&
    Boolean(prev.onDelete) === Boolean(next.onDelete) &&
    Boolean(prev.onRemoveFromAlbum) === Boolean(next.onRemoveFromAlbum) &&
    Boolean(prev.onSetAsCover) === Boolean(next.onSetAsCover)
  );
});
