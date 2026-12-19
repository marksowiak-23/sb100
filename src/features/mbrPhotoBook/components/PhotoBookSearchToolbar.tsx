/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Search } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import type { PhotoBookViewMode } from './ManagePhotoBookMenu';

export interface PhotoBookSearchToolbarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  currentView?: PhotoBookViewMode;
  albumsCount?: number;
  currentPhotosCount?: number;
}

function PhotoBookSearchToolbar({
  searchQuery,
  onSearchChange,
}: PhotoBookSearchToolbarProps) {
  return (
    <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60" />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search photos, captions, or stories..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-8 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-serif"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>
      <AdminComponentTag name="PhotoBookSearchToolbar" />
    </div>
  );
}

export default React.memo(PhotoBookSearchToolbar);
