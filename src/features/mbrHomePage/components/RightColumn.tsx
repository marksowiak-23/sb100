/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import SponsorsPanel from '@/src/components/SponsorsPanel';
import HelpCenterPanel from './HelpCenterPanel';
import LinksPanel from './linksPanel';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

interface RightColumnProps {
  onNavigate?: (tab: string) => void;
}

export default function RightColumn({ onNavigate }: RightColumnProps) {
  return (
    <div className="space-y-8 flex flex-col justify-between h-full relative">
      <SponsorsPanel />
      <div data-coach-mark="home-help-center">
        <HelpCenterPanel onNavigate={onNavigate} />
      </div>
      <LinksPanel />
      <AdminComponentTag name="RightColumn" />
    </div>
  );
}
