/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Compass,
  Feather,
  BookOpen,
  Users,
  Coins,
  ShieldCheck,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Check,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { HELP_CATEGORIES, HelpCategoryId } from '../constants/helpContent';

const CATEGORY_ICONS: Record<HelpCategoryId, React.ComponentType<{ className?: string }>> = {
  'getting-started': Compass,
  'stories-authoring': Feather,
  'books-audio': BookOpen,
  'connections-messaging': Users,
  'account-credits': Coins,
  'privacy-security': ShieldCheck,
};

interface HelpNavigationMenuProps {
  activeCategory: HelpCategoryId;
  onSelectCategory: (cat: HelpCategoryId) => void;
  countsByCategory: Record<HelpCategoryId, number>;
  showSupportForm?: boolean;
  variant?: 'both' | 'mobile' | 'desktop';
}

export default function HelpNavigationMenu({
  activeCategory,
  onSelectCategory,
  countsByCategory,
  showSupportForm = false,
  variant = 'both',
}: HelpNavigationMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSelect = (cat: HelpCategoryId) => {
    onSelectCategory(cat);
    setIsOpen(false);
  };

  const showMobile = variant === 'both' || variant === 'mobile';
  const showDesktop = variant === 'both' || variant === 'desktop';
  const isAtHome = activeCategory === 'getting-started' && !showSupportForm;

  return (
    <>
      {/* Mobile Sticky Collapsible Dropdown (< lg) */}
      {showMobile && (
        <div
          ref={dropdownRef}
          className="block lg:hidden sticky top-16 z-30 -mt-2.5 sm:-mt-6 md:-mt-8 -mx-1.5 sm:-mx-4 md:-mx-12 w-[calc(100%+0.75rem)] sm:w-[calc(100%+2rem)] md:w-[calc(100%+6rem)]"
        >
          <div className="bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-x border-[#DDD6C9] dark:border-slate-700 rounded-b-2xl rounded-t-none px-3 py-2.5 sm:px-4 sm:py-3 shadow-sm relative overflow-hidden group">
            {/* Top Accent Line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />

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
                aria-label="Toggle Help Navigation Menu"
              >
                <HelpCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Help Menu</span>
                {isOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 ml-0.5 opacity-70" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-70" />
                )}
              </button>

              {/* Right-justified Help Home button (displayed when not on default Getting Started view) */}
              {!isAtHome && (
                <button
                  type="button"
                  onClick={() => handleSelect('getting-started')}
                  title="Back to Help Center Home"
                  aria-label="Back to Help Center Home"
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-serif font-bold bg-white/90 dark:bg-slate-800 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-all shadow-2xs cursor-pointer active:scale-95 shrink-0"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span>Home</span>
                </button>
              )}
            </div>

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
                    Help Topics
                  </div>
                  {HELP_CATEGORIES.map((cat) => {
                    const Icon = CATEGORY_ICONS[cat.id];
                    const isActive = activeCategory === cat.id && !showSupportForm;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleSelect(cat.id)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                          isActive
                            ? `${cat.activeBox} font-bold`
                            : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800/80 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isActive ? cat.activeIconBg : 'bg-white/80 dark:bg-slate-800 text-slate-500'}`}>
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold leading-tight truncate">{cat.title}</div>
                            <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight truncate">
                              {cat.subtitle}
                            </div>
                          </div>
                        </div>
                        {isActive && <Check className={`w-4 h-4 shrink-0 ml-2 ${cat.activeCheck}`} />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>

            <AdminComponentTag name="HelpNavigationMenu" />
          </div>
        </div>
      )}

      {/* Desktop Sidebar Navigation (>= lg) */}
      {showDesktop && (
        <div className="hidden lg:block relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
          <div className="pb-4 mb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-bold font-serif text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>Help Topics</span>
            </h2>
          </div>

          <nav className="space-y-1.5" aria-label="Help Topics Navigation">
            {HELP_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id];
              const isActive = activeCategory === cat.id && !showSupportForm;
              const count = countsByCategory[cat.id] || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs font-serif font-bold transition-all cursor-pointer text-left ${
                    isActive
                      ? cat.activeBox
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${isActive ? cat.activeIconBg : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold font-serif text-slate-900 dark:text-white truncate">{cat.title}</div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans truncate">
                        {cat.subtitle}
                      </div>
                    </div>
                  </div>
                  <span className="ml-2 px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 shrink-0">
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>

          <AdminComponentTag name="HelpNavigationMenu" />
        </div>
      )}
    </>
  );
}
