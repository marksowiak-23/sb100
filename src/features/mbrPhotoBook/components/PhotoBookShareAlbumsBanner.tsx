/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldAlert, Users } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

function PhotoBookShareAlbumsBanner() {
  return (
    <div className="relative bg-gradient-to-r from-indigo-50/90 via-blue-50/70 to-[#FAF8F5] dark:from-indigo-950/40 dark:via-slate-900 dark:to-slate-900 border border-indigo-200/70 dark:border-indigo-800/60 rounded-2xl px-4 py-3 shadow-2xs overflow-hidden">
      <div className="flex items-start sm:items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 border border-indigo-200/80 dark:border-indigo-700/60 flex items-center justify-center text-indigo-600 dark:text-indigo-300 shrink-0 mt-0.5 sm:mt-0">
          <Users className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-xs sm:text-sm font-serif font-bold text-slate-900 dark:text-white leading-snug">
            Share Photo Albums with Friends &amp; Family
          </h2>
          <p className="text-xs font-serif text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
            Choose which connection groups can view each collection — look for the{' '}
            <span
              className="inline-flex items-center justify-center align-middle px-1.5 py-0.5 mx-0.5 rounded-md bg-white dark:bg-slate-800 border border-indigo-200/90 dark:border-indigo-700/70 text-indigo-700 dark:text-indigo-300 shadow-2xs"
              title="Album Privacy Settings"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
            </span>{' '}
            icon on each album.
          </p>
        </div>
      </div>
      <AdminComponentTag name="PhotoBookShareAlbumsBanner" />
    </div>
  );
}

export default React.memo(PhotoBookShareAlbumsBanner);
