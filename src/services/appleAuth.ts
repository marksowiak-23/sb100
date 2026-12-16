/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { API_BASE_URL } from './api';

export const APPLE_CALLBACK_PATH = '/auth/apple/callback';
export const APPLE_OAUTH_ERROR_STORAGE_KEY = 'sb_apple_oauth_error';

export interface AppleOAuthCallbackResult {
  ticket?: string;
  error?: string;
  returnTab: string;
  targetStoryMemberId?: string | null;
}

let _cachedAppleCallbackResult: AppleOAuthCallbackResult | null | undefined = undefined;

/**
 * Initiates Sign in with Apple in the SAME browser window by requesting a
 * server-signed CSRF state and Apple authorize URL from sb-api.
 */
export async function startAppleRedirectSignIn(options?: {
  returnTab?: string;
  targetStoryMemberId?: string | null;
}): Promise<void> {
  sessionStorage.removeItem(APPLE_OAUTH_ERROR_STORAGE_KEY);

  const params = new URLSearchParams({
    origin: window.location.origin,
    return_tab: options?.returnTab || 'publicPage',
  });
  if (options?.targetStoryMemberId) {
    params.set('target_story_member_id', options.targetStoryMemberId);
  }

  const resp = await fetch(`${API_BASE_URL}/users/apple-auth/start?${params.toString()}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!resp.ok) {
    let message = 'Sign in with Apple is not configured yet.';
    try {
      const errData = await resp.json();
      if (errData?.detail) {
        message = typeof errData.detail === 'string' ? errData.detail : JSON.stringify(errData.detail);
      }
    } catch {}
    throw new Error(message);
  }

  const data = await resp.json();
  if (!data?.authorize_url) {
    throw new Error('Unable to initialize Sign in with Apple. Please try again.');
  }

  window.location.assign(data.authorize_url);
}

/**
 * Synchronously checks whether the current browser URL is an Apple OAuth callback
 * (/auth/apple/callback) so App.tsx can render the opaque sign-in splash on frame 0
 * with zero public-page flash.
 */
export function isAppleOAuthCallbackUrl(): boolean {
  if (_cachedAppleCallbackResult !== undefined) {
    return Boolean(_cachedAppleCallbackResult?.ticket);
  }
  if (typeof window === 'undefined') return false;
  return window.location.pathname === APPLE_CALLBACK_PATH;
}

/**
 * Parses the Apple OAuth callback query parameters (/auth/apple/callback?ticket=... or ?error=...),
 * cleans the URL back to '/', and memoizes the result at module scope so React StrictMode
 * double-invoked effects receive the exact same payload.
 */
const ALLOWED_APPLE_RETURN_TABS = new Set(['publicPage', 'mbrLogonPage', 'mbrRegistrationPage']);

function mapSafeAppleError(rawError: string): string {
  const lower = rawError.trim().toLowerCase();
  if (lower.includes('cancel') || lower.includes('user_cancelled')) {
    return 'Apple Sign-In was cancelled.';
  }
  if (lower.includes('inactive')) {
    return 'This account is inactive. Please contact support.';
  }
  if (lower.includes('admin')) {
    return 'Administrative accounts cannot sign in to the member portal.';
  }
  return 'Apple Sign-In could not be completed. Please try again.';
}

export function consumeAppleOAuthCallbackParams(): AppleOAuthCallbackResult | null {
  if (_cachedAppleCallbackResult !== undefined) {
    return _cachedAppleCallbackResult;
  }
  if (typeof window === 'undefined') {
    _cachedAppleCallbackResult = null;
    return null;
  }

  if (window.location.pathname !== APPLE_CALLBACK_PATH) {
    _cachedAppleCallbackResult = null;
    return null;
  }

  const searchParams = new URLSearchParams(window.location.search);
  const ticket = searchParams.get('ticket');
  const oauthError = searchParams.get('error');
  const rawReturnTab = searchParams.get('return_tab') || 'publicPage';
  const returnTab = ALLOWED_APPLE_RETURN_TABS.has(rawReturnTab) ? rawReturnTab : 'publicPage';
  const targetStoryMemberId = searchParams.get('target_story_member_id') || null;

  // Immediately clean sensitive query parameters from the address bar
  try {
    window.history.replaceState({}, document.title, '/');
  } catch {}

  if (oauthError) {
    _cachedAppleCallbackResult = {
      error: mapSafeAppleError(oauthError),
      returnTab,
      targetStoryMemberId,
    };
    return _cachedAppleCallbackResult;
  }

  if (!ticket) {
    _cachedAppleCallbackResult = {
      error: 'Apple Sign-In session could not be verified. Please try again.',
      returnTab,
      targetStoryMemberId,
    };
    return _cachedAppleCallbackResult;
  }

  _cachedAppleCallbackResult = {
    ticket,
    returnTab,
    targetStoryMemberId,
  };
  return _cachedAppleCallbackResult;
}
