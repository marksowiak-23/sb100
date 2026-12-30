/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { UserPlus, Lock, Mail, User, Calendar, Eye, EyeOff, Loader2, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { userManager } from '@/src/services/userManager';
import {
  startGoogleRedirectSignIn,
  GOOGLE_OAUTH_ERROR_STORAGE_KEY
} from '@/src/services/googleAuth';
import {
  startAppleRedirectSignIn,
  APPLE_OAUTH_ERROR_STORAGE_KEY
} from '@/src/services/appleAuth';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import EmailVerificationStep from '@/src/components/EmailVerificationStep';
import MfaVerificationStep from '@/src/components/MfaVerificationStep';
import TurnstileWidget from '@/src/components/TurnstileWidget';
import PageSeo from '@/src/components/PageSeo';
import PrivacyModelPanel from '@/src/components/privacyModelPanel';
import TermsModelPanel from '@/src/components/termsModelPanel';

interface SbMbrRegisterFeatureProps {
  setActiveTab: (tab: any) => void;
  targetStoryMemberId?: string | null;
}

const FIELD_MAX_LENGTHS = {
  mbrFirstName: 50,
  mbrLastName: 60,
  email: 100,
  password: 128,
  confirmPassword: 128,
} as const;

type LimitedField = keyof typeof FIELD_MAX_LENGTHS;

export default function SbMbrRegisterFeature({ setActiveTab, targetStoryMemberId }: SbMbrRegisterFeatureProps) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    mbrFirstName: '',
    mbrLastName: '',
    mbrBirthDate: '',
    mbrGenderCd: 'Prefer not to say',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [appleSubmitting, setAppleSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [verifyChallenge, setVerifyChallenge] = useState<{ token: string; maskedEmail: string } | null>(null);
  const [mfaChallenge, setMfaChallenge] = useState<{ token: string; maskedEmail: string } | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] = useState<{ enabled: boolean; ready: boolean }>({ enabled: false, ready: true });
  const [captchaResetSignal, setCaptchaResetSignal] = useState(0);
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

  const handleGoogleRegister = async () => {
    setErrorMessage(null);
    setGoogleSubmitting(true);
    try {
      await startGoogleRedirectSignIn({
        returnTab: 'mbrRegistrationPage',
        targetStoryMemberId: targetStoryMemberId || null
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to start Google registration. Please try again.');
      setGoogleSubmitting(false);
    }
  };

  const handleAppleRegister = async () => {
    setErrorMessage(null);
    setAppleSubmitting(true);
    try {
      await startAppleRedirectSignIn({
        returnTab: 'mbrRegistrationPage',
        targetStoryMemberId: targetStoryMemberId || null
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to start Apple registration. Please try again.');
      setAppleSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name in FIELD_MAX_LENGTHS) {
      const maxLen = FIELD_MAX_LENGTHS[name as LimitedField];
      if (value.length > maxLen) {
        value = value.slice(0, maxLen);
      }
    }
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errorMessage) setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Basic client validation
    if (!formData.email.trim()) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!formData.password) {
      setErrorMessage('Please enter a password.');
      return;
    }
    if (formData.password.length < 8) {
      setErrorMessage('Password must be at least 8 characters in length.');
      return;
    }
    if (!/[A-Za-z]/.test(formData.password) || !/\d/.test(formData.password)) {
      setErrorMessage('Password must include at least one letter and one number.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match. Please re-enter.');
      return;
    }
    if (!formData.mbrFirstName.trim() || !formData.mbrLastName.trim()) {
      setErrorMessage('Please provide both your first and last name.');
      return;
    }
    if (formData.mbrFirstName.trim().length > FIELD_MAX_LENGTHS.mbrFirstName) {
      setErrorMessage(`First name cannot exceed ${FIELD_MAX_LENGTHS.mbrFirstName} characters.`);
      return;
    }
    if (formData.mbrLastName.trim().length > FIELD_MAX_LENGTHS.mbrLastName) {
      setErrorMessage(`Last name cannot exceed ${FIELD_MAX_LENGTHS.mbrLastName} characters.`);
      return;
    }
    if (formData.email.trim().length > FIELD_MAX_LENGTHS.email) {
      setErrorMessage(`Email address cannot exceed ${FIELD_MAX_LENGTHS.email} characters.`);
      return;
    }
    if (formData.password.length > FIELD_MAX_LENGTHS.password) {
      setErrorMessage(`Password cannot exceed ${FIELD_MAX_LENGTHS.password} characters.`);
      return;
    }

    if (captchaStatus.enabled && !captchaToken) {
      setErrorMessage('Please wait a moment for security verification to complete.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await userManager.registerMember({
        email: formData.email,
        password: formData.password,
        mbrFirstName: formData.mbrFirstName,
        mbrLastName: formData.mbrLastName,
        mbrBirthDate: formData.mbrBirthDate || undefined,
        mbrGenderCd: formData.mbrGenderCd || undefined,
        captcha_token: captchaToken,
      });

      if (result.success && result.requires_email_verification && result.challenge_token) {
        setVerifyChallenge({
          token: result.challenge_token,
          maskedEmail: result.masked_email || formData.email,
        });
      } else if (result.success && result.user) {
        sessionStorage.setItem('user', JSON.stringify(result.user));
        setIsSuccess(true);

        // Transition gracefully to target member story page if requested, otherwise Member Home Page
        try {
          sessionStorage.setItem('sb_show_early_adopter_welcome', 'true');
        } catch {}
        setTimeout(() => {
          if (targetStoryMemberId) {
            setActiveTab('mbrStoryPage');
          } else {
            setActiveTab('mbrHomePage');
          }
        }, 1200);
      } else {
        setErrorMessage(result.error || 'Registration failed. Please try again.');
        setCaptchaResetSignal((s) => s + 1);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred during registration.');
      setCaptchaResetSignal((s) => s + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-[80vh] flex items-center justify-center p-4 py-8 relative">
      <PageSeo
        title="Join BackStory | Share Your Voice & Connect"
        description="Start sharing your stories, life adventures, and creative milestones with a supportive global community of storytellers of all ages on BackStory."
        keywords="join backstory, sign up, share your voice, creative writing community, storyteller account, life moments, connect with people, write stories, backstory"
        robots="index, follow"
      />
      <div className="w-full max-w-lg">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="w-full bg-white border border-slate-100 rounded-3xl p-8 shadow-xl relative overflow-hidden"
        >
        {/* --- BRAND HEADER ACCENT --- */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab('publicPage')}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          
          <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-100 rounded-full text-emerald-700 text-xs font-semibold">
            <UserPlus className="w-3.5 h-3.5" />
            <span>New Member Registration</span>
          </div>
        </div>

        {/* --- TITLE & INTRO --- */}
        <div className="space-y-1 text-center mb-6">
          <h2 className="font-serif text-2xl md:text-3xl font-black text-slate-800 tracking-tight">
            Begin Your Story
          </h2>
          <p className="text-xs text-slate-450 font-serif">
            Share your journey. Discover theirs.
          </p>
        </div>

        {/* --- ERROR NOTIFICATION BANNER --- */}
        {errorMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 p-3.5 bg-rose-50 border border-rose-150 rounded-2xl flex items-start gap-2.5 text-rose-700 text-xs"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{errorMessage}</span>
          </motion.div>
        )}

        {/* --- EMAIL VERIFICATION / MFA STEPS --- */}
        {verifyChallenge ? (
          <EmailVerificationStep
            challengeToken={verifyChallenge.token}
            maskedEmail={verifyChallenge.maskedEmail}
            cancelLabel="Sign In Later"
            onCancel={() => setActiveTab('mbrLogonPage')}
            onVerified={async (authPayload) => {
              if (authPayload?.requires_mfa && authPayload?.challenge_token) {
                setVerifyChallenge(null);
                setMfaChallenge({
                  token: authPayload.challenge_token,
                  maskedEmail: authPayload.masked_email || verifyChallenge.maskedEmail,
                });
                return;
              }
              if (!authPayload?.access_token || !authPayload?.user) {
                setVerifyChallenge(null);
                setActiveTab('mbrLogonPage');
                return;
              }
              await userManager.completeAuthResponse(authPayload);
              setVerifyChallenge(null);
              setIsSuccess(true);
              try {
                sessionStorage.setItem('sb_show_early_adopter_welcome', 'true');
              } catch {}
              setTimeout(() => {
                if (targetStoryMemberId) {
                  setActiveTab('mbrStoryPage');
                } else {
                  setActiveTab('mbrHomePage');
                }
              }, 1200);
            }}
          />
        ) : mfaChallenge ? (
          <MfaVerificationStep
            challengeToken={mfaChallenge.token}
            maskedEmail={mfaChallenge.maskedEmail}
            onCancel={() => {
              setMfaChallenge(null);
              setActiveTab('mbrLogonPage');
            }}
            onVerified={async (authPayload) => {
              if (!authPayload?.access_token || !authPayload?.user) {
                setMfaChallenge(null);
                setActiveTab('mbrLogonPage');
                return;
              }
              await userManager.completeAuthResponse(authPayload);
              setMfaChallenge(null);
              setIsSuccess(true);
              try {
                sessionStorage.setItem('sb_show_early_adopter_welcome', 'true');
              } catch {}
              setTimeout(() => {
                if (targetStoryMemberId) {
                  setActiveTab('mbrStoryPage');
                } else {
                  setActiveTab('mbrHomePage');
                }
              }, 1200);
            }}
          />
        ) : isSuccess ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center text-center gap-4 py-8"
          >
            <div className="w-16 h-16 bg-emerald-50 border border-emerald-150 rounded-full flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-serif text-xl font-bold text-slate-800">
                Welcome to BackStory!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Your member account has been registered. Preparing your author workspace...
              </p>
            </div>
            <Loader2 className="w-6 h-6 text-emerald-600 animate-spin mt-2" />
          </motion.div>
        ) : (
          /* --- REGISTRATION FORM --- */
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Social Quick Registration (Google / Apple) */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isSubmitting || googleSubmitting || appleSubmitting}
                  onClick={handleGoogleRegister}
                  title="Register with Google"
                  className="flex items-center justify-center gap-2 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 disabled:opacity-60 font-semibold text-xs rounded-xl transition-colors cursor-pointer shadow-2xs"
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
                  <span>{googleSubmitting ? 'Connecting...' : 'Google'}</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmitting || googleSubmitting || appleSubmitting}
                  onClick={handleAppleRegister}
                  title="Register with Apple"
                  className="flex items-center justify-center gap-2 py-2.5 bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-60 font-semibold text-xs rounded-xl transition-colors cursor-pointer shadow-2xs"
                >
                  {appleSubmitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                  ) : (
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" xmlns="http://www.w3.org/2000/svg">
                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-.96.04-2.13.64-2.82 1.45-.6.69-1.12 1.84-.98 2.94.12 0 2.15-.52 2.81-1.33z" />
                    </svg>
                  )}
                  <span>{appleSubmitting ? 'Connecting...' : 'Apple'}</span>
                </button>
              </div>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-150"></div>
                </div>
                <div className="relative flex justify-center text-[10px] uppercase font-mono tracking-wider">
                  <span className="bg-white px-2.5 text-slate-400">or register with email</span>
                </div>
              </div>
            </div>

            {/* First & Last Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  {formData.mbrFirstName.length >= FIELD_MAX_LENGTHS.mbrFirstName - 10 && (
                    <span className={`text-[10px] font-mono ${formData.mbrFirstName.length >= FIELD_MAX_LENGTHS.mbrFirstName ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                      {formData.mbrFirstName.length}/{FIELD_MAX_LENGTHS.mbrFirstName}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    name="mbrFirstName"
                    value={formData.mbrFirstName}
                    onChange={handleChange}
                    maxLength={FIELD_MAX_LENGTHS.mbrFirstName}
                    autoComplete="given-name"
                    placeholder="Eleanor"
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono">
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  {formData.mbrLastName.length >= FIELD_MAX_LENGTHS.mbrLastName - 10 && (
                    <span className={`text-[10px] font-mono ${formData.mbrLastName.length >= FIELD_MAX_LENGTHS.mbrLastName ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                      {formData.mbrLastName.length}/{FIELD_MAX_LENGTHS.mbrLastName}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    name="mbrLastName"
                    value={formData.mbrLastName}
                    onChange={handleChange}
                    maxLength={FIELD_MAX_LENGTHS.mbrLastName}
                    autoComplete="family-name"
                    placeholder="Hartwell"
                    required
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                </div>
              </div>
            </div>

            {/* Email Address */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                {formData.email.length >= FIELD_MAX_LENGTHS.email - 15 && (
                  <span className={`text-[10px] font-mono ${formData.email.length >= FIELD_MAX_LENGTHS.email ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                    {formData.email.length}/{FIELD_MAX_LENGTHS.email}
                  </span>
                )}
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  maxLength={FIELD_MAX_LENGTHS.email}
                  autoComplete="email"
                  placeholder="eleanor@example.com"
                  required
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                />
              </div>
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  {formData.password.length >= FIELD_MAX_LENGTHS.password - 20 && (
                    <span className={`text-[10px] font-mono ${formData.password.length >= FIELD_MAX_LENGTHS.password ? 'text-amber-600 font-bold' : 'text-slate-400'}`}>
                      {formData.password.length}/{FIELD_MAX_LENGTHS.password}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    maxLength={FIELD_MAX_LENGTHS.password}
                    autoComplete="new-password"
                    placeholder="Min 8 chars, letter + number"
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
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono mb-1">
                  Confirm Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    maxLength={FIELD_MAX_LENGTHS.confirmPassword}
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    required
                    className="w-full pl-9 pr-9 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Birth Date & Gender */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono mb-1">
                  Birth Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    name="mbrBirthDate"
                    value={formData.mbrBirthDate}
                    onChange={handleChange}
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider font-mono mb-1">
                  Gender
                </label>
                <select
                  name="mbrGenderCd"
                  value={formData.mbrGenderCd}
                  onChange={handleChange}
                  className="w-full px-3 py-2.5 text-xs bg-slate-50/70 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all cursor-pointer"
                >
                  <option value="Prefer not to say">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            {/* Cloudflare Turnstile CAPTCHA */}
            <TurnstileWidget
              action="register"
              onToken={setCaptchaToken}
              onStatusChange={setCaptchaStatus}
              resetSignal={captchaResetSignal}
            />

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || (captchaStatus.enabled && !captchaStatus.ready)}
              className="w-full mt-3 py-3 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-semibold text-xs rounded-2xl transition-all duration-150 shadow-md cursor-pointer flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Registering Member Profile...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Complete Registration</span>
                </>
              )}
            </button>

            {/* Terms & Privacy Acceptance */}
            <p className="text-[11px] text-slate-500 text-center leading-relaxed pt-1">
              By registering, you agree to BackStory&apos;s{' '}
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

            {/* Link to Logon */}
            <div className="text-center pt-3 border-t border-slate-100">
              <span className="text-xs text-slate-400">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => setActiveTab('mbrLogonPage')}
                  className="text-blue-600 hover:underline font-semibold cursor-pointer"
                >
                  Sign in
                </button>
              </span>
            </div>
          </form>
        )}

        <AdminComponentTag name="SbMbrRegisterFeature" />
        </motion.div>

        <TermsModelPanel isOpen={showTermsModal} onClose={() => setShowTermsModal(false)} />
        <PrivacyModelPanel isOpen={showPrivacyModal} onClose={() => setShowPrivacyModal(false)} />
      </div>
    </div>
  );
}
