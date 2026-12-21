/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  BookOpen,
  Printer,
  Package,
  Home,
  ChevronDown,
  ChevronUp,
  Check,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import type { BookMainMode } from './ManageBookMenu';

export interface BookStudioMobileMenuBarProps {
  mainMode: BookMainMode;
  onSelectMainMode: (mode: BookMainMode) => void;
}

const BOOK_MENU_ITEMS: Array<{
  id: Exclude<BookMainMode, 'intro'>;
  step: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  activeBox: string;
  activeIconBg: string;
  activeCheck: string;
}> = [
  {
    id: 'studio',
    step: '1',
    title: 'Configure Book',
    subtitle: 'Stories, Cover, Front & Back Matter, Trim Size',
    icon: BookOpen,
    activeBox:
      'bg-blue-50/90 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs',
    activeIconBg: 'bg-blue-600 text-white shadow-xs',
    activeCheck: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'publishOrder',
    step: '2',
    title: 'Order & Ship Book',
    subtitle: 'Print Format, Live Pricing & Shipping',
    icon: Printer,
    activeBox:
      'bg-amber-50/90 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800 shadow-xs',
    activeIconBg: 'bg-amber-700 text-white shadow-xs',
    activeCheck: 'text-amber-700 dark:text-amber-400',
  },
  {
    id: 'orderTracking',
    step: '3',
    title: 'Order Tracking',
    subtitle: 'Production Status & Delivery Tracking',
    icon: Package,
    activeBox:
      'bg-indigo-50/90 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800 shadow-xs',
    activeIconBg: 'bg-indigo-600 text-white shadow-xs',
    activeCheck: 'text-indigo-600 dark:text-indigo-400',
  },
];

export default function BookStudioMobileMenuBar({
  mainMode,
  onSelectMainMode,
}: BookStudioMobileMenuBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  const handleSelect = (mode: BookMainMode) => {
    onSelectMainMode(mode);
    setIsOpen(false);
  };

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
          {/* Book Studio Menu Dropdown Button */}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-serif font-bold transition-all cursor-pointer ${
              isOpen
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                : 'bg-white/90 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 shadow-2xs'
            }`}
            aria-expanded={isOpen}
            aria-label="Toggle Book Studio Menu"
          >
            <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Book Menu</span>
            {isOpen ? (
              <ChevronUp className="w-3.5 h-3.5 opacity-70" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            )}
          </button>

          {/* Right-justified Book Studio Home button (displayed when not on Intro overview) */}
          {mainMode !== 'intro' && (
            <button
              type="button"
              onClick={() => handleSelect('intro')}
              title="Back to Book Studio Overview"
              aria-label="Back to Book Studio Overview"
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-serif font-bold bg-white/90 dark:bg-slate-800 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-all shadow-2xs cursor-pointer active:scale-95 shrink-0"
            >
              <Home className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Home</span>
            </button>
          )}
        </div>

        {/* Collapsible Dropdown Menu Items */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="overflow-hidden border-t border-[#DDD6C9]/80 dark:border-slate-700 pt-2.5 space-y-1.5"
            >
              <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest px-2 py-0.5 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-blue-500" />
                <span>Manage my Book</span>
              </div>

              {BOOK_MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = mainMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                      isActive
                        ? `${item.activeBox} font-bold`
                        : 'text-slate-700 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-800/80 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive
                            ? item.activeIconBg
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-tight truncate">
                          {item.step}. {item.title}
                        </div>
                        <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight truncate">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    {isActive && <Check className={`w-4 h-4 shrink-0 ml-2 ${item.activeCheck}`} />}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        <AdminComponentTag name="BookStudioMobileMenuBar" />
      </div>
    </div>
  );
}
