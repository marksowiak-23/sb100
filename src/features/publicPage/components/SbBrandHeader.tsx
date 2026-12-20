/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Globe } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface SbBrandHeaderProps {
  className?: string;
}

export default function SbBrandHeader({ className = '' }: SbBrandHeaderProps) {
  return (
    <div className={`space-y-1.5 relative ${className}`}>
      <h1 className="font-serif text-4xl md:text-5xl font-black text-slate-800 tracking-tight leading-none">
        BackStory
      </h1>
      <p className="font-serif text-sm italic text-slate-500 tracking-wide">
        Live it. Write it. Share it.
      </p>
      <div className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-blue-700/80 tracking-wide">
        <Globe className="w-3.5 h-3.5 text-blue-600/80 shrink-0" />
        <span>realbackstory.com</span>
      </div>
      <AdminComponentTag name="SbBrandHeader" />
    </div>
  );
}

export { SbBrandHeader as BrandHeader, SbBrandHeader as SbBrandHeaderCard };
