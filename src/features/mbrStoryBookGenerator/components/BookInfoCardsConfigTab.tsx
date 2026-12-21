/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  LayoutGrid,
  CheckSquare,
  Square,
  Info,
  ArrowUpToLine,
  ArrowDownToLine,
  BookMarked,
  Loader2,
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import type {
  BookInfoCardConfig,
  BookInfoCardPanelData,
  InfoCardPanelKey,
  InfoCardPlacement,
} from '../utils/bookInfoCardUtils';

export interface BookInfoCardsConfigTabProps {
  panels: BookInfoCardPanelData[];
  loading: boolean;
  config: BookInfoCardConfig;
  onChangePlacement: (placement: InfoCardPlacement) => void;
  onTogglePanel: (key: InfoCardPanelKey, enabled: boolean) => void;
  onSelectAllAvailable: (enabled: boolean) => void;
}

const PLACEMENT_OPTIONS: Array<{
  id: InfoCardPlacement;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'topic_start',
    title: 'Beginning of Each Topic',
    description: 'Appears right after each Topic Part divider, before its stories.',
    icon: ArrowUpToLine,
  },
  {
    id: 'topic_end',
    title: 'End of Each Topic',
    description: 'Appears after the final story in each Topic as a summary grid.',
    icon: ArrowDownToLine,
  },
  {
    id: 'appendix',
    title: 'Appendix (Back of Book)',
    description: 'Groups all selected Info Card grids into a dedicated Appendix section.',
    icon: BookMarked,
  },
];

