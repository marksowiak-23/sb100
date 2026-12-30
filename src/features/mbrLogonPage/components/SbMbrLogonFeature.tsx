/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Loader2, AlertCircle, ArrowLeft, ShieldCheck, LogIn, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { userManager } from '@/src/services/userManager';
import {
  startGoogleRedirectSignIn,
  GOOGLE_OAUTH_ERROR_STORAGE_KEY
} from '@/src/services/googleAuth';
import {
  startAppleRedirectSignIn,
  APPLE_OAUTH_ERROR_STORAGE_KEY
} from '@/src/services/appleAuth';
import { sessionReplayService } from '@/src/services/sessionReplayService';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import EmailVerificationStep from '@/src/components/EmailVerificationStep';
import MfaVerificationStep from '@/src/components/MfaVerificationStep';
import ForgotPasswordStep from '@/src/components/ForgotPasswordStep';
import ForgotUsernameStep from '@/src/components/ForgotUsernameStep';
import PageSeo from '@/src/components/PageSeo';
import PrivacyModelPanel from '@/src/components/privacyModelPanel';
import TermsModelPanel from '@/src/components/termsModelPanel';

interface SbMbrLogonProps {
  logonType?: 'Google' | 'Apple';
  setActiveTab: (tab: any) => void;
  targetStoryMemberId?: string | null;
}

const FIELD_MAX_LENGTHS = {
  email: 100,
  password: 128,
} as const;

/**
 * SbMbrLogon Feature Component
 * Authenticates user via email/password or social OAuth provider,
 * validates against backend, persists user record in session storage,
 * and navigates to the home page.
 */
