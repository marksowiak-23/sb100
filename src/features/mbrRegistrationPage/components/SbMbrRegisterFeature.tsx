/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserPlus, Lock, Mail, User, Calendar, Eye, EyeOff, Loader2, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { userManager } from '@/src/services/userManager';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import EmailVerificationStep from '@/src/components/EmailVerificationStep';
import PageSeo from '@/src/components/PageSeo';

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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [verifyChallenge, setVerifyChallenge] = useState<{ token: string; maskedEmail: string } | null>(null);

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

    setIsSubmitting(true);

    try {
      const result = await userManager.registerMember({
        email: formData.email,
        password: formData.password,
        mbrFirstName: formData.mbrFirstName,
        mbrLastName: formData.mbrLastName,
        mbrBirthDate: formData.mbrBirthDate || undefined,
        mbrGenderCd: formData.mbrGenderCd || undefined,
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
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred during registration.');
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
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="w-full max-w-lg bg-white border border-slate-100 rounded-3xl p-8 shadow-xl relative overflow-hidden"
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

        {/* --- EMAIL VERIFICATION STEP --- */}
        {verifyChallenge ? (
          <EmailVerificationStep
            challengeToken={verifyChallenge.token}
            maskedEmail={verifyChallenge.maskedEmail}
            cancelLabel="Sign In Later"
            onCancel={() => setActiveTab('mbrLogonPage')}
            onVerified={async (authPayload) => {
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

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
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
    </div>
  );
}
