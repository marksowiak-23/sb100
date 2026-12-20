/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { EnrichedStoryItem } from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import PrivacyStorySelectorPanel from './PrivacyStorySelectorPanel';
import PrivacyStoryAccessPanel from './PrivacyStoryAccessPanel';

interface PrivacyByStoryViewProps {
  enrichedStories: EnrichedStoryItem[];
  selectedStoryId: string | null;
  onSelectStory: (storyId: string) => void;
  onEditStoryPrivacy: (storyId: string, storyTitle: string) => void;
}

export default function PrivacyByStoryView({
  enrichedStories,
  selectedStoryId,
  onSelectStory,
  onEditStoryPrivacy
}: PrivacyByStoryViewProps) {
  const [storySearch, setStorySearch] = useState('');
  const [showUnsharedStories, setShowUnsharedStories] = useState(false);

  const filteredStories = useMemo(() => {
    return enrichedStories.filter((item) => {
      const hasAnyAccess =
        item.groupsWithAccess.length > 0 || item.membersWithAccess.length > 0;
      if (!showUnsharedStories && !hasAnyAccess) return false;

      if (!storySearch.trim()) return true;
      const q = storySearch.toLowerCase();
      return (
        (item.story.mbrStoryTitle || '').toLowerCase().includes(q) ||
        item.topicLabel.toLowerCase().includes(q)
      );
    });
  }, [enrichedStories, showUnsharedStories, storySearch]);

  const activeStoryItem = useMemo(() => {
    if (selectedStoryId) {
      const found = filteredStories.find((s) => s.story.mbrStoryId === selectedStoryId);
      if (found) return found;
    }
    return filteredStories[0] || null;
  }, [filteredStories, selectedStoryId]);

  return (
    <div className="relative space-y-4">
      <PrivacyStorySelectorPanel
        filteredStories={filteredStories}
        activeStoryItem={activeStoryItem}
        storySearch={storySearch}
        onStorySearchChange={setStorySearch}
        showUnsharedStories={showUnsharedStories}
        onShowUnsharedStoriesChange={setShowUnsharedStories}
        onSelectStory={onSelectStory}
      />

      {activeStoryItem && (
        <PrivacyStoryAccessPanel
          activeStoryItem={activeStoryItem}
          onEditStoryPrivacy={onEditStoryPrivacy}
        />
      )}

      <AdminComponentTag name="PrivacyByStoryView" />
    </div>
  );
}