function BookInfoCardsConfigTab({
  panels,
  loading,
  config,
  onChangePlacement,
  onTogglePanel,
  onSelectAllAvailable,
}: BookInfoCardsConfigTabProps) {
  const populatedPanels = panels.filter((p) => p.rows.length > 0);
  const enabledCount = populatedPanels.filter((p) => config.enabledPanels[p.key]).length;

  return (
    <div className="space-y-6 relative">
      {/* Intro Note */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs font-serif text-amber-950"
      >
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Include your <span className="font-bold">Info Card Grid Panels</span> (Family, Residences, Education, Career, Trips, and more) as formatted quick-reference tables inside your printed book. Panels without entries are disabled until you add records on your Author page.
        </p>
      </div>

      {/* Placement Selector */}
      <div className="space-y-2.5">
        <div>
          <h3 className="font-serif font-bold text-sm text-slate-900">
            Where Should Info Card Grids Appear?
          </h3>
          <p className="font-serif text-xs text-slate-500">
            Choose whether grids appear inside each matching Topic Part or together as a back-of-book Appendix.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {PLACEMENT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = config.placement === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangePlacement(opt.id)}
                className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer space-y-1.5 ${
                  isSelected
                    ? 'border-amber-600 bg-amber-50/80 shadow-2xs ring-1 ring-amber-500/30'
                    : 'border-[#EFECE7] bg-white hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                      isSelected
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span
                    className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                      isSelected ? 'border-amber-700' : 'border-slate-300'
                    }`}
                  >
                    {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-amber-700" />}
                  </span>
                </div>
                <div className="font-serif font-bold text-xs text-slate-900 leading-snug">
                  {opt.title}
                </div>
                <p className="font-serif text-[11px] text-slate-500 leading-snug">
                  {opt.description}
                </p>
              </button>
            );
          })}
        </div>

        {config.placement !== 'appendix' && (
          <p className="text-[11px] font-serif italic text-slate-500 px-1">
            Tip: If you enable an Info Card panel whose topic doesn&apos;t have any included stories yet, it will automatically be placed in the Appendix so nothing is left out.
          </p>
        )}
      </div>

      {/* Info Card Panels Checklist */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE7] pb-2.5">
          <div>
            <h3 className="font-serif font-bold text-sm text-slate-900 flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-amber-700" />
              <span>Select Info Card Grid Panels</span>
            </h3>
            <p className="font-serif text-xs text-slate-500">
              {enabledCount} of {populatedPanels.length} populated{' '}
              {populatedPanels.length === 1 ? 'panel' : 'panels'} included in your book
            </p>
          </div>

          {populatedPanels.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectAllAvailable(true)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-serif font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Select All Available
              </button>
              <button
                type="button"
                onClick={() => onSelectAllAvailable(false)}
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-serif font-semibold text-slate-600 cursor-pointer transition-colors"
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs font-serif text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-amber-700" />
            <span>Loading your Info Card grid panels...</span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {panels.map((panel) => {
              const hasContent = panel.rows.length > 0;
              const isIncluded = hasContent && !!config.enabledPanels[panel.key];

              return (
                <div
                  key={panel.key}
                  className={`rounded-2xl border transition-all p-3.5 ${
                    !hasContent
                      ? 'border-slate-200/70 bg-slate-50/70 opacity-60'
                      : isIncluded
                        ? 'border-amber-300/90 bg-amber-50/35 shadow-2xs'
                        : 'border-[#EFECE7] bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      disabled={!hasContent}
                      onClick={() => hasContent && onTogglePanel(panel.key, !isIncluded)}
                      className={`flex items-start gap-2.5 text-left flex-1 min-w-0 ${
                        hasContent ? 'cursor-pointer' : 'cursor-not-allowed'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {isIncluded ? (
                          <CheckSquare className="w-4 h-4 text-amber-700" />
                        ) : (
                          <Square
                            className={`w-4 h-4 ${
                              hasContent ? 'text-slate-400' : 'text-slate-300'
                            }`}
                          />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`font-serif font-bold text-sm ${
                              hasContent ? 'text-slate-900' : 'text-slate-500'
                            }`}
                          >
                            {panel.label}
                          </span>
                          <span className="text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            {panel.topicCategory}
                          </span>
                        </div>
                        <p className="font-serif text-[11px] text-slate-500 mt-0.5">
                          {panel.description}
                        </p>
                      </div>
                    </button>

                    <div className="shrink-0">
                      {hasContent ? (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-serif font-semibold ${
                            isIncluded
                              ? 'bg-amber-100 text-amber-900 border border-amber-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {panel.rows.length} {panel.rows.length === 1 ? 'entry' : 'entries'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-sans font-semibold bg-slate-200/70 text-slate-500">
                          No content yet
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Subtle mini-preview of first 2 rows when enabled */}
                  {isIncluded && panel.rows.length > 0 && (
                    <div className="mt-2.5 ml-6.5 rounded-xl border border-[#EFECE7] bg-white/90 overflow-hidden">
                      <div className="grid grid-cols-3 gap-2 px-2.5 py-1.5 bg-[#F6F2EA] text-[10px] font-sans font-bold uppercase tracking-wider text-amber-900/80 border-b border-[#EFECE7]">
                        <span className="truncate">{panel.columns[0]}</span>
                        <span className="truncate">{panel.columns[1]}</span>
                        <span className="truncate">{panel.columns[2]}</span>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {panel.rows.slice(0, 2).map((r, i) => (
                          <div
                            key={i}
                            className="grid grid-cols-3 gap-2 px-2.5 py-1.5 text-[11px] font-serif text-slate-700"
                          >
                            <span className="font-semibold text-slate-900 truncate">{r.col1}</span>
                            <span className="truncate">{r.col2}</span>
                            <span className="truncate text-slate-500">{r.col3}</span>
                          </div>
                        ))}
                      </div>
                      {panel.rows.length > 2 && (
                        <div className="px-2.5 py-1 bg-slate-50/70 text-[10px] font-serif italic text-slate-500 border-t border-slate-100">
                          + {panel.rows.length - 2} more {panel.rows.length - 2 === 1 ? 'entry' : 'entries'} in printed grid
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AdminComponentTag name="BookInfoCardsConfigTab" />
    </div>
  );
}

export default React.memo(BookInfoCardsConfigTab);
