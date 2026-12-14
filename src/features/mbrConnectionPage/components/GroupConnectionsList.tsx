/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Loader2, Users } from 'lucide-react';
import { UnifiedGroupOption, MemberConnectionItem } from '../types';
import MemberConnectionCard from './MemberConnectionCard';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

const INITIAL_BATCH_SIZE = 24;
const BATCH_INCREMENT = 24;

interface GroupConnectionsListProps {
  loading: boolean;
  memberList: MemberConnectionItem[];
  groups: UnifiedGroupOption[];
  onGroupSelect: (targetMbrId: string, grpId: string) => void;
  onClickReadStory?: (memberId: string) => void;
}

export default function GroupConnectionsList({
  loading,
  memberList,
  groups,
  onGroupSelect,
  onClickReadStory
}: GroupConnectionsListProps) {
  const [visibleCount, setVisibleCount] = useState<number>(INITIAL_BATCH_SIZE);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Reset batch window when the filtered list shrinks below the initial batch
  useEffect(() => {
    setVisibleCount(INITIAL_BATCH_SIZE);
  }, [memberList.length]);

  const hasMore = visibleCount < memberList.length;

  useEffect(() => {
    if (!hasMore) return;
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + BATCH_INCREMENT, memberList.length));
        }
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, memberList.length]);

  const visibleMembers = hasMore ? memberList.slice(0, visibleCount) : memberList;

  return (
    <div className="relative">
      <AdminComponentTag name="GroupConnectionsList.tsx" />

      {loading ? (
        <div className="w-full h-72 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400 font-serif">
            Loading your member connections...
          </span>
        </div>
      ) : memberList.length === 0 ? (
        <div className="w-full p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
          <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1 font-serif">
            No matching connections found
          </h3>
          <p className="text-xs text-slate-400 font-serif">
            Try adjusting your search criteria or group filter options.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleMembers.map(item => (
              <MemberConnectionCard
                key={item.member.mbrId}
                item={item}
                groups={groups}
                onGroupSelect={onGroupSelect}
                onClickReadStory={onClickReadStory}
              />
            ))}
          </div>
          {hasMore && (
            <div ref={sentinelRef} className="w-full py-4 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => Math.min(prev + BATCH_INCREMENT, memberList.length))}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Showing {visibleMembers.length} of {memberList.length} connections — Load more
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export { GroupConnectionsList as MemberConnectionList, GroupConnectionsList as memberConnectionList };
