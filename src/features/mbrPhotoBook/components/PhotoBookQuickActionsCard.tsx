/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Upload, FolderPlus } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface PhotoBookQuickActionsCardProps {
  isSandbox?: boolean;
  onUploadPhotos: () => void;
  onCreateAlbum: () => void;
}

function PhotoBookQuickActionsCard({
  isSandbox = false,
  onUploadPhotos,
  onCreateAlbum,
}: PhotoBookQuickActionsCardProps) {
  return (
    <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs overflow-hidden space-y-3">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 opacity-70" />
      <div>
        <h3 className="font-serif text-sm font-bold text-slate-800 dark:text-white">
          Build Your Collection
        </h3>
        <p className="text-[11px] font-serif text-slate-500 mt-0.5 leading-relaxed">
          Add cherished photographs or organize them into themed heirloom albums.
        </p>
      </div>
      <div className="space-y-2">
        <button
          type="button"
          onClick={onUploadPhotos}
          className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-sans font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Photos</span>
        </button>
        <button
          type="button"
          onClick={onCreateAlbum}
          className="w-full py-2.5 px-4 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-sans font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5 text-amber-700" />
          <span>Create New Album</span>
        </button>
      </div>
      {isSandbox && (
        <div className="pt-1 text-center">
          <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-amber-800 bg-amber-100/80 border border-amber-200 px-2.5 py-0.5 rounded-full">
            Sandbox Mode
          </span>
        </div>
      )}
      <AdminComponentTag name="PhotoBookQuickActionsCard" />
    </div>
  );
}

export default React.memo(PhotoBookQuickActionsCard);
