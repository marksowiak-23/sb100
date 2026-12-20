/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Users } from 'lucide-react';
import {
  UnifiedGroup,
  ConnectedMemberItem,
  StoryGroupAccessEntry
} from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import PrivacyGroupSelectorPanel from './PrivacyGroupSelectorPanel';
import PrivacyGroupStoriesPanel from './PrivacyGroupStoriesPanel';

interface PrivacyByGroupViewProps {
  groups: UnifiedGroup[];
  groupAccessMap: Record<string, StoryGroupAccessEntry[]>;
  membersByGroupMap: Record<string, ConnectedMemberItem[]>;
  selectedGroupId: string | null;
  onSelectGroup: (grpId: string) => void;
  onEditStoryPrivacy: (storyId: string, storyTitle: string) => void;
}

export default function PrivacyByGroupView({
  groups,
  groupAccessMap,
  membersByGroupMap,
  selectedGroupId,
  onSelectGroup,
  onEditStoryPrivacy
}: PrivacyByGroupViewProps) {
  const [storySearch, setStorySearch] = useState('');

  // Only include groups that have at least one accessible story (no-access groups excluded)
  const accessibleGroups = useMemo(() => {
    return groups.filter((g) => (groupAccessMap[g.grpId] || []).length > 0);
  }, [groups, groupAccessMap]);

  const activeGroup = useMemo(() => {
    if (selectedGroupId) {
      const found = accessibleGroups.find((g) => g.grpId === selectedGroupId);
      if (found) return found;
    }
    return accessibleGroups[0] || null;
  }, [accessibleGroups, selectedGroupId]);

  const visibleStoryEntries = useMemo(() => {
    if (!activeGroup) return [];
    const raw = groupAccessMap[activeGroup.grpId] || [];
    if (!storySearch.trim()) return raw;
    const q = storySearch.toLowerCase();
    return raw.filter(
      (e) =>
        (e.story.mbrStoryTitle || '').toLowerCase().includes(q) ||
        e.topicLabel.toLowerCase().includes(q)
    );
  }, [activeGroup, groupAccessMap, storySearch]);

  if (accessibleGroups.length === 0) {
    return (
      <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center shadow-xs">
        <Users className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto mb-2.5" />
        <h3 className="text-sm font-bold font-serif text-slate-800 dark:text-white">
          No Groups Have Story Access Yet
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1">
          Groups with no story access are hidden. Switch to the <strong>By Story</strong> tab to grant <strong>View</strong> or <strong>View and comment</strong> permissions to your groups.
        </p>
        <AdminComponentTag name="PrivacyByGroupView" />
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-full min-w-0 space-y-4">
      <PrivacyGroupSelectorPanel
        accessibleGroups={accessibleGroups}
        activeGroup={activeGroup}
        groupAccessMap={groupAccessMap}
        membersByGroupMap={membersByGroupMap}
        onSelectGroup={onSelectGroup}
      />

      {activeGroup && (
        <PrivacyGroupStoriesPanel
          activeGroup={activeGroup}
          visibleStoryEntries={visibleStoryEntries}
          storySearch={storySearch}
          onStorySearchChange={setStorySearch}
          onEditStoryPrivacy={onEditStoryPrivacy}
        />
      )}

      <AdminComponentTag name="PrivacyByGroupView" />
    </div>
  );
}
