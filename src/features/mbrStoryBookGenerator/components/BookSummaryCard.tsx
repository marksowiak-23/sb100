/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface BookMetricsData {
  includedCount: number;
  totalCount: number;
  activePartsCount: number;
  totalWords: number;
  photosCount: number;
  estimatedPages: number;
}

export interface BookSummaryCardProps {
  metrics: BookMetricsData;
}

function BookSummaryCard({ metrics }: BookSummaryCardProps) {
  return (
    <div className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xs overflow-hidden space-y-3">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 opacity-70" />
      <h3 className="font-serif text-sm font-bold text-slate-800 dark:text-white">
        Book Summary
      </h3>
      <div className="space-y-2 text-xs font-serif">
        <div className="flex items-center justify-between py-1 border-b border-slate-100">
          <span className="text-slate-500">Included Chapters</span>
          <span className="font-bold text-slate-800">
            {metrics.includedCount}{' '}
            <span className="font-normal text-slate-400">/ {metrics.totalCount}</span>
          </span>
        </div>
        <div className="flex items-center justify-between py-1 border-b border-slate-100">
          <span className="text-slate-500">Topic Parts</span>
          <span className="font-bold text-slate-800">{metrics.activePartsCount}</span>
        </div>
        <div className="flex items-center justify-between py-1 border-b border-slate-100">
          <span className="text-slate-500">Total Words</span>
          <span className="font-bold text-slate-800">{metrics.totalWords.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between py-1 border-b border-slate-100">
          <span className="text-slate-500">Chapter Photos</span>
          <span className="font-bold text-slate-800">{metrics.photosCount}</span>
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-slate-500">Est. Book Length</span>
          <span className="font-bold text-amber-800">~{metrics.estimatedPages} pages</span>
        </div>
      </div>
      <AdminComponentTag name="BookSummaryCard" />
    </div>
  );
}

export default React.memo(BookSummaryCard);
