/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import HeaderBackgroundCarousel from '@/src/components/HeaderBackgroundCarousel';
import { CoachTourTriggerButton } from '@/src/features/coachMarks';

const CONNECTIONS_CAROUSEL_IMAGES = [
  '/carousel_friends_family.jpg',
  '/assets/topic-headers/relationships_1.jpg',
  '/assets/topic-headers/family_1.jpg',
  '/storybook_friends_connection.jpg',
];

interface ConnectionsHeaderProps {
  success?: string | null;
  error?: string | null;
  onClickBack?: () => void;
}

export default function ConnectionsHeader({
  success,
  error
}: ConnectionsHeaderProps) {
  return (
    <div className="relative mb-3 sm:mb-6">
      <AdminComponentTag name="ConnectionsHeader.tsx" />

      {/* Top Bar with Inspiring Background Carousel */}
      <HeaderBackgroundCarousel
        images={CONNECTIONS_CAROUSEL_IMAGES}
        contentClassName="px-3 py-2.5 sm:px-5 sm:py-5"
      >
        <div className="flex items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-600/20 text-white shrink-0">
              <Users className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-base sm:text-2xl font-bold font-serif text-slate-900 dark:text-white tracking-tight leading-tight">
                Make Connections
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-snug mt-0.5">
                Explore your personal network and search members across the BackStory community.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end shrink-0">
            <CoachTourTriggerButton tourId="connections_tour" label="Tour" />
          </div>
        </div>
      </HeaderBackgroundCarousel>

      {/* Notifications / Feedback Alerts */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-6 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center gap-3 shadow-xs"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-sm font-medium">{success}</span>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-6 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-center gap-3 shadow-xs"
          >
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span className="text-sm font-medium">{error}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
