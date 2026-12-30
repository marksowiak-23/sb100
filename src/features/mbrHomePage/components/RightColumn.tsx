/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import SponsorsPanel from '@/src/components/SponsorsPanel';
import HelpCenterPanel from './HelpCenterPanel';
import GiftCreditsPanel from './GiftCreditsPanel';
import LinksPanel from './linksPanel';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

interface RightColumnProps {
  isDesktop?: boolean;
  onNavigate?: (tab: string) => void;
}

export default function RightColumn({ isDesktop = true, onNavigate }: RightColumnProps) {
  return (
    <div className="flex flex-col gap-8 justify-between h-full relative">
      {!isDesktop && (
        <div className="order-0">
          <GiftCreditsPanel />
        </div>
      )}
      <div className="order-2 lg:order-1">
        <SponsorsPanel />
      </div>
      <div data-coach-mark="home-help-center" className="order-1 lg:order-2">
        <HelpCenterPanel onNavigate={onNavigate} />
      </div>
      <div className="order-3">
        <LinksPanel />
      </div>
      <div className="order-4">
        <AdminComponentTag name="RightColumn" />
      </div>
    </div>
  );
}
