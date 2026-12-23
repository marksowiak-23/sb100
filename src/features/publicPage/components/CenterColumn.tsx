/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import HeroCarousel from './HeroCarousel';
import SbExplainerCard from './SbExplainerCard';
import SbPublicAboutCard from './SbPublicAboutCard';
import CostOverviewCard from './CostOverviewCard';
import SbPublicSearchCard from './SbPublicSearchCard';
import SbMemberSearchResults from './SbMemberSearchResults';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

import { UserLocation } from '@/src/utils/userLocation';

interface CenterColumnProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  members: any[];
  maxProfiles?: number;
  loading?: boolean;
  loadingMore?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onClickReadStory?: (memberId: string) => void;
  userLocation?: UserLocation | null;
  proximityEnabled?: boolean;
  setProximityEnabled?: (val: boolean) => void;
  onRefreshLocation?: () => void;
  setActiveTab?: (tab: any) => void;
  onSelectLogonType?: (type: 'Google' | 'Apple') => void;
}

export default function CenterColumn({
  searchQuery,
  setSearchQuery,
  members,
  maxProfiles,
  loading = false,
  loadingMore = false,
  hasMore = true,
  onLoadMore,
  onClickReadStory,
  userLocation,
  proximityEnabled = true,
  setProximityEnabled,
  onRefreshLocation,
  setActiveTab,
  onSelectLogonType
}: CenterColumnProps) {
  return (
    <div className="space-y-8 flex flex-col relative">
      {/* --- HERO CAROUSEL --- */}
      <HeroCarousel />

      {/* --- EXPLAINER CARD (Mobile View: displayed above search card) --- */}
      <div className="block lg:hidden">
        <SbExplainerCard />
      </div>

      {/* --- ABOUT BACKSTORY PANEL --- */}
      <SbPublicAboutCard />

      {/* --- COST OVERVIEW CARD --- */}
      <CostOverviewCard />

      {/* --- SEARCH BAR CARD --- */}
      <SbPublicSearchCard
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        userLocation={userLocation}
        proximityEnabled={proximityEnabled}
        setProximityEnabled={setProximityEnabled}
        onRefreshLocation={onRefreshLocation}
      />

      {/* --- SEARCH RESULTS & STORIES FEED --- */}
      <SbMemberSearchResults
        members={members}
        maxProfiles={maxProfiles}
        loading={loading}
        loadingMore={loadingMore}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        onClickReadStory={onClickReadStory}
        userLocation={userLocation}
        searchQuery={searchQuery}
        setActiveTab={setActiveTab}
        onSelectLogonType={onSelectLogonType}
      />

      <AdminComponentTag name="CenterColumn" />
    </div>
  );
}
