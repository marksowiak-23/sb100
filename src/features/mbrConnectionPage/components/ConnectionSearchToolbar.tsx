import React from 'react';
import { Search, Filter, Printer, ChevronDown, Users } from 'lucide-react';
import { UnifiedGroupOption, ConnectionFilterType } from '../types';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

interface ConnectionSearchToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  groupFilter: ConnectionFilterType;
  onGroupFilterChange: (filter: ConnectionFilterType) => void;
  groups: UnifiedGroupOption[];
  totalMembers: number;
  assignedCount: number;
  onPrintPdf?: () => void;
}

export default function ConnectionSearchToolbar({
  searchQuery,
  onSearchChange,
  groupFilter,
  onGroupFilterChange,
  groups,
  totalMembers,
  assignedCount,
  onPrintPdf
}: ConnectionSearchToolbarProps) {
  return (
    <div className="relative bg-[#FDFCFB] dark:bg-slate-900 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#EFECE7] dark:border-slate-800 shadow-[0_8px_20px_rgba(0,0,0,0.02)] mb-6 space-y-4 overflow-hidden group">
      {/* Top Accent Bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-75 group-hover:opacity-100 transition-opacity" />

      {/* Top Header Row */}
      <div className="flex items-center justify-between gap-3 flex-wrap pt-0.5 pb-3 border-b border-slate-100 dark:border-slate-800/80">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200/70 dark:border-blue-800/70 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
            <Users className="w-3.5 h-3.5" />
          </div>
          <h3 className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
            Search My Connections
          </h3>
        </div>

        {/* Counts badge & Print PDF */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-sans font-semibold bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/70">
            <span>Connections:</span>
            <strong className="font-mono">{totalMembers}</strong>
          </span>

          {onPrintPdf && (
            <button
              type="button"
              onClick={onPrintPdf}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 shadow-2xs hover:shadow-xs transition-all cursor-pointer shrink-0"
              title="Generate and download a PDF report based on current filter"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 transition-colors" />
              <span>Print PDF</span>
            </button>
          )}
        </div>
      </div>

      {/* Search Box */}
      <div className="relative w-full">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search members by name or location..."
          className="w-full pl-10 pr-4 py-2.5 bg-slate-50/80 hover:bg-slate-50 focus:bg-white dark:bg-slate-800/80 dark:focus:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-2xs"
        />
      </div>

      {/* Group Filter Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 flex-wrap">
          <label htmlFor="connection-group-filter" className="text-xs font-sans font-semibold text-slate-600 dark:text-slate-400 flex items-center gap-1.5 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <span>Filter by Group:</span>
          </label>
          <div className="relative min-w-[200px] sm:min-w-[220px]">
            <select
              id="connection-group-filter"
              value={groupFilter}
              onChange={(e) => onGroupFilterChange(e.target.value as ConnectionFilterType)}
              className="w-full appearance-none pl-3.5 pr-9 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100/80 dark:hover:bg-slate-750 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-sans font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer shadow-2xs"
            >
              <option value="ALL">All Connections ({totalMembers})</option>
              {groups.map(grp => (
                <option key={grp.grpId} value={grp.grpId}>
                  {grp.grpName}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {groupFilter !== 'ALL' && groupFilter !== 'ASSIGNED' && (
          <button
            type="button"
            onClick={() => onGroupFilterChange('ALL')}
            className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-sans font-semibold self-start sm:self-auto cursor-pointer"
          >
            Clear filter
          </button>
        )}
      </div>

      <AdminComponentTag name="ConnectionSearchToolbar.tsx" />
    </div>
  );
}

