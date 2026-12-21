/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BookOpen,
  Printer,
  Package,
  Sparkles,
  Home,
  Layers,
  LayoutGrid,
  Palette,
  BookMarked,
  Award,
  Type,
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export type BookMainMode = 'intro' | 'studio' | 'publishOrder' | 'orderTracking';
export type BookConfigTab = 'curator' | 'infoCards' | 'cover' | 'frontMatter' | 'backMatter' | 'printFormat';

export interface ManageBookMenuProps {
  mainMode: BookMainMode;
  activeTab: BookConfigTab;
  onSelectMainMode: (mode: BookMainMode) => void;
  onSelectConfigTab: (tab: BookConfigTab) => void;
}

function ManageBookMenu({
  mainMode,
  activeTab,
  onSelectMainMode,
  onSelectConfigTab,
}: ManageBookMenuProps) {
  return (
    <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs overflow-hidden group">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />

      <div className="pb-3 mb-2 flex items-center justify-between">
        <h2 className="text-sm font-bold font-serif text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Manage my Book</span>
        </h2>
        <button
          type="button"
          onClick={() => onSelectMainMode('intro')}
          title="Book Studio Overview"
          aria-label="Book Studio Overview"
          className={`p-1.5 rounded-xl transition-all cursor-pointer ${
            mainMode === 'intro'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-500 hover:text-blue-600 hover:bg-blue-50'
          }`}
        >
          <Home className="w-3.5 h-3.5" />
        </button>
      </div>

      <nav role="tablist" aria-label="StoryBook Generator Sections" className="space-y-1.5">
        {/* Step 1: Configure Book */}
        <button
          type="button"
          role="tab"
          aria-selected={mainMode === 'studio'}
          onClick={() => onSelectMainMode('studio')}
          className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-sans font-semibold transition-all cursor-pointer text-left ${
            mainMode === 'studio'
              ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                mainMode === 'studio'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <BookOpen className="w-4 h-4" />
            </div>
            <span className="truncate">Configure Book</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
              mainMode === 'studio'
                ? 'bg-blue-200/60 text-blue-800'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            1
          </span>
        </button>

        {/* Step 2: Order and Ship Book */}
        <button
          type="button"
          role="tab"
          aria-selected={mainMode === 'publishOrder'}
          onClick={() => onSelectMainMode('publishOrder')}
          className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-sans font-semibold transition-all cursor-pointer text-left ${
            mainMode === 'publishOrder'
              ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                mainMode === 'publishOrder'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Printer className="w-4 h-4" />
            </div>
            <span className="truncate">Order &amp; Ship Book</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
              mainMode === 'publishOrder'
                ? 'bg-blue-200/60 text-blue-800'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            2
          </span>
        </button>

        {/* Step 3: Order Status and Tracking */}
        <button
          type="button"
          role="tab"
          aria-selected={mainMode === 'orderTracking'}
          onClick={() => onSelectMainMode('orderTracking')}
          className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-sans font-semibold transition-all cursor-pointer text-left ${
            mainMode === 'orderTracking'
              ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                mainMode === 'orderTracking'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              <Package className="w-4 h-4" />
            </div>
            <span className="truncate">Order Tracking</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
              mainMode === 'orderTracking'
                ? 'bg-blue-200/60 text-blue-800'
                : 'bg-slate-100 text-slate-500'
            }`}
          >
            3
          </span>
        </button>
      </nav>

      {/* Quick Studio Sections Jump List */}
      {mainMode === 'studio' && (
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-1">
          <div className="px-2 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
            Book Sections
          </div>
          {[
            { id: 'curator', label: '1. Stories & Topics', icon: Layers },
            { id: 'infoCards', label: '2. Info Cards', icon: LayoutGrid },
            { id: 'cover', label: '3. Book Cover', icon: Palette },
            { id: 'frontMatter', label: '4. Front Matter', icon: BookMarked },
            { id: 'backMatter', label: '5. Back Matter', icon: Award },
            { id: 'printFormat', label: '6. Print & Trim Size', icon: Type },
          ].map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectConfigTab(t.id as BookConfigTab)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-serif transition-all cursor-pointer text-left ${
                  isActive
                    ? 'bg-amber-50 text-amber-900 font-bold border border-amber-200/80'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-amber-700' : 'text-slate-400'}`} />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      )}

      <AdminComponentTag name="ManageBookMenu" />
    </div>
  );
}

export default React.memo(ManageBookMenu);
