/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { authSecurityApi, CaptchaPublicConfig } from '@/src/services/api';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, any>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let _cachedConfigPromise: Promise<CaptchaPublicConfig> | null = null;
let _turnstileScriptPromise: Promise<void> | null = null;

function getCachedCaptchaConfig(): Promise<CaptchaPublicConfig> {
  if (!_cachedConfigPromise) {
    _cachedConfigPromise = authSecurityApi
      .getCaptchaConfig()
      .catch(() => ({ enabled: false, provider: 'turnstile', siteKey: null }));
  }
  return _cachedConfigPromise;
}

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (_turnstileScriptPromise) return _turnstileScriptPromise;

  _turnstileScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Turnstile')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      _turnstileScriptPromise = null;
      reject(new Error('Failed to load Turnstile script'));
    };
    document.head.appendChild(script);
  });

  return _turnstileScriptPromise;
}

interface TurnstileWidgetProps {
  action: 'register' | 'forgot_password' | 'forgot_username' | 'resend_verification';
  onToken: (token: string | null) => void;
  onStatusChange?: (status: { enabled: boolean; ready: boolean }) => void;
  resetSignal?: number;
  className?: string;
}

export default function TurnstileWidget({
  action,
  onToken,
  onStatusChange,
  resetSignal = 0,
  className = '',
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const onStatusRef = useRef(onStatusChange);
  onTokenRef.current = onToken;
  onStatusRef.current = onStatusChange;

  const [config, setConfig] = useState<CaptchaPublicConfig | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    getCachedCaptchaConfig().then((cfg) => {
      if (!active) return;
      setConfig(cfg);
      if (!cfg.enabled || !cfg.siteKey) {
        onStatusRef.current?.({ enabled: false, ready: true });
      } else {
        onStatusRef.current?.({ enabled: true, ready: false });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!config?.enabled || !config.siteKey) return;
    let active = true;

    loadTurnstileScript()
      .then(() => {
        if (!active || !containerRef.current || !window.turnstile) return;
        if (widgetIdRef.current) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {}
          widgetIdRef.current = null;
        }
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: config.siteKey,
          action,
          theme: 'auto',
          callback: (token: string) => {
            onTokenRef.current(token);
            onStatusRef.current?.({ enabled: true, ready: true });
          },
          'expired-callback': () => {
            onTokenRef.current(null);
            onStatusRef.current?.({ enabled: true, ready: false });
          },
          'error-callback': () => {
            onTokenRef.current(null);
            onStatusRef.current?.({ enabled: true, ready: false });
          },
        });
      })
      .catch(() => {
        if (active) {
          setLoadFailed(true);
          onTokenRef.current(null);
          onStatusRef.current?.({ enabled: true, ready: false });
        }
      });

    return () => {
      active = false;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
        widgetIdRef.current = null;
      }
    };
  }, [config, action]);

  useEffect(() => {
    if (resetSignal > 0 && widgetIdRef.current && window.turnstile) {
      try {
        onTokenRef.current(null);
        onStatusRef.current?.({ enabled: true, ready: false });
        window.turnstile.reset(widgetIdRef.current);
      } catch {}
    }
  }, [resetSignal]);

  if (!config?.enabled || !config.siteKey) {
    return null;
  }

  return (
    <div className={`flex flex-col items-center justify-center gap-1.5 pt-1 ${className}`}>
      <div ref={containerRef} className="min-h-[65px] flex items-center justify-center" />
      {loadFailed ? (
        <p className="text-[11px] text-rose-600 text-center">
          Unable to load security verification widget. Please disable ad-blockers for this page and refresh.
        </p>
      ) : (
        <div className="flex items-center gap-1 text-[10px] text-slate-400">
          <ShieldCheck className="w-3 h-3 text-emerald-500" />
          <span>Protected by Cloudflare Turnstile</span>
        </div>
      )}
    </div>
  );
}
