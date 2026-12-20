/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { sysConfigApi, refreshActiveSessionToken } from '@/src/services/api';

interface UseSessionTimeoutOptions {
  isLoggedIn: boolean;
  onTimeout: () => void;
  defaultTimeoutMinutes?: number;
}

interface UseSessionTimeoutReturn {
  isWarningOpen: boolean;
  remainingSeconds: number;
  renewSession: () => void;
  timeoutMinutes: number;
}

const WARNING_DURATION_SECONDS = 60;
const JWT_REFRESH_THRESHOLD_SECONDS = 15 * 60; // Silently refresh active sessions when < 15 min remain
const JWT_REFRESH_MIN_INTERVAL_MS = 60_000;

interface DecodedJwtMeta {
  exp?: number;
  is_impersonation?: boolean;
}

function decodeStoredJwt(): DecodedJwtMeta | null {
  try {
    if (typeof window === 'undefined') return null;
    const token = sessionStorage.getItem('sb_token');
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return JSON.parse(atob(padded)) as DecodedJwtMeta;
  } catch {
    return null;
  }
}

/**
 * Decode a JWT payload's `exp` claim (in seconds) without external dependencies.
 * Returns true if the token is present and already expired.
 */
function isStoredJwtExpired(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    const userRaw = sessionStorage.getItem('user');
    if (!userRaw) return false;
    // Sandbox sessions don't use a live JWT
    if (sessionStorage.getItem('sandbox_mbr') && !sessionStorage.getItem('sb_token')) {
      return false;
    }
    const token = sessionStorage.getItem('sb_token');
    if (!token) return true;
    const payload = decodeStoredJwt();
    if (typeof payload?.exp === 'number') {
      return Math.floor(Date.now() / 1000) >= payload.exp;
    }
  } catch {
    // Ignore malformed/non-JWT tokens
  }
  return false;
}

function shouldProactivelyRefreshJwt(): boolean {
  const payload = decodeStoredJwt();
  if (!payload || typeof payload.exp !== 'number') return false;
  if (payload.is_impersonation === true) return false;
  const remaining = payload.exp - Math.floor(Date.now() / 1000);
  return remaining > 0 && remaining <= JWT_REFRESH_THRESHOLD_SECONDS;
}

/**
 * useSessionTimeout Hook
 *
 * Monitors user inactivity while authenticated, retrieves the dynamic
 * `SESSION_TIMEOUT_MINUTES` property from the backend sysConfig, checks
 * stored JWT expiration, and handles tab sleep / focus wakeups reliably
 * before allowing user interaction to reset the inactivity timer.
 */
