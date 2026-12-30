/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, lazy, Suspense } from 'react';
import { Gift, Sparkles, BookOpen, Coins, ArrowRight } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

const GiftPurchaseModal = lazy(() => import('./GiftPurchaseModal'));

interface GiftCreditsPanelProps {
  isSandbox?: boolean;
}

export default function GiftCreditsPanel({ isSandbox = false }: GiftCreditsPanelProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <section
        aria-label="Gift BackStory Credits & Printed Book"
        className="bg-gradient-to-br from-[#FFFDF7] via-[#FDF8EC] to-[#F7EFE0] dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/25 border border-amber-200/90 dark:border-amber-800/50 rounded-3xl p-4 sm:p-5 shadow-sm relative overflow-hidden space-y-3.5"
      >
        {/* Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-[#13547A]" />

        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Gift className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              <Sparkles className="w-3 h-3" />
              <span>Heirloom Gift Bundle</span>
            </div>
            <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white leading-snug mt-0.5">
              Gift BackStory to a Loved One
            </h3>
          </div>
        </div>

        <p className="text-xs font-serif text-slate-600 dark:text-slate-300 leading-relaxed">
          Give someone special everything they need to capture their life stories and hold a finished keepsake book in their hands.
        </p>

        {/* Included Perks */}
        <div className="rounded-2xl bg-white/85 dark:bg-slate-950/40 border border-amber-200/70 dark:border-amber-900/40 p-3 space-y-2">
          <div className="flex items-center justify-between text-xs font-sans">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
              <Coins className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>6,500 Story Credits</span>
            </span>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">~56–76 stories</span>
          </div>
          <div className="flex items-center justify-between text-xs font-sans">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
              <BookOpen className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>1 Printed Book Order</span>
            </span>
            <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 font-bold">FREE Shipping</span>
          </div>
          <div className="pt-2 border-t border-amber-100 dark:border-slate-800 flex items-baseline justify-between">
            <span className="text-[11px] font-serif text-slate-500 dark:text-slate-400">One-time gift code</span>
            <span className="font-mono text-base font-extrabold text-amber-900 dark:text-amber-300">$149.00</span>
          </div>
        </div>

        {/* CTA Button */}
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-serif font-bold shadow-sm transition-all cursor-pointer active:scale-[0.98]"
        >
          <Gift className="w-3.5 h-3.5" />
          <span>Send a Gift Bundle</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

        <AdminComponentTag name="GiftCreditsPanel" />
      </section>

      {modalOpen && (
        <Suspense fallback={null}>
          <GiftPurchaseModal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            isSandbox={isSandbox}
          />
        </Suspense>
      )}
    </>
  );
}
