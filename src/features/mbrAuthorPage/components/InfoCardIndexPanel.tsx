/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  IdCard,
  User,
  Heart,
  Users,
  Plane,
  Home,
  GraduationCap,
  Briefcase,
  HeartPulse,
  Compass,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface InfoCardIndexPanelProps {
  activeSection: string;
  setActiveSection: (section: string) => void;
}

export interface InfoCardMenuItem {
  id: string;
  label: string;
  icon: React.ElementType;
  iconColorClass: string;
}

export const INFOCARD_MENU_ITEMS: InfoCardMenuItem[] = [
  {
    id: 'infocard:profile',
    label: 'My Profile',
    icon: User,
    iconColorClass: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'infocard:relationships',
    label: 'My Relationships',
    icon: Heart,
    iconColorClass: 'text-rose-500 dark:text-rose-400',
  },
  {
    id: 'infocard:family',
    label: 'My Family',
    icon: Users,
    iconColorClass: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'infocard:trips',
    label: 'My Trips and Vacations',
    icon: Plane,
    iconColorClass: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'infocard:residencies',
    label: 'My Residencies',
    icon: Home,
    iconColorClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'infocard:education',
    label: 'My Education',
    icon: GraduationCap,
    iconColorClass: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'infocard:employment',
    label: 'My Job History',
    icon: Briefcase,
    iconColorClass: 'text-slate-600 dark:text-slate-400',
  },
  {
    id: 'infocard:health',
    label: 'My Health Record',
    icon: HeartPulse,
    iconColorClass: 'text-teal-600 dark:text-teal-400',
  },
  {
    id: 'infocard:activities',
    label: 'My Activities and Hobbies',
    icon: Compass,
    iconColorClass: 'text-orange-600 dark:text-orange-400',
  },
];

function InfoCardIndexPanel({ activeSection, setActiveSection }: InfoCardIndexPanelProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const normalizedActive = (activeSection || '').trim().toLowerCase();

  return (
    <div className="bg-[#FDFCFB] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-[0_8px_20px_rgba(0,0,0,0.01)] flex flex-col gap-3 relative overflow-hidden">
      {/* Subtle Top Accent Bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-blue-500 to-amber-500 opacity-70" />

      {/* Header */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 pb-2 border-b border-[#EFECE7] dark:border-slate-800 cursor-pointer text-left group"
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-2 min-w-0">
          <IdCard className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <h3 className="font-serif text-sm font-bold text-slate-800 dark:text-slate-100 tracking-tight truncate">
            InfoCard Index
          </h3>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-transform duration-200 shrink-0 ${
            isExpanded ? '' : '-rotate-90'
          }`}
        />
      </button>

      {/* Menu Items */}
      {isExpanded && (
        <nav
          aria-label="InfoCard Index"
          onMouseLeave={() => setHoveredKey(null)}
          className="flex flex-col gap-0.5"
        >
          {INFOCARD_MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = normalizedActive === item.id;
            const isHovered = hoveredKey === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                onMouseEnter={() => setHoveredKey(item.id)}
                className={`relative w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs font-serif transition-colors cursor-pointer ${
                  isActive
                    ? 'text-blue-700 dark:text-blue-300 font-bold'
                    : 'text-slate-700 dark:text-slate-300 font-medium hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {/* Sliding Hover / Active Highlight Bar */}
                {(isHovered || (isActive && !hoveredKey)) && (
                  <motion.span
                    layoutId="infocard-index-active-bar"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                    className={`absolute inset-0 rounded-xl pointer-events-none ${
                      isActive
                        ? 'bg-blue-50/90 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800/70'
                        : 'bg-slate-100/80 dark:bg-slate-800/70'
                    }`}
                  />
                )}

                <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive ? 'text-blue-600 dark:text-blue-400' : item.iconColorClass
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                <ChevronRight
                  className={`relative z-10 w-3.5 h-3.5 shrink-0 transition-transform ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400 translate-x-0.5'
                      : 'text-slate-300 dark:text-slate-600'
                  }`}
                />
              </button>
            );
          })}
        </nav>
      )}

      <AdminComponentTag name="InfoCardIndexPanel" />
    </div>
  );
}

export default React.memo(InfoCardIndexPanel);
