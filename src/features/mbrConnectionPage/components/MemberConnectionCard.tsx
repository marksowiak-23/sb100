/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, Briefcase, Shield, BookOpen, X, Check, Users, MoreVertical, Mail } from 'lucide-react';
import { UnifiedGroupOption, MemberConnectionItem } from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { resolveMediaUrl } from '@/src/services/api';

interface MemberConnectionCardProps {
  key?: React.Key;
  item: MemberConnectionItem;
  groups: UnifiedGroupOption[];
  onGroupSelect: (targetMbrId: string, grpId: string) => void;
  onClickReadStory?: (memberId: string) => void;
}

const MemberConnectionCard = React.memo(function MemberConnectionCard({
  item,
  groups,
  onGroupSelect,
  onClickReadStory
}: MemberConnectionCardProps) {
  const m = item.member;
  const fullName = `${m.mbrFirstName || ''} ${m.mbrLastName || ''}`.trim() || 'Anonymous Member';
  const initials = `${(m.mbrFirstName?.[0] || 'M')}${(m.mbrLastName?.[0] || '')}`.toUpperCase();

  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [draftGrpId, setDraftGrpId] = useState<string>(item.selectedGrpId || '');
  const [isDotMenuOpen, setIsDotMenuOpen] = useState(false);
  const [dotMenuPos, setDotMenuPos] = useState<{ top: number; left: number } | null>(null);
  const dotButtonRef = useRef<HTMLButtonElement>(null);
  const dotMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isDotMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        dotMenuRef.current &&
        !dotMenuRef.current.contains(target) &&
        dotButtonRef.current &&
        !dotButtonRef.current.contains(target)
      ) {
        setIsDotMenuOpen(false);
      }
    };
    const handleCloseOnScrollOrResize = () => setIsDotMenuOpen(false);
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', handleCloseOnScrollOrResize, true);
    window.addEventListener('resize', handleCloseOnScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', handleCloseOnScrollOrResize, true);
      window.removeEventListener('resize', handleCloseOnScrollOrResize);
    };
  }, [isDotMenuOpen]);

  const handleToggleDotMenu = () => {
    if (isDotMenuOpen) {
      setIsDotMenuOpen(false);
      return;
    }
    const rect = dotButtonRef.current?.getBoundingClientRect();
    if (rect) {
      const menuWidth = 216;
      const estimatedHeight = 96;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow < estimatedHeight + 12
          ? Math.max(8, rect.top - estimatedHeight - 6)
          : rect.bottom + 6;
      const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
      setDotMenuPos({ top, left });
    }
    setIsDotMenuOpen(true);
  };

  const handleMessageMember = () => {
    setIsDotMenuOpen(false);
    const recipientPayload = {
      mbrId: m.mbrId,
      displayName: fullName,
      profilePic: m.mbrProfilePic || null,
      returnTab: 'mbrConnectionPage',
    };
    try {
      sessionStorage.setItem('sb_mail_compose_recipient', JSON.stringify(recipientPayload));
    } catch {}
    window.dispatchEvent(new CustomEvent('open-mail-compose', { detail: recipientPayload }));
    window.dispatchEvent(new CustomEvent('navigate-tab', { detail: { tab: 'mbrMailPage' } }));
  };

  const nonPublicGroups = useMemo(
    () => groups.filter((g) => (g.grpName || '').trim().toLowerCase() !== 'public'),
    [groups]
  );

  const currentGroup = useMemo(
    () => nonPublicGroups.find((g) => g.grpId === item.selectedGrpId),
    [nonPublicGroups, item.selectedGrpId]
  );

  const handleOpenStory = () => {
    if (onClickReadStory && m.mbrId) {
      try {
        const storedMbr = sessionStorage.getItem('sb_current_mbr') || sessionStorage.getItem('mbr');
        const viewerId = storedMbr ? JSON.parse(storedMbr)?.mbrId : null;
        if (viewerId) {
          sessionStorage.setItem(
            `sb_conn_badge_${viewerId}_${m.mbrId}`,
            JSON.stringify({
              isConnected: true,
              connectionGrpName: currentGroup?.grpName || ''
            })
          );
        }
      } catch {}
      onClickReadStory(m.mbrId);
    }
  };

  const handleOpenGroupModal = () => {
    setDraftGrpId(item.selectedGrpId || '');
    setIsGroupModalOpen(true);
  };

  const handleSaveGroup = () => {
    if (draftGrpId !== item.selectedGrpId) {
      onGroupSelect(m.mbrId, draftGrpId);
    }
    setIsGroupModalOpen(false);
  };

  return (
    <>
      <div
        className="group relative rounded-3xl border border-[#EAE5DC] dark:border-slate-800 bg-gradient-to-br from-white via-[#FDFCFB] to-slate-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 p-4 sm:p-5 transition-all duration-200 flex flex-col justify-between gap-4 shadow-xs hover:shadow-md hover:border-blue-300/80 dark:hover:border-blue-700/70 hover:-translate-y-0.5 overflow-hidden [content-visibility:auto] [contain-intrinsic-size:auto_165px]"
      >
        {/* Top Accent Strip */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-65 group-hover:opacity-100 transition-opacity" />

        <AdminComponentTag name="MemberConnectionCard.tsx" />

        {/* Member Header & Avatar */}
        <div className="flex items-start gap-3.5 pt-0.5">
          <button
            type="button"
            onClick={handleOpenStory}
            title={`View ${fullName}'s BackStory`}
            aria-label={`View ${fullName}'s BackStory`}
            className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-blue-100 via-indigo-50 to-amber-50 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center font-serif font-bold text-sm text-slate-700 dark:text-slate-200 shrink-0 border border-white dark:border-slate-700 ring-2 ring-slate-200/70 dark:ring-slate-700/80 overflow-hidden shadow-sm hover:ring-blue-500/50 hover:scale-[1.03] transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/50"
          >
            {m.mbrProfilePic ? (
              <img
                src={resolveMediaUrl(m.mbrProfilePic)}
                alt={fullName}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{initials}</span>
            )}
          </button>

          <div className="space-y-1 flex-1 min-w-0">
            <h3 className="font-bold text-[15px] text-slate-900 dark:text-white truncate font-serif leading-snug">
              <button
                type="button"
                onClick={handleOpenStory}
                title={`View ${fullName}'s BackStory`}
                className="text-left max-w-full truncate hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors cursor-pointer focus:outline-none focus:underline"
              >
                {fullName}
              </button>
            </h3>

            {m.mbrLivesCityState && (
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-blue-500/70 shrink-0" />
                <span className="truncate">{m.mbrLivesCityState}</span>
              </p>
            )}

            {m.mbrWorkAt && (
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 truncate">
                <Briefcase className="w-3.5 h-3.5 text-amber-600/70 shrink-0" />
                <span className="truncate">{m.mbrWorkAt}</span>
              </p>
            )}
          </div>

          {/* Upper-Right 3-Dot Actions Menu -> Privacy Setting/Group & Message */}
          <button
            ref={dotButtonRef}
            type="button"
            onClick={handleToggleDotMenu}
            title={`More actions for ${fullName}`}
            aria-label={`More actions for ${fullName}`}
            aria-haspopup="menu"
            aria-expanded={isDotMenuOpen}
            className={`inline-flex items-center justify-center w-8 h-8 p-0 -mt-0.5 -mr-1 rounded-xl border transition-all shadow-2xs hover:shadow-xs cursor-pointer active:scale-95 shrink-0 ${
              isDotMenuOpen
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white'
                : 'bg-slate-50/90 hover:bg-slate-100 dark:bg-slate-800/80 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-700'
            }`}
          >
            <MoreVertical className="w-4 h-4 shrink-0" />
          </button>
        </div>

        {/* Styled Action Footer */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800/90 flex items-center justify-between gap-2">
          <div className="text-[11px] font-serif text-slate-500 dark:text-slate-400 truncate">
            {currentGroup ? (
              <span>
                Group: <strong className="font-semibold text-slate-700 dark:text-slate-200">{currentGroup.grpName}</strong>
              </span>
            ) : (
              <span className="italic text-slate-400">No group assigned</span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Story Book Icon Button -> Navigate to Member's BackStory */}
            <button
              type="button"
              onClick={handleOpenStory}
              title={`Read ${fullName}'s BackStory`}
              aria-label={`Read ${fullName}'s BackStory`}
              className="inline-flex items-center justify-center gap-1.5 w-9 h-9 p-0 sm:w-auto sm:h-8 sm:px-3 sm:py-0 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/70 text-xs font-serif font-bold transition-all shadow-2xs hover:shadow-xs cursor-pointer active:scale-95"
            >
              <BookOpen className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
              <span className="hidden sm:inline leading-none">BackStory</span>
            </button>
          </div>
        </div>
      </div>

      {/* Portaled 3-Dot Action Menu (prevents clipping by card overflow-hidden) */}
      {isDotMenuOpen &&
        dotMenuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dotMenuRef}
            role="menu"
            aria-label={`Actions for ${fullName}`}
            style={{ top: dotMenuPos.top, left: dotMenuPos.left }}
            className="fixed z-50 w-54 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1.5 overflow-hidden"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsDotMenuOpen(false);
                handleOpenGroupModal();
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-serif font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50/80 dark:hover:bg-blue-950/40 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
            >
              <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Privacy Setting / Group</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={handleMessageMember}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs font-serif font-semibold text-slate-700 dark:text-slate-200 hover:bg-amber-50/80 dark:hover:bg-amber-950/40 hover:text-amber-800 dark:hover:text-amber-300 transition-colors cursor-pointer"
            >
              <Mail className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
              <span>Message</span>
            </button>
          </div>,
          document.body
        )}

      {/* Group / Privacy Selection Modal Dialog */}
      {isGroupModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Assign group for ${fullName}`}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs"
            onClick={() => setIsGroupModalOpen(false)}
          >
            <div
              className="relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500" />

              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif font-bold text-base text-slate-900 dark:text-white truncate">
                      Connection Group
                    </h3>
                    <p className="text-xs font-serif text-slate-500 dark:text-slate-400 truncate">
                      Choose a private group for {fullName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Non-Public Group Options */}
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {nonPublicGroups.map((grp) => {
                  const isSelected = draftGrpId === grp.grpId;
                  return (
                    <button
                      key={grp.grpId}
                      type="button"
                      onClick={() => setDraftGrpId(grp.grpId)}
                      className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50/90 dark:bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/20 text-blue-900 dark:text-blue-200'
                          : 'bg-slate-50/60 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-blue-300 hover:bg-blue-50/30 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-blue-600 text-white'
                              : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500'
                          }`}
                        >
                          <Users className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-serif font-bold truncate">
                            {grp.grpName}
                          </div>
                          {grp.isCustom && (
                            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                              Custom Group
                            </span>
                          )}
                        </div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-blue-600 text-white'
                            : 'border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveGroup}
                  disabled={!draftGrpId}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white shadow-xs transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Group</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
});

export default MemberConnectionCard;