export function useSessionTimeout({
  isLoggedIn,
  onTimeout,
  defaultTimeoutMinutes = 30
}: UseSessionTimeoutOptions): UseSessionTimeoutReturn {
  const [timeoutMinutes, setTimeoutMinutes] = useState<number>(defaultTimeoutMinutes);
  const [isWarningOpen, setIsWarningOpen] = useState<boolean>(false);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(WARNING_DURATION_SECONDS);

  const lastActivityRef = useRef<number>(Date.now());
  const lastJwtRefreshAttemptRef = useRef<number>(0);
  const isWarningOpenRef = useRef<boolean>(false);
  const timeoutMinutesRef = useRef<number>(timeoutMinutes);
  const hasTimedOutRef = useRef<boolean>(false);
  const onTimeoutRef = useRef<() => void>(onTimeout);

  isWarningOpenRef.current = isWarningOpen;
  timeoutMinutesRef.current = timeoutMinutes;
  onTimeoutRef.current = onTimeout;

  // 1. Fetch configured SESSION_TIMEOUT_MINUTES from sysConfig
  useEffect(() => {
    let isMounted = true;
    const fetchTimeoutConfig = async () => {
      try {
        const config = await sysConfigApi.getSysConfigByTag('SESSION_TIMEOUT_MINUTES');
        if (isMounted && config && config.configValue) {
          const parsed = parseInt(config.configValue, 10);
          if (!isNaN(parsed) && parsed > 0) {
            setTimeoutMinutes(parsed);
          }
        }
      } catch {
        // Maintain default timeout on offline / error
      }
    };

    if (isLoggedIn) {
      hasTimedOutRef.current = false;
      fetchTimeoutConfig();
    }

    const handleSysConfigChanged = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail?.configTag === 'SESSION_TIMEOUT_MINUTES') {
        if (customEvent.detail.deleted) {
          setTimeoutMinutes(defaultTimeoutMinutes);
        } else {
          const parsed = parseInt(String(customEvent.detail.configValue ?? ''), 10);
          if (!isNaN(parsed) && parsed > 0) {
            setTimeoutMinutes(parsed);
          }
        }
      }
    };
    window.addEventListener('sysconfig:changed', handleSysConfigChanged);

    return () => {
      isMounted = false;
      window.removeEventListener('sysconfig:changed', handleSysConfigChanged);
    };
  }, [isLoggedIn, defaultTimeoutMinutes]);

  // Shared expiration evaluator (returns true if already expired)
  const evaluateSessionState = useCallback((): boolean => {
    if (!isLoggedIn || hasTimedOutRef.current) return hasTimedOutRef.current;

    const now = Date.now();
    const elapsedSeconds = Math.floor((now - lastActivityRef.current) / 1000);
    const totalTimeoutSeconds = timeoutMinutesRef.current * 60;
    const warningThresholdSeconds = Math.max(0, totalTimeoutSeconds - WARNING_DURATION_SECONDS);

    if (elapsedSeconds >= totalTimeoutSeconds || isStoredJwtExpired()) {
      hasTimedOutRef.current = true;
      setIsWarningOpen(false);
      onTimeoutRef.current();
      return true;
    }

    if (elapsedSeconds >= warningThresholdSeconds) {
      const remaining = Math.max(0, totalTimeoutSeconds - elapsedSeconds);
      setRemainingSeconds(remaining);
      setIsWarningOpen(true);
    } else if (isWarningOpenRef.current) {
      setIsWarningOpen(false);
    }
    return false;
  }, [isLoggedIn]);

  // 2. Activity registration (ALWAYS check expiration BEFORE resetting lastActivityRef)
  const registerActivity = useCallback(() => {
    if (evaluateSessionState()) {
      return;
    }
    // Only reset automatically if the warning modal is not currently showing.
    // When the warning modal is active, the user must explicitly click "Stay Signed In".
    if (!isWarningOpenRef.current) {
      const now = Date.now();
      lastActivityRef.current = now;
      if (
        shouldProactivelyRefreshJwt() &&
        now - lastJwtRefreshAttemptRef.current > JWT_REFRESH_MIN_INTERVAL_MS
      ) {
        lastJwtRefreshAttemptRef.current = now;
        void refreshActiveSessionToken();
      }
    }
  }, [evaluateSessionState]);

  // 3. User interaction + tab wakeup (visibilitychange / focus) listeners
  useEffect(() => {
    if (!isLoggedIn) return;

    // Reset last activity to current time upon login/mount
    lastActivityRef.current = Date.now();
    hasTimedOutRef.current = false;

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'pointerdown'
    ];

    let lastThrottledTime = 0;
    const handleUserInteraction = () => {
      const now = Date.now();
      if (now - lastThrottledTime > 1000) {
        lastThrottledTime = now;
        registerActivity();
      }
    };

    const handleWakeCheck = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        evaluateSessionState();
      }
    };

    events.forEach((event) => {
      window.addEventListener(event, handleUserInteraction, { passive: true });
    });
    window.addEventListener('focus', handleWakeCheck);
    document.addEventListener('visibilitychange', handleWakeCheck);

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, handleUserInteraction);
      });
      window.removeEventListener('focus', handleWakeCheck);
      document.removeEventListener('visibilitychange', handleWakeCheck);
    };
  }, [isLoggedIn, registerActivity, evaluateSessionState]);

  // 4. Timer interval tick (checks inactivity every second)
  useEffect(() => {
    if (!isLoggedIn) {
      setIsWarningOpen(false);
      setRemainingSeconds(WARNING_DURATION_SECONDS);
      hasTimedOutRef.current = false;
      return;
    }

    const interval = setInterval(() => {
      evaluateSessionState();
    }, 1000);

    return () => clearInterval(interval);
  }, [isLoggedIn, timeoutMinutes, evaluateSessionState]);

  // 5. Explicit session renewal action
  const renewSession = useCallback(() => {
    if (isStoredJwtExpired()) {
      hasTimedOutRef.current = true;
      setIsWarningOpen(false);
      onTimeoutRef.current();
      return;
    }
    const now = Date.now();
    lastActivityRef.current = now;
    setIsWarningOpen(false);
    setRemainingSeconds(WARNING_DURATION_SECONDS);
    if (now - lastJwtRefreshAttemptRef.current > 10_000) {
      lastJwtRefreshAttemptRef.current = now;
      void refreshActiveSessionToken();
    }
  }, []);

  return {
    isWarningOpen,
    remainingSeconds,
    renewSession,
    timeoutMinutes
  };
}
