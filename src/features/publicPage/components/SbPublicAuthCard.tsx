/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Mail, Loader2, AlertCircle, UserPlus, Sparkles } from 'lucide-react';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { sysConfigApi } from '@/src/services/api';
import {
  startGoogleRedirectSignIn,
  GOOGLE_OAUTH_ERROR_STORAGE_KEY
} from '@/src/services/googleAuth';
import {
  startAppleRedirectSignIn,
  APPLE_OAUTH_ERROR_STORAGE_KEY
} from '@/src/services/appleAuth';

interface SbPublicAuthCardProps {
  setActiveTab: (tab: any) => void;
  onSelectLogonType?: (type: 'Google' | 'Apple') => void;
}

const isConfigEnabled = (value: string | undefined | null, fallback = true): boolean => {
  if (value === undefined || value === null) return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'false' || normalized === 'off' || normalized === '0' || normalized === 'no') {
    return false;
  }
  if (normalized === 'true' || normalized === 'on' || normalized === '1' || normalized === 'yes') {
    return true;
  }
  return fallback;
};

export default function SbPublicAuthCard({ setActiveTab }: SbPublicAuthCardProps) {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signInWithGoogleEnabled, setSignInWithGoogleEnabled] = useState(true);
  const [signInWithAppleEnabled, setSignInWithAppleEnabled] = useState(true);
  const [signInWithEmailEnabled, setSignInWithEmailEnabled] = useState(true);

  useEffect(() => {
    try {
      const pendingGoogleErr = sessionStorage.getItem(GOOGLE_OAUTH_ERROR_STORAGE_KEY);
      if (pendingGoogleErr) {
        setAuthError(pendingGoogleErr);
        sessionStorage.removeItem(GOOGLE_OAUTH_ERROR_STORAGE_KEY);
        return;
      }
      const pendingAppleErr = sessionStorage.getItem(APPLE_OAUTH_ERROR_STORAGE_KEY);
      if (pendingAppleErr) {
        setAuthError(pendingAppleErr);
        sessionStorage.removeItem(APPLE_OAUTH_ERROR_STORAGE_KEY);
      }
    } catch {}
  }, []);

  useEffect(() => {
    let isMounted = true;
    sysConfigApi
      .getSysConfigs('SECURITY')
      .then((configs) => {
        if (!isMounted || !Array.isArray(configs)) return;
        const byTag = new Map(configs.map((c) => [c.configTag, c.configValue]));
        if (byTag.has('SIGN_IN_WITH_GOOGLE')) {
          setSignInWithGoogleEnabled(isConfigEnabled(byTag.get('SIGN_IN_WITH_GOOGLE'), true));
        }
        if (byTag.has('SIGN_IN_WITH_APPLE')) {
          setSignInWithAppleEnabled(isConfigEnabled(byTag.get('SIGN_IN_WITH_APPLE'), true));
        }
        if (byTag.has('SIGN_IN_WITH_EMAIL')) {
          setSignInWithEmailEnabled(isConfigEnabled(byTag.get('SIGN_IN_WITH_EMAIL'), true));
        }
      })
      .catch(() => {
        // Default all sign-in options to ON in Sandbox / offline mode
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleGoogleLogin = async () => {
    if (!signInWithGoogleEnabled) return;
    setAuthError(null);
    setGoogleLoading(true);
    try {
      await startGoogleRedirectSignIn({ returnTab: 'publicPage' });
    } catch (err: any) {
      setAuthError(err?.message || 'Unable to start Google Sign-In. Please try again.');
      setGoogleLoading(false);
    }
  };

  const handleAppleLogin = async () => {
    if (!signInWithAppleEnabled) return;
    setAuthError(null);
    setAppleLoading(true);
    try {
      await startAppleRedirectSignIn({ returnTab: 'publicPage' });
    } catch (err: any) {
      setAuthError(err?.message || 'Unable to start Sign in with Apple. Please try again.');
      setAppleLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm flex flex-col gap-5 relative">
      <div>
        <h3 className="font-serif text-lg font-bold text-slate-800">
          Welcome Back
        </h3>
        <p className="text-xs text-slate-400 mt-1 font-medium">
          Sign in to continue your story
        </p>
      </div>

      {authError && (
        <div className="flex items-start gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700 font-medium">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{authError}</span>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {/* Google Sign In */}
        <button
          type="button"
          disabled={googleLoading || appleLoading || !signInWithGoogleEnabled}
          onClick={handleGoogleLogin}
          title={!signInWithGoogleEnabled ? 'Sign in with Google is currently disabled' : 'Continue with Google'}
          className="w-full flex items-center justify-center gap-2.5 py-3 border border-slate-200 hover:bg-slate-50 text-slate-700 hover:text-slate-900 disabled:opacity-45 disabled:hover:bg-transparent disabled:cursor-not-allowed font-semibold text-xs rounded-2xl transition-all duration-150 cursor-pointer"
        >
          {googleLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
              <span>Connecting with Google...</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              <span>Continue with Google</span>
            </>
          )}
        </button>

        {/* Apple Sign In */}
        <button
          type="button"
          disabled={googleLoading || appleLoading || !signInWithAppleEnabled}
          onClick={handleAppleLogin}
          title={!signInWithAppleEnabled ? 'Sign in with Apple is currently disabled' : 'Continue with Apple'}
          className="w-full flex items-center justify-center gap-2.5 py-3 bg-slate-900 hover:bg-slate-800 disabled:opacity-45 disabled:hover:bg-slate-900 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-2xl transition-all duration-150 shadow-sm cursor-pointer"
        >
          {appleLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
              <span>Connecting with Apple...</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.69-1.12 1.84-.98 2.94.12 0 2.15-.52 2.81-1.33z" />
              </svg>
              <span>Continue with Apple</span>
            </>
          )}
        </button>

        {/* Email & Password Sign In Option */}
        <button
          type="button"
          disabled={!signInWithEmailEnabled}
          onClick={() => {
            if (!signInWithEmailEnabled) return;
            setActiveTab('mbrLogonPage');
          }}
          title={!signInWithEmailEnabled ? 'Sign in with Email is currently disabled' : 'Sign In with Email'}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 disabled:opacity-45 disabled:hover:bg-slate-50 disabled:cursor-not-allowed font-semibold text-xs rounded-2xl transition-all duration-150 cursor-pointer mt-0.5"
        >
          <Mail className="w-3.5 h-3.5 text-slate-500" />
          <span>Sign In with Email</span>
        </button>
      </div>

      <div className="pt-3 border-t border-slate-100">
        <div className="rounded-2xl bg-gradient-to-br from-emerald-50/90 via-sky-50/70 to-blue-50/80 border border-emerald-200/80 px-4 py-3.5 text-center space-y-2 shadow-xs">
          <div className="flex items-center justify-center gap-1.5 flex-wrap">
            <span className="text-xs font-bold text-slate-700">
              Don&rsquo;t have an account?
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
              <Sparkles className="w-2.5 h-2.5" />
              Free
            </span>
          </div>
          <p className="text-[11px] text-slate-600 leading-snug">
            It&rsquo;s <span className="font-bold text-emerald-700">FREE</span> to sign up and start capturing your life stories.
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('mbrRegistrationPage')}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all duration-150 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Sign Up Free</span>
          </button>
        </div>
      </div>

      <AdminComponentTag name="SbPublicAuthCard" />
    </div>
  );
}
