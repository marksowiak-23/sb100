import { User, API_BASE_URL, taskApi } from './api';
import { setAdminImpersonationInfo, getAdminImpersonationInfo } from './adminSsoAuth';

export interface LogonResult {
  success: boolean;
  message?: string;
  user?: User;
  member?: any;
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  requires_email_verification?: boolean;
  requires_mfa?: boolean;
  challenge_token?: string;
  masked_email?: string;
  error?: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  mbrFirstName: string;
  mbrLastName: string;
  mbrBirthDate?: string;
  mbrGenderCd?: string;
  captcha_token?: string | null;
}

export function getClientBrowserMetadata(): Record<string, any> {
  if (typeof window === 'undefined') return {};
  try {
    return {
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      screenResolution: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
      windowSize: `${window.innerWidth || 0}x${window.innerHeight || 0}`,
      language: navigator.language,
      platform: (navigator as any).userAgentData?.platform || navigator.platform || '',
      colorDepth: window.screen?.colorDepth ? `${window.screen.colorDepth}-bit` : undefined,
    };
  } catch {
    return {};
  }
}

export const userManager = {
  /**
   * Retrieves the current stored JWT access token.
   */
  getToken(): string | null {
    try {
      return sessionStorage.getItem('sb_token');
    } catch {
      return null;
    }
  },

  /**
   * Retrieves the current stored member profile from session storage.
   */
  getStoredMember(): any | null {
    try {
      const stored = sessionStorage.getItem('sb_current_mbr');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  /**
   * Reads the user's workspace theme preference from backend or session and applies it to the DOM.
   */
  async applyUserThemePreference(mbrId?: string): Promise<string> {
    try {
      let resolvedMbrId = mbrId;
      if (!resolvedMbrId) {
        const storedMbr = this.getStoredMember();
        if (storedMbr?.mbrId) {
          resolvedMbrId = storedMbr.mbrId;
        }
      }
      if (!resolvedMbrId) {
        try {
          const userStr = sessionStorage.getItem('user');
          if (userStr) {
            const u = JSON.parse(userStr);
            if (u.mbr_id || u.mbrId) {
              resolvedMbrId = u.mbr_id || u.mbrId;
            } else if (u.user_id || u.id) {
              const profile = await taskApi.getMemberByUserId(u.user_id || u.id).catch(() => null);
              if (profile?.mbrId) resolvedMbrId = profile.mbrId;
            }
          }
        } catch {}
      }

      let theme = 'Default';
      if (resolvedMbrId) {
        try {
          const pref = await taskApi.getMemberPreferences(resolvedMbrId).catch(() => null);
          if (pref?.mbrPrefTheme) {
            theme = pref.mbrPrefTheme;
          } else {
            const sandboxPref = sessionStorage.getItem('sandbox_mbr_preferences');
            if (sandboxPref) {
              const parsed = JSON.parse(sandboxPref);
              if (parsed?.mbrPrefTheme) theme = parsed.mbrPrefTheme;
            }
          }
        } catch (e) {
          console.warn('Could not load member preferences for theme:', e);
        }
      }

      const activeTheme = (theme === 'System' || theme === 'Light' || !theme) ? 'Default' : theme;
      sessionStorage.setItem('mbrPrefTheme', activeTheme);
      sessionStorage.setItem('theme', activeTheme);
      document.documentElement.setAttribute('data-theme', activeTheme);
      document.documentElement.classList.toggle('dark', ['Dark', 'Rustic', 'Luxury', 'Tech'].includes(activeTheme));
      window.dispatchEvent(new Event('theme-changed'));
      return activeTheme;
    } catch (err) {
      console.warn('Error applying user theme preference:', err);
      return 'Default';
    }
  },

  /**
   * Generates authorization headers with Bearer token if present.
   */
  getAuthHeaders(existingHeaders: Record<string, string> = {}): Record<string, string> {
    const token = this.getToken();
    const headers: Record<string, string> = { ...existingHeaders };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  /**
   * Persists a completed authentication payload (after direct login, email verification, or MFA).
   */
  async completeAuthResponse(data: any): Promise<LogonResult> {
    if (data.access_token) {
      sessionStorage.setItem('sb_token', data.access_token);
    }
    if (data.member) {
      sessionStorage.setItem('sb_current_mbr', JSON.stringify(data.member));
    }
    if (data.user) {
      sessionStorage.setItem('user', JSON.stringify(data.user));
    }
    try {
      window.dispatchEvent(new CustomEvent('sb-auth-changed'));
    } catch {}
    const targetMbrId = data.member?.mbrId || data.member?.id;
    if (targetMbrId) {
      // Apply saved workspace theme in the background so login navigation is never blocked
      void this.applyUserThemePreference(targetMbrId);
    }
    return {
      success: true,
      message: data.message,
      user: data.user,
      member: data.member,
      access_token: data.access_token,
      token_type: data.token_type,
      expires_in: data.expires_in,
    };
  },

  /**
   * Authenticates user via email and password against the POST /users/login endpoint.
   */
  async userLogin(email: string, password: string): Promise<LogonResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/users/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          client_metadata: getClientBrowserMetadata(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.requires_email_verification || data.requires_mfa) {
          return {
            success: true,
            message: data.message,
            requires_email_verification: Boolean(data.requires_email_verification),
            requires_mfa: Boolean(data.requires_mfa),
            challenge_token: data.challenge_token,
            masked_email: data.masked_email,
          };
        }
        return this.completeAuthResponse(data);
      } else {
        let errorMsg = 'Invalid email or password';
        try {
          const errData = await response.json();
          if (errData?.detail) {
            errorMsg = Array.isArray(errData.detail)
              ? errData.detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ')
              : errData.detail;
          }
        } catch {
          // fallback
        }
        return { success: false, error: errorMsg };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Logon failed. Please try again.' };
    }
  },

  /**
   * Authenticates (or auto-provisions) a member via verified Google OAuth token.
   */
  async loginWithGoogle(params: {
    code?: string;
    code_verifier?: string;
    redirect_uri?: string;
    access_token?: string;
    id_token?: string;
  }): Promise<LogonResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/users/google-auth`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          code: params.code,
          code_verifier: params.code_verifier,
          redirect_uri: params.redirect_uri,
          access_token: params.access_token,
          id_token: params.id_token,
          client_metadata: getClientBrowserMetadata(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return this.completeAuthResponse(data);
      }

      let errorMsg = 'Google Sign-In failed. Please try again.';
      try {
        const errData = await response.json();
        if (errData?.detail) {
          errorMsg = Array.isArray(errData.detail)
            ? errData.detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ')
            : errData.detail;
        }
      } catch {}
      return { success: false, error: errorMsg };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Unable to reach BackStory authentication service.' };
    }
  },

  /**
   * Redeems a single-use Apple OAuth exchange ticket returned after Apple's form_post callback.
   */
  async loginWithApple(ticket: string): Promise<LogonResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/users/apple-auth/exchange`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          ticket,
          client_metadata: getClientBrowserMetadata(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return this.completeAuthResponse(data);
      }

      let errorMsg = 'Apple Sign-In failed. Please try again.';
      try {
        const errData = await response.json();
        if (errData?.detail) {
          errorMsg = Array.isArray(errData.detail)
            ? errData.detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ')
            : errData.detail;
        }
      } catch {}
      return { success: false, error: errorMsg };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Unable to reach BackStory authentication service.' };
    }
  },

  /**
   * Redeems a single-use Operations Admin SSO simulation ticket for a short-lived member session.
   */
  async loginWithAdminSso(ticket: string): Promise<LogonResult> {
    try {
      sessionStorage.clear();
      const response = await fetch(`${API_BASE_URL}/users/admin-sso/exchange`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({ ticket }),
      });

      if (response.ok) {
        const data = await response.json();
        const result = await this.completeAuthResponse(data);
        if (result.success && data?.impersonation) {
          const targetName = data.member
            ? `${data.member.mbrFirstName || ''} ${data.member.mbrLastName || ''}`.trim()
            : data.user?.email || 'Member';
          setAdminImpersonationInfo({
            ...data.impersonation,
            targetName,
            targetEmail: data.user?.email || data.member?.mbrEmailAddress || '',
          });
        }
        return result;
      }

      let errorMsg = 'Admin simulation ticket expired or invalid.';
      try {
        const errData = await response.json();
        if (errData?.detail) errorMsg = errData.detail;
      } catch {}
      return { success: false, error: errorMsg };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Unable to reach BackStory authentication service.' };
    }
  },

  /**
   * Ends an active Operations Admin simulation session, revoking the JWT and logging ADMIN_IMPERSONATE_END.
   */
  exitAdminSimulation(): void {
    try {
      const token = this.getToken();
      if (token) {
        fetch(`${API_BASE_URL}/users/admin-sso/end`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
          keepalive: true,
        }).catch(() => {});
      }
      sessionStorage.clear();
      setAdminImpersonationInfo(null);
    } catch (e) {
      console.warn('Error ending admin simulation session:', e);
    }
  },

  /**
   * Registers a new user and linked member profile via POST /users/register endpoint.
   */
  async registerMember(payload: RegisterPayload): Promise<LogonResult> {
    try {
      const bodyPayload = {
        email: payload.email.trim(),
        password: payload.password,
        mbrFirstName: payload.mbrFirstName.trim(),
        mbrLastName: payload.mbrLastName.trim(),
        mbrBirthDate: payload.mbrBirthDate || null,
        mbrGenderCd: payload.mbrGenderCd || null,
        captcha_token: payload.captcha_token || undefined,
      };

      const response = await fetch(`${API_BASE_URL}/users/register`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(bodyPayload),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.requires_email_verification) {
          return {
            success: true,
            message: data.message,
            requires_email_verification: true,
            challenge_token: data.challenge_token,
            masked_email: data.masked_email,
            user: data.user,
            member: data.member,
          };
        }
        if (data.access_token) {
          sessionStorage.setItem('sb_token', data.access_token);
        }
        if (data.member) {
          sessionStorage.setItem('sb_current_mbr', JSON.stringify(data.member));
        }
        if (data.user) {
          sessionStorage.setItem('user', JSON.stringify(data.user));
        }

        // Apply user's workspace theme preference immediately upon registering/logging in
        const targetMbrId = data.member?.mbrId || data.member?.id;
        if (targetMbrId) {
          try {
            // New registered members default to having the Getting Started card expanded
            localStorage.setItem(`sb_getting_started_collapsed_${targetMbrId}`, JSON.stringify(false));
            localStorage.setItem(`sb_getting_started_steps_collapsed_${targetMbrId}`, JSON.stringify([]));
          } catch {}
          await this.applyUserThemePreference(targetMbrId);
        }

        return {
          success: true,
          user: data.user,
          member: data.member,
          access_token: data.access_token,
          token_type: data.token_type,
          expires_in: data.expires_in
        };
      } else {
        let errorMsg = 'Registration failed. Please check your information.';
        try {
          const errData = await response.json();
          if (errData?.detail) {
            errorMsg = Array.isArray(errData.detail)
              ? errData.detail.map((d: any) => d.msg || JSON.stringify(d)).join(', ')
              : errData.detail;
          }
        } catch {
          // fallback
        }
        return { success: false, error: errorMsg };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Registration failed. Please check your network connection.' };
    }
  },

  /**
   * Validates the active JWT session and retrieves the current authenticated user profile.
   */
  async getCurrentUser(): Promise<LogonResult> {
    const token = this.getToken();
    if (!token) {
      return { success: false, error: 'No active session token' };
    }
    try {
      const response = await fetch(`${API_BASE_URL}/users/me`, {
        method: 'GET',
        headers: this.getAuthHeaders({ 'Accept': 'application/json' }),
      });
      if (response.ok) {
        const data = await response.json();
        if (data.member) {
          sessionStorage.setItem('sb_current_mbr', JSON.stringify(data.member));
        }
        if (data.user) {
          sessionStorage.setItem('user', JSON.stringify(data.user));
        }
        return { success: true, user: data.user, member: data.member };
      } else {
        return { success: false, error: 'Invalid or expired session token' };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Could not validate session' };
    }
  },

  /**
   * Performs social/session user logon via POST /users/social-login and stores JWT access token.
   */
  async userLogon(email: string): Promise<LogonResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/users/social-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify({
          email: email.trim(),
          client_metadata: getClientBrowserMetadata(),
        }),
      });
      
      if (response.ok) {
        const data = await response.json();
        const user = data.user || data;
        if (data.access_token) {
          sessionStorage.setItem('sb_token', data.access_token);
        }
        sessionStorage.setItem('user', JSON.stringify(user));

        let member: any = data.member || null;
        try {
          if (!member && user?.user_id) {
            member = await taskApi.getMemberByUserId(user.user_id);
          }
          if (member) {
            sessionStorage.setItem('sb_current_mbr', JSON.stringify(member));
            await this.applyUserThemePreference(member.mbrId);
          }
        } catch (e) {
          console.warn('Could not load member record during userLogon:', e);
        }

        return {
          success: true,
          user,
          member,
          access_token: data.access_token,
          token_type: data.token_type,
          expires_in: data.expires_in
        };
      } else {
        return { success: false, error: 'User record not found' };
      }
    } catch (err: any) {
      return { success: false, error: err.message || 'Logon Failed' };
    }
  },

  /**
   * Logs out the current user by revoking the server-side JWT token and clearing all local session data.
   */
  userLogout(): void {
    try {
      const token = this.getToken();
      const isSim = Boolean(getAdminImpersonationInfo());
      if (token) {
        fetch(`${API_BASE_URL}${isSim ? '/users/admin-sso/end' : '/users/logout'}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
          keepalive: true,
        }).catch(() => {});
      }
      // Signal active session replay recorder to stop immediately on logout
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sb-user-logout'));
      }
      sessionStorage.clear();
      // Clear user-specific cached PII / history from localStorage on shared devices
      try {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith('sb_remember_when_') || k.startsWith('sb_user_location') || k.startsWith('sb_member_'))) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
      } catch {}
      if (isSim) {
        setAdminImpersonationInfo(null);
      }
    } catch (e) {
      console.warn('Error clearing session data on logout:', e);
    }
  }
};

