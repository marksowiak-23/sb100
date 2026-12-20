/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { User, Sliders, Mic, HeartHandshake, Sparkles, ChevronDown, ChevronUp, Check, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { useMemberCredits } from '@/src/services/creditBalanceService';
import ExhaustedCreditsModal from '@/src/components/ExhaustedCreditsModal';

export type ProfileSubTab = 'profile' | 'display-settings' | 'voice-translation' | 'legacy-contacts';

interface ProfileNavigationMenuProps {
  activeSubTab: ProfileSubTab;
  onSelectTab: (tab: ProfileSubTab) => void;
  isProfileDirty?: boolean;
  isSettingsDirty?: boolean;
  variant?: 'both' | 'mobile' | 'desktop';
}

export default function ProfileNavigationMenu({
  activeSubTab,
  onSelectTab,
  isProfileDirty = false,
  isSettingsDirty = false,
  variant = 'both'
}: ProfileNavigationMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { isExhausted: hasExhaustedCredits } = useMemberCredits();
  const [showExhaustedCreditsModal, setShowExhaustedCreditsModal] = useState(false);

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

  const handleSelect = (tab: ProfileSubTab) => {
    if (tab === 'voice-translation' && hasExhaustedCredits) {
      setShowExhaustedCreditsModal(true);
      setIsOpen(false);
      return;
    }
    onSelectTab(tab);
    setIsOpen(false);
  };

  const showMobile = variant === 'both' || variant === 'mobile';
  const showDesktop = variant === 'both' || variant === 'desktop';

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
                aria-label="Toggle Profile Navigation Menu"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Profile Menu</span>
                {isOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 ml-0.5 opacity-70" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-70" />
                )}
              </button>

              {/* Right-justified Profile Home button (displayed when on sub-tabs other than My Profile) */}
              {activeSubTab !== 'profile' && (
                <button
                  type="button"
                  onClick={() => handleSelect('profile')}
                  title="Back to My Profile"
                  aria-label="Back to My Profile"
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-serif font-bold bg-white/90 dark:bg-slate-800 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-all shadow-2xs cursor-pointer active:scale-95 shrink-0"
                >
                  <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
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
                  Profile Navigation
                </div>

                {/* Option 1: My Profile */}
                <button
                  type="button"
                  onClick={() => handleSelect('profile')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                    activeSubTab === 'profile'
                      ? 'bg-blue-50/90 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/80 dark:border-blue-800 shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      activeSubTab === 'profile'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold leading-tight">My Profile</div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight">
                        Demographics & Biography
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {isProfileDirty && (
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes" />
                    )}
                    {activeSubTab === 'profile' && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                </button>

                {/* Option 2: My Profile Display Settings */}
                <button
                  type="button"
                  onClick={() => handleSelect('display-settings')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                    activeSubTab === 'display-settings'
                      ? 'bg-blue-50/90 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/80 dark:border-blue-800 shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      activeSubTab === 'display-settings'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      <Sliders className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold leading-tight">My Profile Display Settings</div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight">
                        Public & Section Visibility
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {isSettingsDirty && (
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes" />
                    )}
                    {activeSubTab === 'display-settings' && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                </button>

                {/* Option 3: My Voice Translation */}
                <button
                  type="button"
                  onClick={() => handleSelect('voice-translation')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                    hasExhaustedCredits
                      ? 'opacity-60 text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      : activeSubTab === 'voice-translation'
                      ? 'bg-blue-50/90 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold border border-blue-200/80 dark:border-blue-800 shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent'
                  }`}
                  title={hasExhaustedCredits ? 'Credits exhausted - click to purchase via My Account' : undefined}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      hasExhaustedCredits
                        ? 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                        : activeSubTab === 'voice-translation'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      {hasExhaustedCredits ? <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> : <Mic className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold leading-tight flex items-center gap-1.5">
                        <span>My Voice Translation</span>
                        {hasExhaustedCredits && (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 font-normal">
                            0 Credits
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight">
                        Personal AI Voice Cloning
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {activeSubTab === 'voice-translation' && !hasExhaustedCredits && (
                      <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    )}
                  </div>
                </button>

                {/* Option 4: My Legacy Contacts */}
                <button
                  type="button"
                  onClick={() => handleSelect('legacy-contacts')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs font-serif transition-all cursor-pointer ${
                    activeSubTab === 'legacy-contacts'
                      ? 'bg-amber-50/90 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-bold border border-amber-200/80 dark:border-amber-800 shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      activeSubTab === 'legacy-contacts'
                        ? 'bg-amber-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      <HeartHandshake className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold leading-tight">My Legacy Contacts</div>
                      <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans leading-tight">
                        Memorial Contacts & Custodians
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {activeSubTab === 'legacy-contacts' && (
                      <Check className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    )}
                  </div>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          <AdminComponentTag name="ProfileNavigationMenu.tsx" />
        </div>
      </div>
      )}

      {/* ========================================================================= */}
      {/* 2. DESKTOP VIEW: Sidebar Navigation Panel (>= lg)                        */}
      {/* ========================================================================= */}
      {showDesktop && (
      <div className="hidden lg:block relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs overflow-hidden group">
        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-60 group-hover:opacity-100 transition-opacity" />
        <AdminComponentTag name="ProfileNavigationMenu.tsx" />
        {/* Menu Header */}
        <div className="pb-4 mb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold font-serif text-slate-800 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>Profile Navigation</span>
          </h2>
        </div>

        {/* Navigation Items List */}
        <nav className="space-y-1.5" aria-label="Profile Navigation">
          {/* Menu Item 1: My Profile */}
          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-serif font-bold transition-all cursor-pointer text-left ${
              activeSubTab === 'profile'
                ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  activeSubTab === 'profile'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <User className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold font-serif text-slate-900 dark:text-white">My Profile</div>
                <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">Demographics & Biography</div>
              </div>
            </div>
            {isProfileDirty && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes in profile" />
            )}
          </button>

          {/* Menu Item 2: My Profile Display Settings */}
          <button
            type="button"
            onClick={() => onSelectTab('display-settings')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-serif font-bold transition-all cursor-pointer text-left ${
              activeSubTab === 'display-settings'
                ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  activeSubTab === 'display-settings'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold font-serif text-slate-900 dark:text-white">My Profile Display Settings</div>
                <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">Public & Section Visibility</div>
              </div>
            </div>
            {isSettingsDirty && (
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Unsaved changes in display settings" />
            )}
          </button>

          {/* Menu Item 3: My Voice Translation */}
          <button
            type="button"
            onClick={() => {
              if (hasExhaustedCredits) {
                setShowExhaustedCreditsModal(true);
                return;
              }
              onSelectTab('voice-translation');
            }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-serif font-bold transition-all cursor-pointer text-left ${
              hasExhaustedCredits
                ? 'opacity-65 text-slate-400 dark:text-slate-500 hover:bg-slate-100/50 dark:hover:bg-slate-800/40 border border-transparent'
                : activeSubTab === 'voice-translation'
                ? 'bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
            }`}
            title={hasExhaustedCredits ? 'Credits exhausted - click to purchase via My Account' : undefined}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  hasExhaustedCredits
                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-400'
                    : activeSubTab === 'voice-translation'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {hasExhaustedCredits ? <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" /> : <Mic className="w-4 h-4" />}
              </div>
              <div>
                <div className="text-xs font-bold font-serif text-slate-900 dark:text-white flex items-center gap-1.5">
                  <span>My Voice Translation</span>
                  {hasExhaustedCredits && (
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 font-normal">
                      0 Credits
                    </span>
                  )}
                </div>
                <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">Personal AI Voice Cloning</div>
              </div>
            </div>
          </button>

          {/* Menu Item 4: My Legacy Contacts */}
          <button
            type="button"
            onClick={() => onSelectTab('legacy-contacts')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs font-serif font-bold transition-all cursor-pointer text-left ${
              activeSubTab === 'legacy-contacts'
                ? 'bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                  activeSubTab === 'legacy-contacts'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <HeartHandshake className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold font-serif text-slate-900 dark:text-white">My Legacy Contacts</div>
                <div className="text-[10px] font-normal text-slate-500 dark:text-slate-400 font-sans">Memorial Contacts & Custodians</div>
              </div>
            </div>
          </button>
        </nav>
      </div>
      )}

      <ExhaustedCreditsModal
        isOpen={showExhaustedCreditsModal}
        onClose={() => setShowExhaustedCreditsModal(false)}
        actionAttempted="Voice Translation"
      />
    </>
  );
}
