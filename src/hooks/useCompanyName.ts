/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { sysConfigApi } from '@/src/services/api';

const DEFAULT_COMPANY_NAME = 'Got2Be Enterprises, LLC';

let cachedCompanyName: string = DEFAULT_COMPANY_NAME;
let isInitialized = false;
const listeners = new Set<(name: string) => void>();

function notifyListeners(name: string) {
  const next = (name || '').trim() || DEFAULT_COMPANY_NAME;
  cachedCompanyName = next;
  listeners.forEach((listener) => listener(next));
}

if (typeof window !== 'undefined' && !isInitialized) {
  isInitialized = true;

  sysConfigApi
    .getSysConfigByTag('COMPANY_NAME')
    .then((cfg) => {
      if (cfg && cfg.configValue) {
        notifyListeners(String(cfg.configValue));
      }
    })
    .catch(() => {
      // Keep default fallback when offline or in sandbox
    });

  window.addEventListener('sysconfig:changed', (e: Event) => {
    const customEvent = e as CustomEvent;
    if (customEvent.detail?.configTag === 'COMPANY_NAME') {
      if (customEvent.detail.deleted) {
        notifyListeners(DEFAULT_COMPANY_NAME);
      } else if (customEvent.detail.configValue !== undefined) {
        notifyListeners(String(customEvent.detail.configValue));
      }
    }
  });
}

/**
 * Hook to read the dynamic COMPANY_NAME system configuration property.
 */
export function useCompanyName(): string {
  const [companyName, setCompanyName] = useState<string>(cachedCompanyName);

  useEffect(() => {
    setCompanyName(cachedCompanyName);
    listeners.add(setCompanyName);
    return () => {
      listeners.delete(setCompanyName);
    };
  }, []);

  return companyName;
}

export default useCompanyName;
