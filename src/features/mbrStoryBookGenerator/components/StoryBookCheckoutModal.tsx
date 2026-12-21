/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  CreditCard,
  ShieldCheck,
  Loader2,
  Lock,
  AlertCircle,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { loadStripe } from '@stripe/stripe-js';
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from '@stripe/react-stripe-js';
import { useModalA11y } from '@/src/hooks/useModalA11y';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { taskApi } from '@/src/services/api';

const stripePublishableKey =
  import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ||
  'pk_test_51UYbXaLUhFnC8oKZ829aYH4rarSj00sFO4UkarjhCe2l0fgB5f6NCXxF6IK8Fd2G1kOrQaQdrilNmn423Hbo83RM00ZXelkasH';
const stripePromise = loadStripe(stripePublishableKey);

export interface StoryBookCheckoutModalProps {
  isOpen: boolean;
  isSandbox: boolean;
  bookTitle: string;
  bindingType: 'HARDCOVER' | 'PAPERBACK';
  quantity: number;
  pageCount: number;
  totalCost: number;
  currency?: string;
  recipientSummary: string;
  clientSecret: string | null;
  sessionId: string | null;
  onClose: () => void;
  onPaymentVerified: (result: any) => Promise<void> | void;
  onSandboxConfirm?: () => Promise<void>;
  onViewOrders?: () => void;
}

