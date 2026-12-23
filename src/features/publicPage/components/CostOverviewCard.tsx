/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle2, Sparkles, BookMarked, Coins } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

interface CostRow {
  label: string;
  price: string;
  isFree?: boolean;
  hasAsterisk?: boolean;
}

const FREE_ITEMS: CostRow[] = [
  {
    label: 'Join and view Connected Member stories',
    price: 'FREE',
    isFree: true,
  },
  {
    label: 'Join, write, and publish your first set of stories for yourself, family, and friends',
    price: 'FREE',
    isFree: true,
  },
  {
    label: 'Print your stories or a complete BackStory PDF Book',
    price: 'FREE',
    isFree: true,
  },
];

const PAID_ITEMS: CostRow[] = [
  {
    label: 'Purchase credits to build additional stories',
    price: '$29.00',
  },
  {
    label: 'Order a Hard/Soft Cover Printed Book',
    price: '$45.00 *',
    hasAsterisk: true,
  },
];

export default function CostOverviewCard() {
  return (
    <section
      aria-label="BackStory Cost Overview"
      className="bg-[#FDFCFB] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-2xl sm:rounded-3xl px-5 py-4 sm:px-6 sm:py-5 shadow-[0_8px_20px_rgba(0,0,0,0.015)] relative overflow-hidden space-y-4"
    >
      {/* Subtle Top Accent */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-blue-500 to-amber-500 opacity-80" />

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/50 flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <h3 className="font-serif text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-tight">
              Pricing
            </h3>
            <p className="text-xs font-serif text-slate-500 dark:text-slate-400 mt-0.5">
              Start free with your first set of stories — pay only when you want more.
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 shrink-0">
          Free to Join
        </span>
      </div>

      {/* Free Tier Rows */}
      <div className="space-y-2">
        {FREE_ITEMS.map((item) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/15 border border-emerald-100/80 dark:border-emerald-900/30"
          >
            <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
              <span className="text-xs sm:text-[13px] font-serif text-slate-700 dark:text-slate-200 leading-snug">
                {item.label}
              </span>
            </div>
            <div className="hidden sm:block flex-none w-8 border-b border-dotted border-emerald-300/80 dark:border-emerald-800/60" />
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-extrabold tracking-wide bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 shrink-0">
              {item.price}
            </span>
          </div>
        ))}
      </div>

      {/* Paid Add-On Rows */}
      <div className="pt-2 border-t border-[#EFECE7] dark:border-slate-800 space-y-2">
        {PAID_ITEMS.map((item, idx) => (
          <div
            key={item.label}
            className="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-700/50"
          >
            <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
              {idx === 0 ? (
                <Coins className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <BookMarked className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              )}
              <span className="text-xs sm:text-[13px] font-serif text-slate-700 dark:text-slate-200 leading-snug">
                {item.label}
              </span>
            </div>
            <div className="hidden sm:block flex-none w-8 border-b border-dotted border-slate-300 dark:border-slate-700" />
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 shadow-2xs shrink-0 whitespace-nowrap">
              {item.price}
            </span>
          </div>
        ))}
      </div>

      {/* Footnote */}
      <p className="text-[11px] font-serif italic text-slate-500 dark:text-slate-400 leading-snug pt-0.5">
        * Costs vary based upon page count and other configurable print options.
      </p>

      <AdminComponentTag name="CostOverviewCard" />
    </section>
  );
}
