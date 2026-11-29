/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { API_BASE_URL } from './api';

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            prompt?: string;
            callback: (response: {
              access_token?: string;
              error?: string;
              error_description?: string;
            }) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
        };
      };
    };
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

let gsiLoadPromise: Promise<void> | null = null;
let cachedClientId: string | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In is only available in a browser.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => {
        gsiLoadPromise = null;
        reject(new Error('Failed to load Google Identity Services script.'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Failed to load Google Identity Services script.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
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
 * Opens Google's OAuth 2.0 account-selection popup via Google Identity Services
 * and resolves with a short-lived Google OAuth access token for backend verification.
 */
export async function requestGoogleAccessToken(): Promise<string> {
  const [clientId] = await Promise.all([
    resolveGoogleClientId(),
    loadGoogleIdentityScript(),
  ]);

  if (!window.google?.accounts?.oauth2) {
    throw new Error('Google Sign-In library failed to initialize.');
  }

  return new Promise<string>((resolve, reject) => {
    const tokenClient = window.google!.accounts!.oauth2!.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      prompt: 'select_account',
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error_description || `Google Sign-In error: ${response.error}`));
          return;
        }
        if (!response.access_token) {
          reject(new Error('Google Sign-In did not return an access token.'));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (err) => {
        if (err?.type === 'popup_closed') {
          reject(new Error('Google Sign-In popup was closed before completing.'));
        } else if (err?.type === 'popup_failed_to_open') {
          reject(new Error('Google Sign-In popup was blocked by your browser. Please allow popups and try again.'));
        } else {
          reject(new Error(err?.message || 'Google Sign-In was cancelled.'));
        }
      },
    });

    tokenClient.requestAccessToken({ prompt: 'select_account' });
  });
}