export function StoryBookCheckoutModal({
  isOpen,
  isSandbox,
  bookTitle,
  bindingType,
  quantity,
  pageCount,
  totalCost,
  currency = 'USD',
  recipientSummary,
  clientSecret,
  sessionId,
  onClose,
  onPaymentVerified,
  onSandboxConfirm,
  onViewOrders,
}: StoryBookCheckoutModalProps) {
  const [verifying, setVerifying] = useState(false);
  const [verifiedResult, setVerifiedResult] = useState<any | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [sandboxProcessing, setSandboxProcessing] = useState(false);
  const { dialogProps } = useModalA11y({ isOpen, onClose });

  const handleCheckoutComplete = useCallback(async () => {
    if (!sessionId) return;
    setVerifying(true);
    setVerifyError(null);
    try {
      const res = await taskApi.verifyStripeSession(sessionId);
      setVerifiedResult(res);
      await onPaymentVerified(res);
    } catch (err: any) {
      console.error('Error verifying StoryBook Stripe session:', err);
      setVerifyError(
        err?.message ||
          'Payment succeeded, but we encountered a delay confirming fulfillment. Please refresh your order list in a moment.'
      );
    } finally {
      setVerifying(false);
    }
  }, [sessionId, onPaymentVerified]);

  const embeddedOptions = useMemo(() => {
    if (!clientSecret) return null;
    return {
      clientSecret,
      onComplete: handleCheckoutComplete,
    };
  }, [clientSecret, handleCheckoutComplete]);

  const handleSandboxPay = async () => {
    if (!onSandboxConfirm) return;
    setSandboxProcessing(true);
    setVerifyError(null);
    try {
      await onSandboxConfirm();
      setVerifiedResult({ status: 'success' });
    } catch (err: any) {
      setVerifyError(err?.message || 'Sandbox payment failed.');
    } finally {
      setSandboxProcessing(false);
    }
  };

  const handleClose = () => {
    setVerifying(false);
    setVerifiedResult(null);
    setVerifyError(null);
    setSandboxProcessing(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-6 overflow-y-auto"
          onClick={handleClose}
        >
          <motion.div
            {...dialogProps}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl bg-[#FDFCFB] border-0 sm:border sm:border-[#EFECE7] rounded-none sm:rounded-3xl shadow-2xl overflow-hidden sm:my-auto min-h-[100dvh] sm:min-h-0 sm:max-h-[92dvh] flex flex-col"
          >
            {/* Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-gradient-to-r from-amber-900 to-amber-800 text-white flex items-center justify-between gap-3 sm:gap-4 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-amber-700/60 flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5 text-amber-100" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-serif font-black truncate text-amber-50">
                    Complete Your StoryBook Order
                  </h3>
                  <p className="text-[11px] font-serif text-amber-200 truncate">
                    {bookTitle || 'My Life Stories'} &bull;{' '}
                    {bindingType === 'HARDCOVER' ? 'Hardcover' : 'Paperback'} &bull; {quantity}{' '}
                    {quantity === 1 ? 'copy' : 'copies'} ({pageCount} pp)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-2 rounded-xl text-amber-200 hover:text-white hover:bg-amber-800/70 transition-colors cursor-pointer"
                aria-label="Close checkout dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Order Total Strip */}
            <div className="px-4 sm:px-6 py-2.5 sm:py-3 bg-amber-50/80 border-b border-amber-200/70 flex flex-wrap items-center justify-between gap-2 text-xs font-serif shrink-0">
              <span className="text-slate-600 truncate">
                Shipping to: <strong className="text-slate-800">{recipientSummary}</strong>
              </span>
              <span className="text-sm font-black text-amber-900">
                Total: ${totalCost.toFixed(2)} {currency}
              </span>
            </div>

            {/* Body */}
            <div className="p-2 sm:p-6 sm:overflow-y-auto flex-1 space-y-4">
              {verifying ? (
                <div className="py-12 text-center space-y-3">
                  <Loader2 className="w-8 h-8 animate-spin text-amber-800 mx-auto" />
                  <p className="text-sm font-serif font-bold text-slate-800">
                    Confirming payment &amp; submitting your book to print...
                  </p>
                  <p className="text-xs font-serif text-slate-500">
                    Please keep this window open for a few seconds.
                  </p>
                </div>
              ) : verifiedResult ? (
                <div className="py-8 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-lg font-serif font-black text-slate-900">
                      Payment Confirmed!
                    </h4>
                    <p className="text-xs font-serif text-slate-600 max-w-md mx-auto leading-relaxed">
                      {verifiedResult.luluPrintJobId
                        ? `Your book has been submitted for printing under Job #${verifiedResult.luluPrintJobId}.`
                        : verifiedResult.status === 'paid_fulfillment_error'
                        ? 'Your Stripe payment succeeded, and our team has been notified to finalize your print job submission.'
                        : 'Your print order has been placed and is queued for production.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onViewOrders?.();
                    }}
                    className="px-6 py-2.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-serif font-bold cursor-pointer"
                  >
                    View Order Status &amp; Tracking
                  </button>
                </div>
              ) : verifyError ? (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-serif flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-2">
                    <p className="font-bold">Checkout Notice</p>
                    <p>{verifyError}</p>
                    <button
                      type="button"
                      onClick={handleClose}
                      className="px-4 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : isSandbox ? (
                <div className="space-y-5 py-4">
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-serif text-amber-900 space-y-1">
                    <p className="font-bold">Sandbox Mode Checkout Simulation</p>
                    <p className="text-amber-800">
                      No real card will be charged. Clicking below simulates a completed Stripe payment and registers your mock print order.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSandboxPay}
                    disabled={sandboxProcessing}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-amber-800 hover:bg-amber-900 text-white font-serif font-black text-sm shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {sandboxProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processing Sandbox Payment...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>Simulate Stripe Payment (${totalCost.toFixed(2)})</span>
                      </>
                    )}
                  </button>
                </div>
              ) : embeddedOptions ? (
                <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                  <EmbeddedCheckoutProvider stripe={stripePromise} options={embeddedOptions}>
                    <EmbeddedCheckout />
                  </EmbeddedCheckoutProvider>
                </div>
              ) : (
                <div className="py-12 text-center space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-800 mx-auto" />
                  <p className="text-xs font-serif text-slate-500">Loading secure Stripe checkout...</p>
                </div>
              )}

              <div className="pt-2 flex items-center justify-between text-[11px] font-serif text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  Secured by Stripe
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  256-bit Encrypted Checkout
                </span>
              </div>
              <AdminComponentTag name="storyBookCheckoutModal" />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
