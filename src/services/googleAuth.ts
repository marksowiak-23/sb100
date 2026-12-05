/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Same-window OAuth 2.0 Authorization Code + PKCE (S256) flow for Google Sign-In.
 * Redirects the active browser window to Google and returns to /auth/google/callback.
 */

import { API_BASE_URL } from './api';

const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_CALLBACK_PATH = '/auth/google/callback';
const PENDING_OAUTH_STORAGE_KEY = 'sb_google_oauth_pending';
export const GOOGLE_OAUTH_ERROR_STORAGE_KEY = 'sb_google_oauth_error';

let cachedClientId: string | null = null;

interface PendingGoogleOAuthState {
  state: string;
  codeVerifier: string;
  redirectUri: string;
  returnTab?: string;
  targetStoryMemberId?: string | null;
  createdAt: number;
}

export interface GoogleOAuthCallbackResult {
  code?: string;
  codeVerifier?: string;
  redirectUri?: string;
  returnTab?: string;
  targetStoryMemberId?: string | null;
  error?: string;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function generateRandomUrlSafeString(byteLength = 32): string {
  const arr = new Uint8Array(byteLength);
  window.crypto.getRandomValues(arr);
  return base64UrlEncode(arr);
}

async function generatePkceChallenge(codeVerifier: string): Promise<string> {
  const data = new TextEncoder().encode(codeVerifier);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(new Uint8Array(digest));
}

export function getGoogleRedirectUri(): string {
  return `${window.location.origin}${GOOGLE_CALLBACK_PATH}`;
}

export async function resolveGoogleClientId(): Promise<string> {
  if (cachedClientId) return cachedClientId;

  const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
  if (envClientId) {
    cachedClientId = envClientId;
    return envClientId;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/users/google-auth/config`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.client_id) {
        cachedClientId = String(data.client_id).trim();
        return cachedClientId;
      }
    }
  } catch {
    // Ignore and surface clear configuration error below
  }

  throw new Error(
    'Google Sign-In is not configured yet. Add VITE_GOOGLE_CLIENT_ID in sb100 and GOOGLE_CLIENT_ID in sb-api.'
  );
}

/**
 * Initiates Google OAuth 2.0 Authorization Code + PKCE sign-in in the SAME browser window.
 */
export async function startGoogleRedirectSignIn(options?: {
  returnTab?: string;
  targetStoryMemberId?: string | null;
}): Promise<void> {
  const clientId = await resolveGoogleClientId();
  const redirectUri = getGoogleRedirectUri();
  const state = generateRandomUrlSafeString(24);
  const codeVerifier = generateRandomUrlSafeString(48);
  const codeChallenge = await generatePkceChallenge(codeVerifier);

  const pending: PendingGoogleOAuthState = {
    state,
    codeVerifier,
    redirectUri,
    returnTab: options?.returnTab || 'publicPage',
    targetStoryMemberId: options?.targetStoryMemberId || null,
    createdAt: Date.now(),
  };

  sessionStorage.setItem(PENDING_OAUTH_STORAGE_KEY, JSON.stringify(pending));
  sessionStorage.removeItem(GOOGLE_OAUTH_ERROR_STORAGE_KEY);

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  window.location.assign(`${GOOGLE_AUTH_ENDPOINT}?${params.toString()}`);
}

let _cachedCallbackResult: GoogleOAuthCallbackResult | null | undefined = undefined;

/**
 * Synchronously checks whether the current browser URL is a Google OAuth callback
 * (/auth/google/callback) so App.tsx can render the sign-in screen on frame 0
 * without flashing the public page.
 */
export function isGoogleOAuthCallbackUrl(): boolean {
  if (_cachedCallbackResult !== undefined) {
    return Boolean(_cachedCallbackResult?.code);
  }
  if (typeof window === 'undefined') return false;
  if (window.location.pathname === GOOGLE_CALLBACK_PATH) return true;
  const searchParams = new URLSearchParams(window.location.search);
  return Boolean(
    searchParams.get('code') &&
    searchParams.get('state') &&
    sessionStorage.getItem(PENDING_OAUTH_STORAGE_KEY)
  );
}

/**
 * Checks whether the current browser URL is returning from Google OAuth (/auth/google/callback),
 * validates CSRF state, cleans the URL back to '/', and returns the code + PKCE verifier.
 * Memoized at module scope so React StrictMode double-invoked effects receive the same result.
 */
export function consumeGoogleOAuthCallbackParams(): GoogleOAuthCallbackResult | null {
  if (_cachedCallbackResult !== undefined) {
    return _cachedCallbackResult;
  }
  if (typeof window === 'undefined') {
    _cachedCallbackResult = null;
    return null;
  }

  const isCallbackPath = window.location.pathname === GOOGLE_CALLBACK_PATH;
  const searchParams = new URLSearchParams(window.location.search);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const oauthError = searchParams.get('error');
  const oauthErrorDesc = searchParams.get('error_description');

  if (!isCallbackPath && !(code && state && sessionStorage.getItem(PENDING_OAUTH_STORAGE_KEY))) {
    _cachedCallbackResult = null;
    return null;
  }

  let pending: PendingGoogleOAuthState | null = null;
  try {
    const raw = sessionStorage.getItem(PENDING_OAUTH_STORAGE_KEY);
    if (raw) pending = JSON.parse(raw);
  } catch {}
  sessionStorage.removeItem(PENDING_OAUTH_STORAGE_KEY);

  // Immediately clean sensitive query parameters from the address bar
  try {
    window.history.replaceState({}, document.title, '/');
  } catch {}

  if (oauthError) {
    const friendly =
      oauthError === 'access_denied'
        ? 'Google Sign-In was cancelled.'
        : oauthErrorDesc || `Google Sign-In failed (${oauthError}).`;
    _cachedCallbackResult = {
      error: friendly,
      returnTab: pending?.returnTab || 'publicPage',
    };
    return _cachedCallbackResult;
  }

  if (!code || !state || !pending || pending.state !== state) {
    _cachedCallbackResult = {
      error: 'Google Sign-In session expired or could not be verified. Please try again.',
      returnTab: pending?.returnTab || 'publicPage',
    };
    return _cachedCallbackResult;
  }

  // Reject stale callbacks older than 15 minutes
  if (Date.now() - pending.createdAt > 15 * 60 * 1000) {
    _cachedCallbackResult = {
      error: 'Google Sign-In timed out. Please try signing in again.',
      returnTab: pending.returnTab || 'publicPage',
    };
    return _cachedCallbackResult;
  }

  _cachedCallbackResult = {
    code,
    codeVerifier: pending.codeVerifier,
    redirectUri: pending.redirectUri,
    returnTab: pending.returnTab || 'publicPage',
    targetStoryMemberId: pending.targetStoryMemberId || null,
  };
  return _cachedCallbackResult;
}
