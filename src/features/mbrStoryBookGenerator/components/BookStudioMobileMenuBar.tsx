/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, Printer, Package } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import type { BookMainMode } from './ManageBookMenu';

export interface BookStudioMobileMenuBarProps {
  mainMode: BookMainMode;
  onSelectMainMode: (mode: BookMainMode) => void;
}

export default function BookStudioMobileMenuBar({
  mainMode,
  onSelectMainMode,
}: BookStudioMobileMenuBarProps) {
  return (
    <div className="lg:hidden relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-75" />
      <div
        role="tablist"
        aria-label="StoryBook Generator Sections"
        className="flex flex-wrap items-center gap-1.5 pt-0.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mainMode === 'studio'}
          onClick={() => onSelectMainMode('studio')}
          className={`px-3 py-1.5 rounded-xl text-xs font-sans font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
            mainMode === 'studio'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>1. Configure</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mainMode === 'publishOrder'}
          onClick={() => onSelectMainMode('publishOrder')}
          className={`px-3 py-1.5 rounded-xl text-xs font-sans font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
            mainMode === 'publishOrder'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
          }`}
        >
          <Printer className="w-3.5 h-3.5" />
          <span>2. Order &amp; Ship</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mainMode === 'orderTracking'}
          onClick={() => onSelectMainMode('orderTracking')}
          className={`px-3 py-1.5 rounded-xl text-xs font-sans font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
            mainMode === 'orderTracking'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>3. Orders</span>
        </button>
      </div>
      <AdminComponentTag name="BookStudioMobileMenuBar" />
    </div>
  );
}
