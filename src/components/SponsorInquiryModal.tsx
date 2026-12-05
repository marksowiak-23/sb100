/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  CheckCircle2,
  X,
  Send,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { externalInviteApi } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import { useModalA11y } from '@/src/hooks/useModalA11y';

export interface SponsorInquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  source?: string | null;
}

export default function SponsorInquiryModal({
  isOpen,
  onClose,
  source
}: SponsorInquiryModalProps) {
  const { dialogProps } = useModalA11y({ isOpen, onClose });
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    company: '',
    message: ''
  });

  useEffect(() => {
    if (isOpen) {
      setFormSubmitted(false);
      setSubmitError(null);
    }
  }, [isOpen, source]);

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.email.trim() || !formState.company.trim()) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      await externalInviteApi.submitAdvertiseInquiry({
        name: formState.name.trim(),
        email: formState.email.trim(),
        company: formState.company.trim(),
        message: formState.message.trim() || undefined,
        source: source || 'Advertise Here',
      });
      setFormSubmitted(true);
      setFormState({ name: '', email: '', company: '', message: '' });
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to submit your inquiry right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      {...dialogProps}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200"
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden relative flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 text-white p-6 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider font-mono">
            <Megaphone className="w-4 h-4" />
            <span>Partner with BackStory</span>
          </div>
          <h2 className="font-serif text-2xl font-bold mt-1 text-white">
            Advertise to Backstory Members
          </h2>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            Connect your brand with passionate storytellers, multi-generational families, and keepsake book buyers.
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {formSubmitted ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg font-bold text-slate-900">
                Inquiry Received!
              </h3>
              <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                Thank you for your interest in partnering with BackStory. Our partnerships director will review your details and reach out within 1 business day.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitInquiry} className="space-y-4">
              {/* Audience highlights grid */}
              <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-150 text-center">
                <div>
                  <div className="text-sm font-bold text-slate-900 font-serif">94%</div>
                  <div className="text-[10px] text-slate-500 font-medium">Read Through</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 font-serif">82%</div>
                  <div className="text-[10px] text-slate-500 font-medium">Physical Book Buyers</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 font-serif">100%</div>
                  <div className="text-[10px] text-slate-500 font-medium">Brand-Safe Story Feed</div>
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="e.g. Sarah Jenkins"
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Work Email
                  </label>
                  <input
                    type="email"
                    required
                    value={formState.email}
                    onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                    placeholder="s.jenkins@brand.com"
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Company or Brand
                </label>
                <input
                  type="text"
                  required
                  value={formState.company}
                  onChange={(e) => setFormState({ ...formState, company: e.target.value })}
                  placeholder="e.g. Heirloom Bindery Co."
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Brief Goals or Message (Optional)
                </label>
                <textarea
                  rows={2}
                  value={formState.message}
                  onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                  placeholder="Tell us what audience or product you would like to promote..."
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 resize-none"
                />
              </div>

              {submitError && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 bg-amber-700 hover:bg-amber-800 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>{submitting ? 'Sending...' : 'Submit Inquiry'}</span>
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="px-6 pb-2">
          <AdminComponentTag name="SponsorInquiryModal" />
        </div>
      </div>
    </div>
  );
}
