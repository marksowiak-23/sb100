/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Mail, Sparkles, Send, ArrowRight } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

interface InviteOthersViaEmailCardProps {
  onOpenModal: () => void;
}

export default function InviteOthersViaEmailCard({
  onOpenModal,
}: InviteOthersViaEmailCardProps) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-800 via-[#1B2B40] to-[#132234] p-5 text-white shadow-md border border-slate-700/70 group">
      {/* Subtle Ambient Glows */}
      <div className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-amber-300/10 blur-2xl group-hover:bg-amber-300/15 transition-colors duration-500" />
      <div className="pointer-events-none absolute -bottom-12 -left-8 w-32 h-32 rounded-full bg-sky-300/10 blur-2xl" />
      <div className="pointer-events-none absolute right-2 bottom-2 opacity-[0.05] text-white">
        <Mail className="w-24 h-24 -rotate-12" />
      </div>

      <div className="relative z-10 space-y-3.5">
        {/* Top Row: Icon + Pill Badge */}
        <div className="flex items-center justify-between gap-2">
          <div className="w-9 h-9 rounded-2xl bg-amber-200/15 border border-amber-200/25 text-amber-200 flex items-center justify-center shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-white/8 text-slate-200 border border-white/15">
            <Sparkles className="w-3 h-3 text-amber-300/80" />
            4 Templates
          </span>
        </div>

        {/* Title & Copy */}
        <div>
          <h3 className="font-serif text-base font-bold text-white leading-snug tracking-tight">
            Invite Others via Email
          </h3>
          <p className="text-[11px] text-slate-300/90 leading-relaxed mt-1">
            Grow your story circle. Choose a BackStory invite template, add your personal note, and send to family or friends in seconds.
          </p>
        </div>

        {/* Muted Warm CTA Button */}
        <button
          type="button"
          onClick={onOpenModal}
          className="w-full py-2.5 px-4 rounded-2xl bg-amber-200/90 hover:bg-amber-200 text-slate-900 text-xs font-serif font-bold shadow-xs transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer group/btn"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send an Invitation</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
        </button>

        {/* Admin Component Tag */}
        <div className="pt-1 flex justify-center">
          <AdminComponentTag name="InviteOthersViaEmailCard" />
        </div>
      </div>
    </div>
  );
}
