/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BookOpen, Printer, Package } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import HeaderBackgroundCarousel from '@/src/components/HeaderBackgroundCarousel';
import { CoachTourTriggerButton } from '@/src/features/coachMarks';
import type { BookMainMode } from './ManageBookMenu';

const BOOK_STUDIO_CAROUSEL_IMAGES = [
  '/storybook_book_output.webp',
  '/assets/topic-headers/family_1.jpg',
  '/assets/topic-headers/life_reflections_1.jpg',
  '/carousel_friends_family.webp',
];

export interface BookStudioHeaderProps {
  mainMode: BookMainMode;
  onClickBack?: () => void;
}

function BookStudioHeader({
  mainMode,
  onClickBack,
}: BookStudioHeaderProps) {
  return (
    <div className="relative">
      <HeaderBackgroundCarousel images={BOOK_STUDIO_CAROUSEL_IMAGES}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-600/20 text-white shrink-0">
              {mainMode === 'publishOrder' ? (
                <Printer className="w-5 h-5" />
              ) : mainMode === 'orderTracking' ? (
                <Package className="w-5 h-5" />
              ) : (
                <BookOpen className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold font-serif text-slate-900 dark:text-white tracking-tight truncate">
                {mainMode === 'publishOrder'
                  ? 'Order and Ship Book'
                  : mainMode === 'orderTracking'
                  ? 'Order Status and Tracking'
                  : 'BackStory Book Studio'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {mainMode === 'intro'
                  ? 'Preserve your published stories in a printed heirloom book for family and generations to come.'
                  : mainMode === 'publishOrder'
                  ? 'Choose print format, review Lulu Direct pricing, and ship printed copies to your doorstep.'
                  : mainMode === 'orderTracking'
                  ? 'Track production, shipping status, and past printed Story Book orders.'
                  : 'Curate your published stories by topic, customize your book cover, and export print-ready PDFs.'}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end shrink-0">
            <CoachTourTriggerButton tourId="book_studio_tour" label="Book Tour" />
          </div>
        </div>
      </HeaderBackgroundCarousel>
      <AdminComponentTag name="BookStudioHeader" />
    </div>
  );
}

export default React.memo(BookStudioHeader);