export default function SbMbrLogonFeature({ logonType, setActiveTab, targetStoryMemberId }: SbMbrLogonProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusState, setStatusState] = useState<'idle' | 'authenticating' | 'verify-email' | 'verify-mfa' | 'forgot-password' | 'forgot-username' | 'success' | 'failed'>('idle');
  const [challengeToken, setChallengeToken] = useState<string>('');
  const [maskedEmail, setMaskedEmail] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [appleSubmitting, setAppleSubmitting] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);

  useEffect(() => {
    try {
      const pendingGoogleErr = sessionStorage.getItem(GOOGLE_OAUTH_ERROR_STORAGE_KEY);
      if (pendingGoogleErr) {
        setErrorMessage(pendingGoogleErr);
        sessionStorage.removeItem(GOOGLE_OAUTH_ERROR_STORAGE_KEY);
        return;
      }
      const pendingAppleErr = sessionStorage.getItem(APPLE_OAUTH_ERROR_STORAGE_KEY);
      if (pendingAppleErr) {
        setErrorMessage(pendingAppleErr);
        sessionStorage.removeItem(APPLE_OAUTH_ERROR_STORAGE_KEY);
      }
    } catch {}
  }, []);

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setGoogleSubmitting(true);
    try {
      await startGoogleRedirectSignIn({
        returnTab: 'mbrLogonPage',
        targetStoryMemberId: targetStoryMemberId || null
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to start Google Sign-In. Please try again.');
      setGoogleSubmitting(false);
    }
  };

  const handleAppleSignIn = async () => {
    setErrorMessage(null);
    setAppleSubmitting(true);
    try {
      await startAppleRedirectSignIn({
        returnTab: 'mbrLogonPage',
        targetStoryMemberId: targetStoryMemberId || null
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to start Sign in with Apple. Please try again.');
      setAppleSubmitting(false);
    }
  };

  const finalizeSignedInSession = async (authPayload: any) => {
    const completed = await userManager.completeAuthResponse(authPayload);
    if (completed.user) {
      sessionStorage.setItem('user', JSON.stringify(completed.user));
    }
    const mbrId = completed.member?.mbrId;
    sessionReplayService.init(mbrId).catch(() => {});
    setStatusState('success');
    setTimeout(() => {
      if (targetStoryMemberId) {
        setActiveTab('mbrStoryPage');
      } else {
        setActiveTab('mbrHomePage');
      }
    }, 1500);
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (email.trim().length > FIELD_MAX_LENGTHS.email) {
      setErrorMessage(`Email address cannot exceed ${FIELD_MAX_LENGTHS.email} characters.`);
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }
    if (password.length > FIELD_MAX_LENGTHS.password) {
      setErrorMessage(`Password cannot exceed ${FIELD_MAX_LENGTHS.password} characters.`);
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await userManager.userLogin(email, password);

      if (result.success && result.requires_email_verification && result.challenge_token) {
        setChallengeToken(result.challenge_token);
        setMaskedEmail(result.masked_email || email);
        setStatusState('verify-email');
        return;
      }

      if (result.success && result.requires_mfa && result.challenge_token) {
        setChallengeToken(result.challenge_token);
        setMaskedEmail(result.masked_email || email);
        setStatusState('verify-mfa');
        return;
      }

      if (result.success && result.user) {
        sessionStorage.setItem('user', JSON.stringify(result.user));
        const mbrId = result.member?.mbrId;
        sessionReplayService.init(mbrId).catch(() => {});
        setStatusState('success');

        setTimeout(() => {
          if (targetStoryMemberId) {
            setActiveTab('mbrStoryPage');
          } else {
            setActiveTab('mbrHomePage');
          }
        }, 1500);
      } else {
        setErrorMessage(result.error || 'Invalid email or password.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Logon failed. Please verify your connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto py-12 px-1 sm:px-4">
      <PageSeo
        title="Sign In | BackStory Storytelling Community"
        description="Sign in to your BackStory account to write, share real life stories, connect with friends, and inspire others."
        keywords="backstory login, storyteller sign in, creative community login, share your story, connect with friends"
        robots="index, follow"
      />
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-6 md:p-8 shadow-sm relative overflow-hidden"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('publicPage')}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-100 rounded-full text-blue-700 text-xs font-semibold">
            <LogIn className="w-3.5 h-3.5" />
            <span>Member Logon</span>
          </div>
        </div>

        {/* --- SOCIAL AUTHENTICATING STATE --- */}
        {statusState === 'authenticating' && logonType && (
          <div className="flex flex-col items-center gap-4 my-6 text-center">
            <div className="relative flex items-center justify-center">
              <Loader2 className="w-14 h-14 text-blue-600 animate-spin" />
              <div className="absolute font-mono text-[10px] font-bold text-blue-600 uppercase tracking-widest animate-pulse">
                {logonType[0]}
              </div>
            </div>
            <div>
              <h3 className="font-serif text-lg font-bold text-slate-800">
                Connecting with {logonType}
              </h3>
              <p className="text-xs text-slate-450 mt-1 leading-relaxed font-serif">
                Verifying your credentials and establishing your author session...
              </p>
            </div>
          </div>
        )}

        {/* --- SUCCESS STATE --- */}
        {statusState === 'success' && (
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 15 }}
            className="flex flex-col items-center gap-4 my-6 text-center"
          >
            <div className="w-16 h-16 bg-emerald-50 border border-emerald-150 rounded-full flex items-center justify-center text-emerald-600">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-slate-800">
                Logon Successful
              </h3>
              <p className="text-xs text-emerald-600 mt-1 font-semibold">
                Welcome back to BackStory!
              </p>
              <p className="text-xs text-slate-400 mt-1 font-serif">
                Loading your BackStory dashboard...
              </p>
            </div>
            <Loader2 className="w-5 h-5 text-emerald-600 animate-spin mt-2" />
          </motion.div>
        )}

        {/* --- EMAIL VERIFICATION STEP --- */}
        {statusState === 'verify-email' && (
          <EmailVerificationStep
            challengeToken={challengeToken}
            maskedEmail={maskedEmail}
            onVerified={(res) => {
              if (res?.requires_mfa && res?.challenge_token) {
                setChallengeToken(res.challenge_token);
                setMaskedEmail(res.masked_email || maskedEmail);
                setStatusState('verify-mfa');
              } else {
                void finalizeSignedInSession(res);
              }
            }}
            onCancel={() => {
              setStatusState('idle');
              setChallengeToken('');
            }}
          />
        )}

        {/* --- MFA VERIFICATION STEP --- */}
        {statusState === 'verify-mfa' && (
          <MfaVerificationStep
            challengeToken={challengeToken}
            maskedEmail={maskedEmail}
            onVerified={(res) => {
              void finalizeSignedInSession(res);
            }}
            onCancel={() => {
              setStatusState('idle');
              setChallengeToken('');
            }}
          />
        )}

        {/* --- FORGOT PASSWORD STEP --- */}
        {statusState === 'forgot-password' && (
          <ForgotPasswordStep
            initialEmail={email}
            onComplete={(emailUsed) => {
              if (emailUsed) setEmail(emailUsed);
              setPassword('');
              setErrorMessage(null);
              setStatusState('idle');
            }}
            onCancel={() => {
              setErrorMessage(null);
              setStatusState('idle');
            }}
          />
        )}

        {/* --- FORGOT USERNAME STEP --- */}
        {statusState === 'forgot-username' && (
          <ForgotUsernameStep
            onBackToLogin={() => {
              setErrorMessage(null);
              setStatusState('idle');
            }}
            onGoToForgotPassword={() => {
              setErrorMessage(null);
              setStatusState('forgot-password');
            }}
          />
        )}

        {/* --- STANDARD IDLE / FORM STATE --- */}
        {statusState !== 'authenticating' &&
          statusState !== 'success' &&
          statusState !== 'verify-email' &&
          statusState !== 'verify-mfa' &&
          statusState !== 'forgot-password' &&
          statusState !== 'forgot-username' && (
          <>
            <div className="text-center space-y-1 mb-6">
              <h2 className="font-serif text-2xl font-black text-slate-800 tracking-tight">
                Welcome Back
              </h2>
              <p className="text-xs text-slate-450 font-serif">
                Enter your email and password to access your stories
              </p>
            </div>

            {/* Error Notification */}
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-3.5 bg-rose-50 border border-rose-150 rounded-2xl flex items-start gap-2.5 text-rose-700 text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{errorMessage}</span>
              </motion.div>
            )}

            {/* Social Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isSubmitting || googleSubmitting}
                onClick={handleGoogleSignIn}
                title="Continue with Google"
                className="flex items-center justify-center gap-2 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 disabled:opacity-60 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                {googleSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                ) : (
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                )}
                <span>{googleSubmitting ? 'Signing in...' : 'Google'}</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting || googleSubmitting || appleSubmitting}
                onClick={handleAppleSignIn}
                title="Continue with Apple"
                className="flex items-center justify-center gap-2 py-2.5 bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-60 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                {appleSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                ) : (
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" xmlns="http://www.w3.org/2000/svg">
                    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.69-1.12 1.84-.98 2.94.12 0 2.15-.52 2.81-1.33z" />
                  </svg>
                )}
                <span>{appleSubmitting ? 'Signing in...' : 'Apple'}</span>
              </button>
            </div>

            {/* Social Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-150"></div>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-mono tracking-wider">
                <span className="bg-white px-2 text-slate-400">or sign in with email</span>
              </div>
            </div>

            <form onSubmit={handleEmailLogin} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono">
                    Email Address
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setStatusState('forgot-username');
                    }}
                    className="text-[11px] text-blue-600 hover:text-blue-700 hover:underline font-semibold transition-colors cursor-pointer"
                  >
                    Forgot username?
                  </button>
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value.slice(0, FIELD_MAX_LENGTHS.email));
                      if (errorMessage) setErrorMessage(null);
                    }}
                    maxLength={FIELD_MAX_LENGTHS.email}
                    autoComplete="email"
                    placeholder="you@example.com"
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
                {email.length >= FIELD_MAX_LENGTHS.email - 15 && (
                  <div className={`text-right text-[10px] font-mono mt-1 ${email.length >= FIELD_MAX_LENGTHS.email ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                    {email.length}/{FIELD_MAX_LENGTHS.email}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setStatusState('forgot-password');
                    }}
                    className="text-[11px] text-blue-600 hover:text-blue-700 hover:underline font-semibold transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value.slice(0, FIELD_MAX_LENGTHS.password));
                      if (errorMessage) setErrorMessage(null);
                    }}
                    maxLength={FIELD_MAX_LENGTHS.password}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    required
                    className="w-full pl-9 pr-9 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {password.length >= FIELD_MAX_LENGTHS.password - 20 && (
                  <div className={`text-right text-[10px] font-mono mt-1 ${password.length >= FIELD_MAX_LENGTHS.password ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                    {password.length}/{FIELD_MAX_LENGTHS.password}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-semibold text-xs rounded-2xl transition-all duration-150 shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Validating credentials...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </form>

            {/* Terms & Privacy Acceptance */}
            <p className="text-[11px] text-slate-500 text-center leading-relaxed pt-3">
              By signing in, you agree to BackStory&apos;s{' '}
              <button
                type="button"
                onClick={() => setShowTermsModal(true)}
                className="text-blue-600 hover:text-blue-700 hover:underline font-semibold cursor-pointer"
              >
                Terms of Service
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => setShowPrivacyModal(true)}
                className="text-blue-600 hover:text-blue-700 hover:underline font-semibold cursor-pointer"
              >
                Privacy Statement
              </button>
              .
            </p>

            {/* Link to Registration */}
            <div className="text-center pt-3 border-t border-slate-100 mt-3">
              <span className="text-xs text-slate-400">
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => setActiveTab('mbrRegistrationPage')}
                  className="text-blue-600 hover:underline font-semibold cursor-pointer"
                >
                  Sign up
                </button>
              </span>
            </div>
          </>
        )}

        <AdminComponentTag name="SbMbrLogonFeature" />
      </motion.div>

      <TermsModelPanel isOpen={showTermsModal} onClose={() => setShowTermsModal(false)} />
      <PrivacyModelPanel isOpen={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} />
    </div>
  );
}
