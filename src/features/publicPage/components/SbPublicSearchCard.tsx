import React from 'react';
import { Search, Users, MapPin, RotateCw } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { UserLocation } from '@/src/utils/userLocation';

interface SbPublicSearchCardProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  userLocation?: UserLocation | null;
  proximityEnabled?: boolean;
  setProximityEnabled?: (val: boolean) => void;
  onRefreshLocation?: () => void;
}

export default function SbPublicSearchCard({
  searchQuery,
  setSearchQuery,
  userLocation,
  proximityEnabled = true,
  setProximityEnabled,
  onRefreshLocation
}: SbPublicSearchCardProps) {
  return (
    <div className="bg-[#FDFCFB] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-[0_8px_20px_rgba(0,0,0,0.01)] relative overflow-hidden group">
      {/* Top Header Banner with Background Image */}
      <div
        className="relative px-4 py-3.5 sm:px-6 sm:py-4 bg-cover bg-center"
        style={{ backgroundImage: "url('/storybook_friends_connection.webp')" }}
      >
        {/* Gradient Overlay for Crisp Legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#0F1B35]/85 via-[#0F1B35]/72 to-[#0F1B35]/55" />

        {/* Top Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-80 group-hover:opacity-100 transition-opacity" />

        <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <Users className="w-4 h-4 text-amber-300 shrink-0 drop-shadow-xs" />
            <h3 className="text-sm sm:text-[15px] font-serif font-bold text-white leading-snug drop-shadow-xs">
              Discover Friends, Family, and Others Telling Their Story
            </h3>
          </div>

          {userLocation && (
            <div className="ml-auto flex items-center gap-1 text-[11px] font-sans font-medium text-white/95 bg-slate-900/45 backdrop-blur-xs border border-white/20 px-2.5 py-0.5 rounded-full max-w-[190px] sm:max-w-none shrink-0">
              <MapPin className="w-3 h-3 text-rose-400 shrink-0" />
              <span className="truncate">{userLocation.label}</span>
              {onRefreshLocation && (
                <button
                  type="button"
                  onClick={onRefreshLocation}
                  title="Detect/Refresh current location"
                  className="ml-1 text-white/70 hover:text-white cursor-pointer transition-colors shrink-0"
                >
                  <RotateCw className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:px-6 sm:py-4 space-y-3">
        {/* Search Input and Button Form */}
        <form onSubmit={(e) => e.preventDefault()} className="flex gap-2">
          <div className="relative flex-grow min-w-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, location, school, work..."
              className="w-full bg-slate-50/70 hover:bg-slate-50 focus:bg-white dark:bg-slate-800 dark:hover:bg-slate-800/90 dark:focus:bg-slate-800 text-slate-800 dark:text-white placeholder-slate-400 text-xs sm:text-sm rounded-lg sm:rounded-xl border border-[#EFECE7] dark:border-slate-700 outline-none py-1.5 sm:py-2 pl-9 sm:pl-10 pr-3 transition-all duration-150 shadow-sm focus:border-slate-800 dark:focus:border-slate-500 focus:ring-1 focus:ring-slate-800 dark:focus:ring-slate-500"
            />
            <Search className="absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <button
            type="submit"
            className="px-4 sm:px-5 py-1.5 sm:py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-lg sm:rounded-xl border border-blue-600 cursor-pointer shadow-sm transition-all duration-150 shrink-0"
          >
            Search
          </button>
        </form>

      {searchQuery.trim().length === 1 && (
        <div className="text-[11px] font-sans text-amber-600 dark:text-amber-400 -mt-1 pl-1">
          Type at least 2 characters to search by name, location, school, or work
        </div>
      )}

      {/* Proximity Checkbox & Status Row (Mobile-Optimized) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1 border-t border-slate-100 dark:border-slate-800/80">
        <label className="inline-flex items-center gap-2 cursor-pointer select-none group">
          <input
            type="checkbox"
            checked={Boolean(userLocation && proximityEnabled)}
            disabled={!userLocation}
            onChange={(e) => {
              if (setProximityEnabled) {
                setProximityEnabled(e.target.checked);
              }
              if (!userLocation && onRefreshLocation) {
                onRefreshLocation();
              }
            }}
            className="w-4 h-4 rounded-md border-[#D8D4CE] dark:border-slate-700 text-blue-600 focus:ring-blue-500/20 focus:ring-2 cursor-pointer transition-all accent-blue-600 disabled:opacity-50"
          />
          <div className="flex items-center gap-1.5 flex-wrap">
            <MapPin className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 group-hover:text-rose-600 transition-colors shrink-0" />
            <span className="text-xs font-serif font-medium text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
              Prioritize Near Me
            </span>
            {userLocation?.label && (
              <span className="text-[11px] font-sans text-slate-500 dark:text-slate-400">
                ({userLocation.label})
              </span>
            )}
          </div>
        </label>

        {userLocation && proximityEnabled ? (
          <span className="text-[11px] font-sans font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/60 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 self-start sm:self-auto">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span>Nearby members first</span>
          </span>
        ) : (
          <span className="text-[11px] font-sans text-slate-400 dark:text-slate-500 self-start sm:self-auto">
            {userLocation ? 'Showing all members globally' : 'Location not detected'}
          </span>
        )}
      </div>
      </div>

      <AdminComponentTag name="SbPublicSearchCard" />
    </div>
  );
}
