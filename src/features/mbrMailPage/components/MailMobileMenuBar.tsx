/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Mail,
  Inbox,
  Send,
  Plus,
  ChevronDown,
  ChevronUp,
  Check,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { MailFolder } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface MailMobileMenuBarProps {
  activeFolder: MailFolder;
  inboxUnreadBadge: number;
  onSelectFolder: (folder: MailFolder) => void;
  onCompose: () => void;
}

export default function MailMobileMenuBar({
  activeFolder,
  inboxUnreadBadge,
  onSelectFolder,
  onCompose,
}: MailMobileMenuBarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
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

  const handleSelect = (folder: MailFolder) => {
    onSelectFolder(folder);
    setIsOpen(false);
  };

  const menuItems: Array<{
    id: MailFolder;
    label: string;
    icon: React.ElementType;
    badge?: number;
    colorClass: string;
  }> = [
    {
      id: 'inbox',
      label: 'Inbox',
      icon: Inbox,
      badge: inboxUnreadBadge > 0 ? inboxUnreadBadge : undefined,
      colorClass: 'text-blue-600 dark:text-blue-400',
    },
    {
      id: 'sent',
      label: 'Sent',
      icon: Send,
      colorClass: 'text-indigo-600 dark:text-indigo-400',
    },
  ];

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
          {/* Menu Dropdown Button */}
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-sans font-semibold transition-all cursor-pointer ${
              isOpen
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                : 'bg-white/90 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 shadow-2xs'
            }`}
            aria-expanded={isOpen}
            aria-label="Messaging Menu"
          >
            <Mail className="w-4 h-4 text-blue-500 shrink-0" />
            <span>Menu</span>
            {inboxUnreadBadge > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                  isOpen
                    ? 'bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900'
                    : 'bg-rose-100 text-rose-700'
                }`}
              >
                {inboxUnreadBadge}
              </span>
            )}
            {isOpen ? (
              <ChevronUp className="w-3.5 h-3.5 ml-0.5 opacity-70" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-70" />
            )}
          </button>

          {/* Right-side Compose Button (shown only on Inbox) */}
          {activeFolder === 'inbox' && (
            <button
              type="button"
              onClick={onCompose}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-sans font-bold shrink-0 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          )}
        </div>

        {/* Dropdown Menu Items */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="overflow-hidden border-t border-[#EFECE7] dark:border-slate-800 pt-2.5"
            >
              {/* Section Header */}
              <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest px-2 py-1 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-blue-500" />
                <span>Messaging Folders</span>
              </div>

              {/* Options: Inbox & Sent */}
              <div className="flex flex-col gap-1.5 mt-1 pl-3">
                {menuItems.map((item) => {
                  const ItemIcon = item.icon;
                  const isActive = activeFolder === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left text-xs font-sans font-semibold transition-all cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-bold shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ItemIcon
                          className={`w-4 h-4 shrink-0 ${
                            isActive
                              ? 'text-amber-400 dark:text-amber-600'
                              : item.colorClass
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.badge !== undefined && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                              isActive
                                ? 'bg-white/20 dark:bg-slate-900/20 text-white dark:text-slate-900'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                        {isActive && (
                          <Check className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600 shrink-0" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AdminComponentTag name="MailMobileMenuBar" />
      </div>
    </div>
  );
}
