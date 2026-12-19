/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Folder, Grid, Sparkles } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import type { PhotoAlbum } from '../MbrPhotoBookPage';

export type PhotoBookViewMode = 'albums' | 'albumDetail' | 'allPhotos';

export interface ManagePhotoBookMenuProps {
  currentView: PhotoBookViewMode;
  selectedAlbumId: string | null;
  albums: PhotoAlbum[];
  photosCount: number;
  albumStats: Record<string, { count: number; coverUrl?: string }>;
  onSelectAlbums: () => void;
  onSelectAllPhotos: () => void;
  onSelectAlbum: (albumId: string) => void;
}

function ManagePhotoBookMenu({
  currentView,
  selectedAlbumId,
  albums,
  photosCount,
  albumStats,
  onSelectAlbums,
  onSelectAllPhotos,
  onSelectAlbum,
}: ManagePhotoBookMenuProps) {
  return (
    <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs overflow-hidden group">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />

      <div className="pb-3 mb-2 flex items-center justify-between">
        <h2 className="text-sm font-bold font-serif text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Manage my Photo Book</span>
        </h2>
      </div>

      <nav className="space-y-1.5" aria-label="Manage Photo Book Navigation">
        {/* Item 1: Photo Albums */}
        <button
          type="button"
          onClick={onSelectAlbums}
          className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-sans font-semibold transition-all cursor-pointer text-left ${
            currentView === 'albums'
              ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                currentView === 'albums'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Folder className="w-4 h-4" />
            </div>
            <span>Photo Albums</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-sans font-semibold transition-colors ${
              currentView === 'albums'
                ? 'bg-blue-200/60 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            {albums.length}
          </span>
        </button>

        {/* Item 2: All Photographs */}
        <button
          type="button"
          onClick={onSelectAllPhotos}
          className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-sans font-semibold transition-all cursor-pointer text-left ${
            currentView === 'allPhotos'
              ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                currentView === 'allPhotos'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Grid className="w-4 h-4" />
            </div>
            <span>All Photographs</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-sans font-semibold transition-colors ${
              currentView === 'allPhotos'
                ? 'bg-blue-200/60 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
          >
            {photosCount}
          </span>
        </button>
      </nav>

      {/* Quick Album List */}
      {albums.length > 0 && (
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1">
          <div className="px-2 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
            My Albums
          </div>
          <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
            {albums.map((alb) => {
              const isAlbActive = currentView === 'albumDetail' && selectedAlbumId === alb.id;
              const count = albumStats[alb.id]?.count ?? 0;
              return (
                <button
                  key={alb.id}
                  type="button"
                  onClick={() => onSelectAlbum(alb.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-serif transition-all cursor-pointer text-left ${
                    isAlbActive
                      ? 'bg-amber-50 text-amber-900 font-bold border border-amber-200/80'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <span className="truncate">{alb.name}</span>
                  <span
                    className={`text-[10px] font-mono shrink-0 px-1.5 py-0.5 rounded-full ${
                      isAlbActive ? 'bg-amber-200/70 text-amber-900 font-bold' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <AdminComponentTag name="ManagePhotoBookMenu" />
    </div>
  );
}

export default React.memo(ManagePhotoBookMenu);
