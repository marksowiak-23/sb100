/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Camera } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface PhotoBookPageHeaderPanelProps {
  title?: string;
  tagline?: string;
  className?: string;
}

function PhotoBookPageHeaderPanel({
  title = 'Photo Book',
  tagline = "Preserve your family's photographic legacy",
  className = '',
}: PhotoBookPageHeaderPanelProps) {
  return (
    <div className={`hidden lg:block space-y-1 relative ${className}`}>
      <h1 className="font-serif text-3xl font-black text-slate-800 dark:text-white tracking-tight leading-none flex items-center gap-2.5">
        <Camera className="w-7 h-7 text-slate-800 dark:text-slate-200 shrink-0" />
        <span>{title}</span>
      </h1>
      <p className="font-serif text-xs italic text-slate-500 dark:text-slate-400">
        {tagline}
      </p>
      <AdminComponentTag name="PhotoBookPageHeaderPanel" />
    </div>
  );
}

export default React.memo(PhotoBookPageHeaderPanel);
