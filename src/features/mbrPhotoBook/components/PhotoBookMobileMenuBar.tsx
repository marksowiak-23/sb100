/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Folder, Grid, Layers, Upload, ChevronDown, ChevronUp, Check, Sparkles, Images } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import type { PhotoBookViewMode } from './ManagePhotoBookMenu';

export interface PhotoBookMobileMenuBarProps {
  currentView: PhotoBookViewMode;
  albumsCount: number;
  photosCount: number;
  activeAlbumName?: string;
  isOwner: boolean;
  onSelectAlbums: () => void;
  onSelectAllPhotos: () => void;
  onSelectActiveAlbum?: () => void;
  onUploadPhotos: () => void;
  onCreateAlbum?: () => void;
}

export default function PhotoBookMobileMenuBar({
  currentView,
  albumsCount,
  photosCount,
  activeAlbumName,
  isOwner,
  onSelectAlbums,
  onSelectAllPhotos,
  onSelectActiveAlbum,
  onUploadPhotos,
}: PhotoBookMobileMenuBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelectAlbums = () => {
    onSelectAlbums();
    setIsOpen(false);
  };

  const handleSelectAllPhotos = () => {
    onSelectAllPhotos();
    setIsOpen(false);
  };

  const handleSelectActiveAlbum = () => {
    onSelectActiveAlbum?.();
    setIsOpen(false);
  };

  const menuItems = [
    {
      id: 'albums' as const,
      label: 'Albums',
      icon: Folder,
      count: albumsCount,
      isActive: currentView === 'albums',
      colorClass: 'text-blue-600 dark:text-blue-400',
      onClick: handleSelectAlbums,
    },
    {
      id: 'allPhotos' as const,
      label: 'All Photos',
      icon: Grid,
      count: photosCount,
      isActive: currentView === 'allPhotos',
      colorClass: 'text-indigo-600 dark:text-indigo-400',
      onClick: handleSelectAllPhotos,
    },
  ];

  return (
    <div
      ref={menuRef}
      className="block lg:hidden sticky top-16 z-30 -mt-2.5 sm:-mt-6 md:-mt-8 -mx-1.5 sm:-mx-4 md:-mx-12 w-[calc(100%+0.75rem)] sm:w-[calc(100%+2rem)] md:w-[calc(100%+6rem)]"
    >
      {/* Mobile Menu Bar Container (snapped to bottom edge of sticky header) */}
      <div className="bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-x border-[#DDD6C9] dark:border-slate-700 rounded-b-2xl rounded-t-none px-3 py-2.5 sm:px-4 sm:py-3 shadow-sm relative overflow-hidden group">
        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />

        <div className="flex items-center justify-between gap-2">
          {/* Menu Dropdown Button */}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-sans font-semibold transition-all cursor-pointer ${
              isOpen
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                : 'bg-white/90 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 shadow-2xs'
            }`}
            aria-expanded={isOpen}
            aria-label="Photo Book Menu"
          >
            <Images className="w-4 h-4 text-blue-500 shrink-0" />
            <span>Menu</span>
            {isOpen ? (
              <ChevronUp className="w-3.5 h-3.5 ml-0.5 opacity-70" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-70" />
            )}
          </button>

          {isOwner && currentView !== 'albums' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onUploadPhotos}
                className="px-2.5 py-2 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload</span>
              </button>
            </div>
          )}
        </div>

        {/* Dropdown Menu Items */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="overflow-hidden border-t border-[#EFECE7] dark:border-slate-800 pt-2.5"
            >
              {/* Section Header */}
              <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest px-2 py-1 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-blue-500" />
                <span>Manage Photo Book</span>
              </div>

              {/* Options: Albums & All Photos */}
              <div className="flex flex-col gap-1.5 mt-1 pl-3">
                {menuItems.map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-xs font-sans font-semibold transition-all cursor-pointer ${
                        item.isActive
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemIcon
                          className={`w-4 h-4 shrink-0 ${
                            item.isActive
                              ? 'text-amber-400 dark:text-amber-600'
                              : item.colorClass
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-sans font-semibold ${
                            item.isActive
                              ? 'bg-white/20 dark:bg-slate-900/20 text-white dark:text-slate-900'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {item.count}
                        </span>
                        {item.isActive && (
                          <Check className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600 shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })}

                {activeAlbumName && onSelectActiveAlbum && (
                  <button
                    type="button"
                    onClick={handleSelectActiveAlbum}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-xs font-sans font-semibold transition-all cursor-pointer ${
                      currentView === 'albumDetail'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold shadow-xs'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Layers
                        className={`w-4 h-4 shrink-0 ${
                          currentView === 'albumDetail'
                            ? 'text-amber-400 dark:text-amber-600'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <span className="truncate">{activeAlbumName}</span>
                    </div>

                    {currentView === 'albumDetail' && (
                      <Check className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600 shrink-0" />
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AdminComponentTag name="PhotoBookMobileMenuBar" />
      </div>
    </div>
  );
}
