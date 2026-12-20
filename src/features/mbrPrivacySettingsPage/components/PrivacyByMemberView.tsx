/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  ConnectedMemberItem,
  StoryMemberAccessEntry
} from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import PrivacyMemberSelectorPanel from './PrivacyMemberSelectorPanel';
import PrivacyMemberStoriesPanel from './PrivacyMemberStoriesPanel';

interface PrivacyByMemberViewProps {
  connectedMembers: ConnectedMemberItem[];
  memberAccessMap: Record<string, StoryMemberAccessEntry[]>;
  selectedMemberId: string | null;
  onSelectMember: (mbrId: string) => void;
  onEditStoryPrivacy: (storyId: string, storyTitle: string) => void;
}

export default function PrivacyByMemberView({
  connectedMembers,
  memberAccessMap,
  selectedMemberId,
  onSelectMember,
  onEditStoryPrivacy
}: PrivacyByMemberViewProps) {
  const [memberSearch, setMemberSearch] = useState('');
  const [storySearch, setStorySearch] = useState('');

  // Only show connected members who have View or View and comment access to at least one story
  const membersWithAccess = useMemo(() => {
    return connectedMembers.filter((m) => {
      const entries = memberAccessMap[m.mbrConnectionMbrId] || [];
      if (entries.length === 0) return false;

      if (!memberSearch.trim()) return true;
      const q = memberSearch.toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        (m.location && m.location.toLowerCase().includes(q)) ||
        (m.email && m.email.toLowerCase().includes(q)) ||
        m.groupNames.some((g) => g.toLowerCase().includes(q))
      );
    });
  }, [connectedMembers, memberAccessMap, memberSearch]);

  const activeMember = useMemo(() => {
    if (selectedMemberId) {
      const found = membersWithAccess.find((m) => m.mbrConnectionMbrId === selectedMemberId);
      if (found) return found;
    }
    return membersWithAccess[0] || null;
  }, [membersWithAccess, selectedMemberId]);

  const memberStories = useMemo(() => {
    if (!activeMember) return [];
    const raw = memberAccessMap[activeMember.mbrConnectionMbrId] || [];
    if (!storySearch.trim()) return raw;
    const q = storySearch.toLowerCase();
    return raw.filter(
      (e) =>
        (e.story.mbrStoryTitle || '').toLowerCase().includes(q) ||
        e.topicLabel.toLowerCase().includes(q)
    );
  }, [activeMember, memberAccessMap, storySearch]);

  return (
    <div className="relative space-y-4">
      <PrivacyMemberSelectorPanel
        membersWithAccess={membersWithAccess}
        activeMember={activeMember}
        memberAccessMap={memberAccessMap}
        memberSearch={memberSearch}
        onMemberSearchChange={setMemberSearch}
        onSelectMember={onSelectMember}
      />

      {activeMember && (
        <PrivacyMemberStoriesPanel
          activeMember={activeMember}
          memberStories={memberStories}
          storySearch={storySearch}
          onStorySearchChange={setStorySearch}
          onEditStoryPrivacy={onEditStoryPrivacy}
        />
      )}

      <AdminComponentTag name="PrivacyByMemberView" />
    </div>
  );
}
