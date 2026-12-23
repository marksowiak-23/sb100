/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Feather, Check, Save, Loader2, Sparkles } from 'lucide-react';
import { resolveMediaUrl } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { WriterPersona } from '../types';

interface StoryMatePersonaPanelProps {
  personas: WriterPersona[];
  selectedWriterId: string;
  onSelectWriterId: (id: string) => void;
  requireSelection?: boolean;
  selectionRequiredAlert?: boolean;
  isDirty?: boolean;
  saving?: boolean;
  onSave?: () => void;
  onCancel?: () => void;
}

export default function StoryMatePersonaPanel({
  personas,
  selectedWriterId,
  onSelectWriterId,
  requireSelection = false,
  selectionRequiredAlert = false,
  isDirty = false,
  saving = false,
  onSave,
  onCancel
}: StoryMatePersonaPanelProps) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xs overflow-hidden">
      {/* Shaded Panel Header */}
      <div className="relative px-6 py-4 md:px-8 md:py-5 bg-gradient-to-r from-[#EFECE4] via-[#EEF1F7] to-[#E9EFF8] dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 border-b border-[#DDD6C9] dark:border-slate-700 flex items-center gap-3">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 opacity-80" />
        <div className="w-9 h-9 rounded-xl bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-2xs shrink-0">
          <Feather className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <h3 className="font-serif text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
            Story Craft Assistant Persona
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 font-serif leading-snug mt-0.5">
            Select your preferred writing persona to guide AI co-authoring tone, vocabulary, and narrative style.
          </p>
        </div>
      </div>

      <div className="p-6 md:p-8 space-y-6">

      {requireSelection && (
        <div
          className={`p-3.5 sm:p-4 rounded-2xl border flex items-start gap-3 transition-all ${
            selectionRequiredAlert
              ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 ring-2 ring-amber-400/40 text-amber-950 dark:text-amber-100'
              : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs font-serif leading-relaxed">
            <strong className="font-bold">Choose your StoryMate AI to continue:</strong>{' '}
            Select a co-writing persona below and click <strong>Save Preferences</strong> before leaving this page.
          </div>
        </div>
      )}

      {/* Persona Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {personas.map((persona) => {
          const isSelected = selectedWriterId === persona.chWriterId;
          const personaImg = persona.chWriterProfilePic ? resolveMediaUrl(persona.chWriterProfilePic) : null;
          const displayName = persona.chWriterName || 'Assistant Persona';

          return (
            <div
              key={persona.chWriterId}
              onClick={() => onSelectWriterId(persona.chWriterId)}
              className={`p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 relative ${
                isSelected
                  ? 'bg-blue-50/40 dark:bg-blue-950/20 border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                  : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs'
              }`}
            >
              {/* Header line: Avatar + Name from chWriter table + Desc Badge */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  {personaImg ? (
                    <img
                      src={personaImg}
                      alt={displayName}
                      className="w-12 h-12 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0 shadow-xs"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-blue-600 dark:text-blue-400 font-serif font-bold text-sm shrink-0 border border-slate-200 dark:border-slate-700">
                      {displayName.charAt(0)}
                    </div>
                  )}
                  <div>
                    <h4 className="font-serif text-sm font-bold text-slate-900 dark:text-white">
                      {displayName}
                    </h4>
                    {persona.chWriterDesc && (
                      <span className="inline-block mt-1 px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700 rounded-full">
                        {persona.chWriterDesc}
                      </span>
                    )}
                  </div>
                </div>

                {/* Selection Check Circle */}
                <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors shrink-0 mt-1 ${
                  isSelected ? 'bg-blue-600 text-white' : 'border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800'
                }`}>
                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
              </div>

              {/* Prompt Instruction Excerpt */}
              {persona.chWriterPrompt && (
                <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 rounded-xl">
                  <p className="text-[11px] font-serif text-slate-600 dark:text-slate-400 leading-relaxed italic">
                    "{persona.chWriterPrompt}"
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
        {!requireSelection && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={onSave}
          disabled={saving || !isDirty || (requireSelection && !selectedWriterId)}
          className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold font-sans transition-all ${
            isDirty && !saving && (!requireSelection || Boolean(selectedWriterId))
              ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/30 active:scale-98 cursor-pointer'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed shadow-none opacity-65'
          }`}
        >
          {saving ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" />
              <span>Save Preferences</span>
            </>
          )}
        </button>
      </div>

      <AdminComponentTag name="StoryMatePersonaPanel" />
      </div>
    </div>
  );
}
