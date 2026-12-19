/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import MbrStoryIndexPanel from '@/src/components/mbrStoryIndexPanel';
import InfoCardIndexPanel from './InfoCardIndexPanel';
import SbMbrStats from './SbMbrStats';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

interface LeftColumnProps {
  activeSection: string;
  setActiveSection: (sec: string) => void;
  onOpenStoryBookGenerator?: () => void;
  onOpenPhotoBook?: () => void;
}

function LeftColumn({ activeSection, setActiveSection }: LeftColumnProps) {
  return (
    <div className="space-y-6 flex flex-col relative">
      {/* --- STORY INDEX PANEL --- */}
      <MbrStoryIndexPanel
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        persistCollapseState={true}
      />

      {/* --- INFOCARD INDEX PANEL --- */}
      <InfoCardIndexPanel
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />

      {/* --- MEMBER STATS CARD (Desktop only) --- */}
      <div className="hidden lg:block">
        <SbMbrStats />
      </div>

      <AdminComponentTag name="LeftColumn" />
    </div>
  );
}

export default React.memo(LeftColumn);
