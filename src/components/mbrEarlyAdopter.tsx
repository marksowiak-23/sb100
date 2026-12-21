/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  Sparkles,
  Coins,
  Mic,
  Image as ImageIcon,
  X,
  Crown
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { playUiSound } from '@/src/services/soundService';

export interface MbrEarlyAdopterProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: 'welcome' | 'badge';
  memberFirstName?: string;
  onStartWriting?: () => void;
  onViewAccount?: () => void;
}

export type mbrEarlyAdopterProps = MbrEarlyAdopterProps;

export default function MbrEarlyAdopter({
  isOpen,
  onClose,
  mode = 'welcome',
  memberFirstName,
  onStartWriting,
  onViewAccount,
}: MbrEarlyAdopterProps) {
  const isWelcomeMode = mode === 'welcome';

  useEffect(() => {
    if (isOpen) {
      playUiSound('CREDIT_PURCHASE');
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-md"
          />

          {/* Dialog Window */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            className="relative z-10 w-full max-w-xl max-h-[90dvh] flex flex-col bg-[#FDFCFB] dark:bg-slate-900 rounded-3xl shadow-[0_28px_80px_-12px_rgba(15,23,42,0.55)] border border-amber-300/60 dark:border-amber-700/50 ring-1 ring-amber-400/20 overflow-hidden"
          >
            {/* Top Gold Shimmer Bar */}
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 shrink-0" />

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              title="Close"
              className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 w-8 h-8 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/25 text-white border border-white/20 backdrop-blur-xs transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Hero Banner */}
            <div className="relative shrink-0 px-5 sm:px-8 pt-6 pb-5 sm:pt-8 sm:pb-6 bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#1E1B4B] text-white text-center overflow-hidden">
              {/* Ambient Gold & Indigo Glows */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-40 bg-amber-400/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute -bottom-10 -right-10 w-44 h-44 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 flex flex-col items-center">
                {/* Founding Early Adopter Medallion */}
                <div className="relative mb-2.5 sm:mb-3.5">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center shadow-[0_0_30px_rgba(251,191,36,0.45)] ring-4 ring-amber-300/25">
                    {isWelcomeMode ? <Crown className="w-6 h-6 sm:w-8 sm:h-8" /> : <Award className="w-6 h-6 sm:w-8 sm:h-8" />}
                  </div>
                  <span className="absolute -bottom-1.5 -right-1.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-[#0F172A] shadow-sm">
                    <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  </span>
                </div>

                {/* Status Pill */}
                <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-mono font-bold uppercase tracking-widest bg-amber-400/15 text-amber-300 border border-amber-400/35 mb-2">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  {isWelcomeMode ? 'Founding Early Adopter · Welcome Gift' : 'Founding Early Adopter · Member Status'}
                </span>

                {/* Headline */}
                <h2 className="font-serif text-xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                  {isWelcomeMode
                    ? `Welcome to BackStory${memberFirstName ? `, ${memberFirstName}` : ''}!`
                    : 'Your Early Adopter Benefits'}
                </h2>

                {/* Subcopy */}
                <p className="mt-2 text-xs sm:text-sm font-serif text-slate-300 max-w-md leading-relaxed">
                  {isWelcomeMode
                    ? 'Thank you for joining us as a Founding Early Adopter. To celebrate the start of your storytelling journey, your account has been unlocked with complimentary starter AI creative credits.'
                    : 'As a Founding Early Adopter of BackStory, your account includes our complete suite of complimentary starter AI creative credits.'}
                </p>
              </div>
            </div>

            {/* Body: 3 Starter Credit Gift Cards */}
            <div className="overflow-y-auto px-4 sm:px-8 py-4 sm:py-6 space-y-4">
              {/* 3 Starter Credit Cards (compact horizontal rows on mobile, 3-col cards on desktop) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                {/* 1,500 AI Story Credits */}
                <div className="p-3 sm:p-3.5 rounded-2xl bg-white dark:bg-slate-800/70 border border-amber-200/80 dark:border-amber-800/50 shadow-2xs flex flex-row sm:flex-col items-center sm:text-center gap-3 sm:gap-1.5">
                  <div className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                    <Coins className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0 sm:flex-initial">
                    <div className="flex items-baseline sm:flex-col sm:items-center gap-1.5 sm:gap-1">
                      <div className="font-serif text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 leading-none">
                        1,500
                      </div>
                      <div className="text-xs sm:text-[11px] font-serif font-bold text-slate-800 dark:text-white leading-tight">
                        AI Story Credits
                      </div>
                    </div>
                    <p className="text-[11px] sm:text-[10px] font-sans text-slate-500 dark:text-slate-400 leading-snug mt-0.5 sm:mt-1">
                      AI Co-Writing, Story PDFs &amp; Heirloom Books
                    </p>
                  </div>
                </div>

                {/* 25 AI Voice Credits */}
                <div className="p-3 sm:p-3.5 rounded-2xl bg-white dark:bg-slate-800/70 border border-purple-200/80 dark:border-purple-800/50 shadow-2xs flex flex-row sm:flex-col items-center sm:text-center gap-3 sm:gap-1.5">
                  <div className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0">
                    <Mic className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0 sm:flex-initial">
                    <div className="flex items-baseline sm:flex-col sm:items-center gap-1.5 sm:gap-1">
                      <div className="font-serif text-xl sm:text-2xl font-black text-purple-600 dark:text-purple-400 leading-none">
                        25
                      </div>
                      <div className="text-xs sm:text-[11px] font-serif font-bold text-slate-800 dark:text-white leading-tight">
                        AI Voice Credits
                      </div>
                    </div>
                    <p className="text-[11px] sm:text-[10px] font-sans text-slate-500 dark:text-slate-400 leading-snug mt-0.5 sm:mt-1">
                      Narrate stories in your cloned or studio voice
                    </p>
                  </div>
                </div>

                {/* 25 AI Image Credits */}
                <div className="p-3 sm:p-3.5 rounded-2xl bg-white dark:bg-slate-800/70 border border-teal-200/80 dark:border-teal-800/50 shadow-2xs flex flex-row sm:flex-col items-center sm:text-center gap-3 sm:gap-1.5">
                  <div className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-teal-100 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0 sm:flex-initial">
                    <div className="flex items-baseline sm:flex-col sm:items-center gap-1.5 sm:gap-1">
                      <div className="font-serif text-xl sm:text-2xl font-black text-teal-600 dark:text-teal-400 leading-none">
                        25
                      </div>
                      <div className="text-xs sm:text-[11px] font-serif font-bold text-slate-800 dark:text-white leading-tight">
                        AI Image Credits
                      </div>
                    </div>
                    <p className="text-[11px] sm:text-[10px] font-sans text-slate-500 dark:text-slate-400 leading-snug mt-0.5 sm:mt-1">
                      2K AI Story Photos, Chat Edits &amp; Living Motion
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-1 flex items-center justify-center">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 sm:py-3 px-6 rounded-2xl bg-gradient-to-r from-[#0F172A] to-[#1E293B] hover:from-slate-800 hover:to-slate-700 text-amber-300 border border-amber-400/35 text-xs sm:text-sm font-serif font-bold shadow-md hover:shadow-lg transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="pb-2 shrink-0 flex justify-center">
              <AdminComponentTag name="mbrEarlyAdopter" />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export { MbrEarlyAdopter as mbrEarlyAdopter };
