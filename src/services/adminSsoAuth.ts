/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const ADMIN_SSO_CALLBACK_PATH = '/auth/admin-sso';
export const ADMIN_IMPERSONATION_STORAGE_KEY = 'sb_admin_impersonation';

export interface AdminImpersonationInfo {
  admId?: string;
  admEmail?: string;
  admName?: string;
  reason?: string | null;
  expiresAt?: string;
  targetName?: string;
  targetEmail?: string;
}

let _cachedAdminSsoTicket: string | null | undefined = undefined;

export function isAdminSsoCallbackUrl(): boolean {
  if (_cachedAdminSsoTicket !== undefined) {
    return Boolean(_cachedAdminSsoTicket);
  }
  if (typeof window === 'undefined') return false;
  return window.location.pathname === ADMIN_SSO_CALLBACK_PATH;
}

export function consumeAdminSsoTicket(): string | null {
  if (_cachedAdminSsoTicket !== undefined) {
    return _cachedAdminSsoTicket;
  }
  if (typeof window === 'undefined' || window.location.pathname !== ADMIN_SSO_CALLBACK_PATH) {
    _cachedAdminSsoTicket = null;
    return null;
  }
  const hashStr = (window.location.hash || '').replace(/^#/, '');
  const hashParams = new URLSearchParams(hashStr);
  const queryParams = new URLSearchParams(window.location.search);
  const ticket = (hashParams.get('ticket') || queryParams.get('ticket') || '').trim() || null;
  // Immediately scrub ticket from browser URL & history
  try {
    window.history.replaceState(null, '', '/');
  } catch {}
  _cachedAdminSsoTicket = ticket;
  return ticket;
}

export function getAdminImpersonationInfo(): AdminImpersonationInfo | null {
  try {
    const raw = sessionStorage.getItem(ADMIN_IMPERSONATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function setAdminImpersonationInfo(info: AdminImpersonationInfo | null): void {
  try {
    if (!info) {
      sessionStorage.removeItem(ADMIN_IMPERSONATION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(ADMIN_IMPERSONATION_STORAGE_KEY, JSON.stringify(info));
    }
    window.dispatchEvent(new CustomEvent('admin-impersonation-changed', { detail: info }));
  } catch {}
}

export function clearAdminImpersonationInfo(): void {
  setAdminImpersonationInfo(null);
}
