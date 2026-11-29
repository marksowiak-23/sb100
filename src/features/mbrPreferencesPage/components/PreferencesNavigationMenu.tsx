/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Feather, Sliders, Bell, Sparkles, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { PreferencesSubTab } from '../types';

interface PreferencesNavigationMenuProps {
  activeSubTab: PreferencesSubTab;
  onSelectTab: (tab: PreferencesSubTab) => void;
  isStoryMateDirty: boolean;
  isWorkspaceDirty: boolean;
  isNotificationsDirty?: boolean;
}

export default function PreferencesNavigationMenu({
  activeSubTab,
  onSelectTab,
  isStoryMateDirty,
  isWorkspaceDirty,
  isNotificationsDirty = false
}: PreferencesNavigationMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close mobile dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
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

  const activeTitle =
    activeSubTab === 'story-mate'
      ? 'My Story Mate'
      : activeSubTab === 'notifications'
      ? 'My Notifications'
      : 'My Workspace';
  const ActiveIcon =
    activeSubTab === 'story-mate'
      ? Feather
      : activeSubTab === 'notifications'
      ? Bell
      : Sliders;
  const isCurrentDirty =
    activeSubTab === 'story-mate'
      ? isStoryMateDirty
      : activeSubTab === 'notifications'
      ? isNotificationsDirty
      : isWorkspaceDirty;
  const hasAnyDirty = isStoryMateDirty || isWorkspaceDirty || isNotificationsDirty;

  const handleSelect = (tab: PreferencesSubTab) => {
    onSelectTab(tab);
    setIsOpen(false);
  };

  return (
    <div className="relative w-full">
      <AdminComponentTag name="PreferencesNavigationMenu.tsx" />

      {/* ========================================================================= */}
      {/* 1. MOBILE VIEW: Collapsible Dropdown Navigation (< lg)                   */}
      {/* ========================================================================= */}
      <div ref={dropdownRef} className="block lg:hidden w-full relative z-20">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-xs">
          {/* Mobile Header & Dropdown Trigger Button */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-serif font-bold transition-all cursor-pointer ${
                isOpen
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              aria-expanded={isOpen}
              aria-label="Toggle Preferences Navigation Menu"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Menu</span>
              {isOpen ? (
                <ChevronUp className="w-3.5 h-3.5 ml-0.5 opacity-70" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-70" />
              )}
            </button>

            {/* Current Active Selection Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 rounded-xl min-w-0">
              <ActiveIcon className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="text-xs font-serif font-semibold text-slate-800 dark:text-slate-200 truncate">
                {activeTitle}
              </span>
              {isCurrentDirty && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" title="Unsaved changes" />
              )}
            </div>
          </div>

          {/* Collapsible Dropdown Options */}
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                transition={{ duration: 0.2, ease: 'easeInOut' }}
                className="overflow-hidden border-t border-slate-100 dark:border-slate-800 pt-2.5 space-y-1.5"
              >
                <div className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-2 py-0.5">
                  My Preferences
                </div>

                {/* Option 1: My Story Mate */}
                <button
                  type="button"
                  onClick={() => handleSelect('story-mate')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                    activeSubTab === 'story-mate'
                      ? 'bg-blue-50/90 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/80 dark:border-blue-800 shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      activeSubTab === 'story-mate'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      <Feather className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold leading-tight">My Story Mate</div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight">
                        Story Craft Assistant Persona
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {isStoryMateDirty && (
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes" />
                    )}
                    {activeSubTab === 'story-mate' && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                </button>

                {/* Option 2: My Workspace */}
                <button
                  type="button"
                  onClick={() => handleSelect('workspace')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                    activeSubTab === 'workspace'
                      ? 'bg-blue-50/90 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/80 dark:border-blue-800 shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      activeSubTab === 'workspace'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      <Sliders className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold leading-tight">My Workspace</div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight">
                        Workspace & UI Preferences
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {isWorkspaceDirty && (
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes" />
                    )}
                    {activeSubTab === 'workspace' && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                </button>

                {/* Option 3: My Notifications */}
                <button
                  type="button"
                  onClick={() => handleSelect('notifications')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                    activeSubTab === 'notifications'
                      ? 'bg-blue-50/90 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/80 dark:border-blue-800 shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      activeSubTab === 'notifications'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      <Bell className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold leading-tight">My Notifications</div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight">
                        Connection &amp; Story Alerts
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {isNotificationsDirty && (
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes" />
                    )}
                    {activeSubTab === 'notifications' && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. DESKTOP VIEW: Sidebar Navigation Panel (>= lg)                        */}
      {/* ========================================================================= */}
      <div className="hidden lg:block relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
        {/* Menu Header */}
        <div className="pb-4 mb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold font-serif text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>My Preferences</span>
          </h2>
        </div>

        {/* Navigation Items List */}
        <nav className="space-y-1.5" aria-label="Preferences Navigation">
          {/* Menu Item 1: My Story Mate */}
          <button
            type="button"
            onClick={() => onSelectTab('story-mate')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-serif font-bold transition-all cursor-pointer text-left ${
              activeSubTab === 'story-mate'
                ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  activeSubTab === 'story-mate'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Feather className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold font-serif text-slate-900 dark:text-white">My Story Mate</div>
                <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">Story Craft Assistant Persona</div>
              </div>
            </div>
            {isStoryMateDirty && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes in Story Mate" />
            )}
          </button>

          {/* Menu Item 2: My Workspace */}
          <button
            type="button"
            onClick={() => onSelectTab('workspace')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-serif font-bold transition-all cursor-pointer text-left ${
              activeSubTab === 'workspace'
                ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  activeSubTab === 'workspace'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold font-serif text-slate-900 dark:text-white">My Workspace</div>
                <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">Workspace & UI Preferences</div>
              </div>
            </div>
            {isWorkspaceDirty && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes in workspace" />
            )}
          </button>

          {/* Menu Item 3: My Notifications */}
          <button
            type="button"
            onClick={() => onSelectTab('notifications')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-serif font-bold transition-all cursor-pointer text-left ${
              activeSubTab === 'notifications'
                ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  activeSubTab === 'notifications'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold font-serif text-slate-900 dark:text-white">My Notifications</div>
                <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">Connection &amp; Story Alerts</div>
              </div>
            </div>
            {isNotificationsDirty && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes in notifications" />
            )}
          </button>
        </nav>
      </div>
    </div>
  );
}
