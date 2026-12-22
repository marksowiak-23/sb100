/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Camera, Grid, Layers } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import HeaderBackgroundCarousel from '@/src/components/HeaderBackgroundCarousel';
import { CoachTourTriggerButton } from '@/src/features/coachMarks';
import type { PhotoBookViewMode } from './ManagePhotoBookMenu';

const PHOTOBOOK_CAROUSEL_IMAGES = [
  '/assets/topic-headers/family_1.jpg',
  '/assets/topic-headers/trips_1.jpg',
  '/assets/topic-headers/special_events_1.jpg',
  '/carousel_friends_family.webp',
];

export interface PhotoBookHeaderProps {
  currentView: PhotoBookViewMode;
  photosCount: number;
  activeAlbumName?: string;
  activeAlbumDescription?: string;
  onClickBack?: () => void;
}

function PhotoBookHeader({
  currentView,
  photosCount,
  activeAlbumName,
  activeAlbumDescription,
  onClickBack,
}: PhotoBookHeaderProps) {
  return (
    <div className="relative">
      <HeaderBackgroundCarousel images={PHOTOBOOK_CAROUSEL_IMAGES}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-600/20 text-white shrink-0">
              {currentView === 'allPhotos' ? (
                <Grid className="w-5 h-5" />
              ) : currentView === 'albumDetail' ? (
                <Layers className="w-5 h-5" />
              ) : (
                <Camera className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold font-serif text-slate-900 dark:text-white tracking-tight truncate">
                BackStory Photo Book
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currentView === 'allPhotos'
                  ? `Every photograph across your chapters and heirloom albums (${photosCount} total).`
                  : currentView === 'albumDetail' && activeAlbumName
                  ? activeAlbumDescription || 'Curated photographs and stories in this album.'
                  : 'Curate, organize, and preserve your family photographs by era, journey, or chapter.'}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end shrink-0">
            <CoachTourTriggerButton tourId="photobook_tour" label="Photo Tour" />
          </div>
        </div>
      </HeaderBackgroundCarousel>
      <AdminComponentTag name="PhotoBookHeader" />
    </div>
  );
}

export default React.memo(PhotoBookHeader);
