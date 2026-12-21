/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BookOpen,
  Heart,
  Sparkles,
  Gift,
  Printer,
  Package,
  ArrowRight,
  Layers,
  CheckCircle2,
  BookMarked,
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import type { BookMainMode } from './ManageBookMenu';
import type { BookMetricsData } from './BookSummaryCard';

export interface BookStudioIntroPanelProps {
  metrics: BookMetricsData;
  onSelectMainMode: (mode: BookMainMode) => void;
}

function BookStudioIntroPanel({
  metrics,
  onSelectMainMode,
}: BookStudioIntroPanelProps) {
  return (
    <div className="relative space-y-6">
      {/* Main Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#E8DFD1] bg-gradient-to-br from-[#FDFBF7] via-[#FBF5EA] to-[#F5EBD8] shadow-xs">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-600 via-amber-500 to-blue-600 opacity-85" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 p-6 sm:p-8 items-center">
          {/* Editorial Copy */}
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100/90 border border-amber-300/70 text-amber-900 text-[11px] font-serif font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              <span>Heirloom Print Editions for Family &amp; Future Generations</span>
            </div>

            <h2 className="font-serif text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-snug">
              Turn Your Life Stories into a Printed Book Your Family Will Treasure Forever
            </h2>

            <p className="font-serif text-sm sm:text-[15px] text-slate-700 leading-relaxed">
              Memories fade and digital files get left behind, but a bound book endures. With BackStory Book Studio, your published stories and photographs are effortlessly typeset into a keepsake hardcover or paperback volume—ready to hold, gift at family gatherings, and pass down to children, grandchildren, and generations to come.
            </p>

            {/* Live Readiness Pill */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {metrics.totalCount > 0 ? (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/85 border border-[#E5DAC8] text-xs font-serif text-slate-700 shadow-2xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    You have{' '}
                    <strong className="text-slate-900">{metrics.totalCount}</strong>{' '}
                    published {metrics.totalCount === 1 ? 'story' : 'stories'} (~
                    <strong className="text-amber-900">{metrics.estimatedPages} pages</strong>) ready to curate.
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/85 border border-[#E5DAC8] text-xs font-serif text-slate-700 shadow-2xs">
                  <BookMarked className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>
                    Explore the studio now—publish stories on your Author page anytime to include them in your book.
                  </span>
                </div>
              )}
            </div>

            {/* Primary CTA Button */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onSelectMainMode('studio')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-900 hover:bg-amber-900 text-white text-sm font-serif font-bold shadow-sm transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Manage My Book</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Visual Book Preview Card */}
          <div className="lg:col-span-5 space-y-2">
            <div className="relative rounded-2xl overflow-hidden border border-[#E2D6C2] bg-white shadow-md">
              <img
                src="/storybook_book_output.jpg"
                alt="Printed BackStory heirloom hardcover book"
                className="w-full h-56 sm:h-64 lg:h-72 object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                <p className="font-serif text-sm font-bold leading-snug">
                  “A gift no one else can give—your voice, your lessons, and your family’s history in print.”
                </p>
                <p className="text-[11px] font-sans text-amber-200/95 mt-1">
                  Hardcover &amp; Paperback • Printed &amp; Shipped via Lulu Direct
                </p>
              </div>
            </div>
            <p className="font-serif text-[11px] italic text-slate-600 text-center px-2 leading-relaxed">
              * A Printed BackStory book average cost ranges between $35.00 to $65.00 depending upon length and configuration options.
            </p>
          </div>
        </div>
      </section>

      {/* Why Create a Family Book — Value Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[#EFECE7] bg-[#FDFCFB] p-5 shadow-2xs space-y-2">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Heart className="w-4 h-4" />
          </div>
          <h3 className="font-serif font-bold text-sm text-slate-900">
            A Legacy for Generations
          </h3>
          <p className="font-serif text-xs text-slate-600 leading-relaxed">
            Preserve family roots, childhood memories, and hard-won wisdom in a tangible keepsake that grandchildren and future generations can open decades from now.
          </p>
        </div>

        <div className="rounded-2xl border border-[#EFECE7] bg-[#FDFCFB] p-5 shadow-2xs space-y-2">
          <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <h3 className="font-serif font-bold text-sm text-slate-900">
            Effortlessly Typeset &amp; Personalized
          </h3>
          <p className="font-serif text-xs text-slate-600 leading-relaxed">
            Your published stories are automatically organized by topic with a Table of Contents, custom cover art, dedication, foreword, and family photographs.
          </p>
        </div>

        <div className="rounded-2xl border border-[#EFECE7] bg-[#FDFCFB] p-5 shadow-2xs space-y-2">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <Gift className="w-4 h-4" />
          </div>
          <h3 className="font-serif font-bold text-sm text-slate-900">
            Print One Copy or Gift the Whole Family
          </h3>
          <p className="font-serif text-xs text-slate-600 leading-relaxed">
            Download a full print-ready PDF anytime, or order museum-quality hardcover and paperback editions delivered straight to your doorstep for holidays and milestones.
          </p>
        </div>
      </section>

      {/* Manage My Book — Quick Navigation Cards */}
      <section className="rounded-3xl border border-[#EFECE7] bg-[#FDFCFB] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EFECE7] pb-3">
          <div>
            <h3 className="font-serif font-bold text-base text-slate-900">
              Ready to Begin? Manage Your Book in 3 Simple Steps
            </h3>
            <p className="font-serif text-xs text-slate-500">
              Jump straight into any Book Studio workspace below, or use the Manage my Book menu anytime.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Step 1 */}
          <button
            type="button"
            onClick={() => onSelectMainMode('studio')}
            className="group text-left rounded-2xl border border-slate-200 hover:border-blue-300 bg-white hover:bg-blue-50/40 p-4 transition-all shadow-2xs cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <BookOpen className="w-4 h-4" />
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-100 text-blue-800">
                  Step 1
                </span>
              </div>
              <h4 className="font-serif font-bold text-sm text-slate-900 group-hover:text-blue-700 transition-colors">
                Configure Book
              </h4>
              <p className="font-serif text-xs text-slate-600 leading-relaxed">
                Choose which published stories to include, design your cover, add front &amp; back matter, and preview your book live.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-blue-700 group-hover:translate-x-0.5 transition-transform">
              <span>Open Book Studio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Step 2 */}
          <button
            type="button"
            onClick={() => onSelectMainMode('publishOrder')}
            className="group text-left rounded-2xl border border-slate-200 hover:border-amber-300 bg-white hover:bg-amber-50/40 p-4 transition-all shadow-2xs cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-amber-700 text-white flex items-center justify-center shadow-xs">
                  <Printer className="w-4 h-4" />
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 text-amber-900">
                  Step 2
                </span>
              </div>
              <h4 className="font-serif font-bold text-sm text-slate-900 group-hover:text-amber-800 transition-colors">
                Order &amp; Ship Book
              </h4>
              <p className="font-serif text-xs text-slate-600 leading-relaxed">
                Select hardcover or paperback binding, review live print &amp; shipping quotes, and place your print order.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-amber-800 group-hover:translate-x-0.5 transition-transform">
              <span>Order Printed Copies</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Step 3 */}
          <button
            type="button"
            onClick={() => onSelectMainMode('orderTracking')}
            className="group text-left rounded-2xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 p-4 transition-all shadow-2xs cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-slate-700 text-white flex items-center justify-center shadow-xs">
                  <Package className="w-4 h-4" />
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-700">
                  Step 3
                </span>
              </div>
              <h4 className="font-serif font-bold text-sm text-slate-900 group-hover:text-slate-700 transition-colors">
                Order Tracking
              </h4>
              <p className="font-serif text-xs text-slate-600 leading-relaxed">
                Check print production status, carrier tracking links, and past printed Story Book orders.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-sans font-semibold text-slate-700 group-hover:translate-x-0.5 transition-transform">
              <span>View Order Status</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </section>

      <AdminComponentTag name="BookStudioIntroPanel" />
    </div>
  );
}

export default React.memo(BookStudioIntroPanel);
