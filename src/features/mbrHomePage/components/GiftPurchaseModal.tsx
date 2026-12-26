/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Gift,
  X,
  BookOpen,
  Coins,
  Mail,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { giftPurchaseApi, GiftPurchaseVerifyResponse } from '@/src/services/api';
import { playUiSound } from '@/src/services/soundService';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

const envStripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';

interface GiftStripeFormProps {
  amountUsd: number;
  recipientName: string;
  onSucceeded: (paymentIntentId: string) => Promise<void>;
}

function GiftStripeForm({ amountUsd, recipientName, onSucceeded }: GiftStripeFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);
  const [ready, setReady] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || submitting) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/?tab=mbrHomePage`,
        },
        redirect: 'if_required',
      });
      if (error) {
        setFormError(error.message || 'Payment could not be completed.');
        setSubmitting(false);
        return;
      }
      if (paymentIntent && paymentIntent.status === 'succeeded') {
        await onSucceeded(paymentIntent.id);
      } else {
        setFormError('Payment is still processing. Please check your email shortly.');
      }
    } catch (err: any) {
      setFormError(err?.message || 'Unexpected payment error.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5">
        <PaymentElement onReady={() => setReady(true)} options={{ layout: 'tabs' }} />
      </div>

      {formError && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={!stripe || !elements || !ready || submitting}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-white text-sm font-serif font-bold shadow-md transition-all cursor-pointer"
      >
        {submitting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Processing Gift Payment...</span>
          </>
        ) : (
          <>
            <Lock className="w-4 h-4" />
            <span>Pay ${amountUsd.toFixed(2)} &amp; Send Gift to {recipientName}</span>
          </>
        )}
      </button>
    </form>
  );
}

interface GiftPurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSandbox?: boolean;
}

export default function GiftPurchaseModal({
  isOpen,
  onClose,
  isSandbox = false,
}: GiftPurchaseModalProps) {
  const [step, setStep] = useState<'details' | 'payment' | 'success'>('details');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [personalMessage, setPersonalMessage] = useState('');
  const [loadingIntent, setLoadingIntent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [publishableKey, setPublishableKey] = useState<string>(envStripeKey);
  const [amountUsd, setAmountUsd] = useState<number>(149.0);
  const [storyCredits, setStoryCredits] = useState<number>(6500);
  const [bookOrderCredits, setBookOrderCredits] = useState<number>(1);
  const [result, setResult] = useState<GiftPurchaseVerifyResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const stripePromise = useMemo(() => {
    const key = publishableKey || envStripeKey;
    return key ? loadStripe(key) : null;
  }, [publishableKey]);

  const buyerEmail = useMemo(() => {
    try {
      const userStr = sessionStorage.getItem('user');
      if (userStr) {
        const u = JSON.parse(userStr);
        if (u?.email) return String(u.email);
      }
      const mbrStr = sessionStorage.getItem('sb_current_mbr');
      if (mbrStr) {
        const m = JSON.parse(mbrStr);
        if (m?.email) return String(m.email);
      }
    } catch {}
    return '';
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const resetAndClose = () => {
    setStep('details');
    setRecipientName('');
    setRecipientEmail('');
    setPersonalMessage('');
    setClientSecret(null);
    setResult(null);
    setErrorMsg(null);
    setCopied(false);
    onClose();
  };

  const handleContinueToPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = recipientName.trim();
    const cleanEmail = recipientEmail.trim();
    if (!cleanName) {
      setErrorMsg('Please enter the recipient’s name.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.split('@')[1]?.includes('.')) {
      setErrorMsg('Please enter a valid recipient email address.');
      return;
    }

    setErrorMsg(null);
    setLoadingIntent(true);

    try {
      if (isSandbox) {
        await new Promise((r) => setTimeout(r, 400));
        const mockCode = `GIFT-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        setResult({
          fulfilled: true,
          giftPurchaseId: `sandbox-gift-${Date.now()}`,
          promoCode: mockCode,
          recipientName: cleanName,
          recipientEmail: cleanEmail,
          ccEmail: buyerEmail || 'you@example.com',
          storyCredits: 6500,
          bookOrderCredits: 1,
          amountUsd: 149.0,
          message: `Sandbox gift code ${mockCode} created for ${cleanName} (${cleanEmail}).`,
        });
        playUiSound('CREDIT_PURCHASE');
        setStep('success');
        return;
      }

      const intent = await giftPurchaseApi.createPaymentIntent({
        recipientName: cleanName,
        recipientEmail: cleanEmail,
        personalMessage: personalMessage.trim() || undefined,
      });
      setClientSecret(intent.clientSecret);
      if (intent.publishableKey) setPublishableKey(intent.publishableKey);
      setAmountUsd(intent.amountUsd);
      setStoryCredits(intent.storyCredits);
      setBookOrderCredits(intent.bookOrderCredits);
      setStep('payment');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to start gift checkout.');
    } finally {
      setLoadingIntent(false);
    }
  };

  const handlePaymentSucceeded = async (paymentIntentId: string) => {
    const verified = await giftPurchaseApi.verifyPaymentIntent(paymentIntentId);
    setResult(verified);
    playUiSound('CREDIT_PURCHASE');
    setStep('success');
  };

  const handleCopyCode = () => {
    if (!result?.promoCode) return;
    navigator.clipboard?.writeText(result.promoCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-purchase-modal-title"
      onClick={resetAndClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#FDFCFB] dark:bg-slate-900 border border-[#EFECE7] dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-auto"
      >
        {/* Top Gradient Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#13547A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 id="gift-purchase-modal-title" className="font-serif text-base sm:text-lg font-bold leading-tight truncate">
                Gift BackStory to Someone Special
              </h2>
              <p className="text-[11px] text-amber-200/90 font-sans">
                {storyCredits.toLocaleString()} Story Credits + {bookOrderCredits} Printed Book Order &bull; ${amountUsd.toFixed(2)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close gift purchase modal"
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Bundle Summary Strip */}
          <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-serif font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                BackStory Gift Bundle
              </span>
              <span className="text-sm font-mono font-extrabold text-amber-900 dark:text-amber-200">
                ${amountUsd.toFixed(2)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-sans text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-1.5">
                <Coins className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>{storyCredits.toLocaleString()} Story Credits</span>
              </div>
              <div className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>1 Free Printed Book*</span>
              </div>
            </div>
            <p className="text-[10.5px] text-slate-500 dark:text-slate-400 font-sans">
              * One-time promo code with no expiration. Includes Standard Ground shipping on the printed book.
            </p>
          </div>

          {step === 'details' && (
            <form onSubmit={handleContinueToPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-serif font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Recipient Name *
                </label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Mom, Sarah Johnson"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-serif font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Recipient Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="recipient@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
                {buyerEmail && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-blue-500 shrink-0" />
                    <span>A copy (CC) of the gift email &amp; promo code will also be sent to <strong>{buyerEmail}</strong>.</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-serif font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Personal Gift Note <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={personalMessage}
                  onChange={(e) => setPersonalMessage(e.target.value)}
                  placeholder="Write a warm note to include in their gift email..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 resize-none"
                />
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loadingIntent}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#13547A] hover:bg-[#0E3E5B] disabled:opacity-50 text-white text-xs sm:text-sm font-serif font-bold shadow-sm cursor-pointer"
                >
                  {loadingIntent ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Preparing Checkout...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue to Payment (${amountUsd.toFixed(2)})</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 'payment' && clientSecret && stripePromise && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <span>
                  Sending to: <strong>{recipientName}</strong> ({recipientEmail})
                </span>
                <button
                  type="button"
                  onClick={() => setStep('details')}
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" /> Edit
                </button>
              </div>

              <Elements
                stripe={stripePromise}
                options={{
                  clientSecret,
                  appearance: { theme: 'stripe' },
                }}
              >
                <GiftStripeForm
                  amountUsd={amountUsd}
                  recipientName={recipientName}
                  onSucceeded={handlePaymentSucceeded}
                />
              </Elements>
            </div>
          )}

          {step === 'success' && result && (
            <div className="space-y-4 text-center py-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                  Your BackStory Gift Has Been Sent!
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  We emailed the one-time gift promo code to <strong>{result.recipientEmail}</strong>
                  {result.ccEmail ? <> (with a copy CC&rsquo;d to <strong>{result.ccEmail}</strong>)</> : null}.
                </p>
              </div>

              {result.promoCode && (
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
                  <div className="text-[10px] font-mono uppercase tracking-wider font-bold text-amber-800 dark:text-amber-300">
                    One-Time Gift Promo Code (Never Expires)
                  </div>
                  <div className="flex items-center justify-center gap-2">
                    <span className="font-mono text-xl font-extrabold tracking-widest text-slate-900 dark:text-white bg-white dark:bg-slate-900 px-4 py-1.5 rounded-xl border border-dashed border-amber-400">
                      {result.promoCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-700 dark:text-slate-200 cursor-pointer"
                      title="Copy promo code"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300">
                    Redeemable under <strong>Me &rarr; My Credits &rarr; Promo Offers</strong>.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={resetAndClose}
                className="w-full py-2.5 rounded-xl bg-[#13547A] hover:bg-[#0E3E5B] text-white text-xs font-serif font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          )}

          <div className="flex justify-center pt-1">
            <AdminComponentTag name="GiftPurchaseModal" />
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
