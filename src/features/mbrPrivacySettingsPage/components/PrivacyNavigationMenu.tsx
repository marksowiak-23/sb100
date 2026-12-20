/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  ShieldCheck,
  Users,
  UserCheck,
  BookOpen,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { AccessTabMode } from '../types';

interface PrivacyNavigationMenuProps {
  activeTab: AccessTabMode;
  onSelectTab: (tab: AccessTabMode) => void;
  totalActiveGroups: number;
  totalActiveMembers: number;
  totalAccessibleStories: number;
  variant?: 'both' | 'mobile' | 'desktop';
}

export default function PrivacyNavigationMenu({
  activeTab,
  onSelectTab,
  totalActiveGroups,
  totalActiveMembers,
  totalAccessibleStories,
  variant = 'both',
}: PrivacyNavigationMenuProps) {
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

  const handleSelect = (tab: AccessTabMode) => {
    onSelectTab(tab);
    setIsOpen(false);
  };

  const showMobile = variant === 'both' || variant === 'mobile';
  const showDesktop = variant === 'both' || variant === 'desktop';

  const navItems: Array<{
    id: AccessTabMode;
    title: string;
    subtitle: string;
    icon: React.ElementType;
    count: number;
    activeBox: string;
    activeIconBg: string;
    activeCheck: string;
  }> = [
    {
      id: 'by-group',
      title: 'By Group',
      subtitle: 'Access by Connection Group',
      icon: Users,
      count: totalActiveGroups,
      activeBox:
        'bg-indigo-50/90 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800 shadow-xs',
      activeIconBg: 'bg-indigo-600 text-white shadow-xs',
      activeCheck: 'text-indigo-600 dark:text-indigo-400',
    },
    {
      id: 'by-member',
      title: 'By Member',
      subtitle: 'Access by Connected Member',
      icon: UserCheck,
      count: totalActiveMembers,
      activeBox:
        'bg-emerald-50/90 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 shadow-xs',
      activeIconBg: 'bg-emerald-600 text-white shadow-xs',
      activeCheck: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      id: 'by-story',
      title: 'By Story',
      subtitle: 'Permissions per Story',
      icon: BookOpen,
      count: totalAccessibleStories,
      activeBox:
        'bg-amber-50/90 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800 shadow-xs',
      activeIconBg: 'bg-amber-600 text-white shadow-xs',
      activeCheck: 'text-amber-600 dark:text-amber-400',
    },
  ];

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. MOBILE VIEW: Sticky Collapsible Dropdown Navigation (< lg)             */}
      {/* ========================================================================= */}
      {showMobile && (
        <div
          ref={dropdownRef}
          className="block lg:hidden sticky top-16 z-30 -mt-2.5 sm:-mt-6 md:-mt-8 -mx-1.5 sm:-mx-4 md:-mx-12 w-[calc(100%+0.75rem)] sm:w-[calc(100%+2rem)] md:w-[calc(100%+6rem)]"
        >
          <div className="bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-x border-[#DDD6C9] dark:border-slate-700 rounded-b-2xl rounded-t-none px-3 py-2.5 sm:px-4 sm:py-3 shadow-sm relative overflow-hidden group">
            {/* Top Accent Line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />

            {/* Mobile Header & Dropdown Trigger Button */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-serif font-bold transition-all cursor-pointer ${
                  isOpen
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'bg-white/90 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 shadow-2xs'
                }`}
                aria-expanded={isOpen}
                aria-label="Toggle Story Privacy Navigation Menu"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Privacy Menu</span>
                {isOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 ml-0.5 opacity-70" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-70" />
                )}
              </button>

              {/* Right-justified Privacy Home button (displayed when not on default By Group) */}
              {activeTab !== 'by-group' && (
                <button
                  type="button"
                  onClick={() => handleSelect('by-group')}
                  title="Back to Story Privacy Home"
                  aria-label="Back to Story Privacy Home"
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-serif font-bold bg-white/90 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/70 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-all shadow-2xs cursor-pointer active:scale-95 shrink-0"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <span>Home</span>
                </button>
              )}
            </div>

            {/* Collapsible Dropdown Options */}
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                  className="overflow-hidden border-t border-[#DDD6C9]/80 dark:border-slate-700 pt-2.5 space-y-1.5"
                >
                  <div className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-2 py-0.5">
                    Story Access Views
                  </div>

                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                          isActive
                            ? `${item.activeBox} font-bold`
                            : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/80 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isActive
                                ? item.activeIconBg
                                : 'bg-white/80 dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold leading-tight truncate">{item.title}</div>
                            <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight truncate">
                              {item.subtitle}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          <span className="px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400">
                            {item.count}
                          </span>
                          {isActive && <Check className={`w-4 h-4 ${item.activeCheck}`} />}
                        </div>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            <AdminComponentTag name="PrivacyNavigationMenu" />
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. DESKTOP VIEW: Left Sidebar Navigation Menu (>= lg)                     */}
      {/* ========================================================================= */}
      {showDesktop && (
        <div
          data-coach-mark="privacy-tabs"
          className="hidden lg:block relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs overflow-hidden group"
        >
          {/* Top Accent Line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />

          <div className="pb-4 mb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-bold font-serif text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>My Story Privacy</span>
            </h2>
          </div>

          <nav className="space-y-1.5" aria-label="Story Privacy Views Navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs font-serif font-bold transition-all cursor-pointer text-left ${
                    isActive
                      ? item.activeBox
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        isActive
                          ? item.activeIconBg
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold font-serif text-slate-900 dark:text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <span className="ml-2 px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </nav>

          <AdminComponentTag name="PrivacyNavigationMenu" />
        </div>
      )}
    </>
  );
}
