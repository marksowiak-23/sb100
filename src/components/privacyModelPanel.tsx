/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  X,
  Lock,
  EyeOff,
  Printer,
  Sparkles,
  Database,
  Globe,
  Search,
  Scale,
  CheckCircle2
} from 'lucide-react';
import { AdminComponentTag } from './AdminComponentTag';
import { useCompanyName } from '@/src/hooks/useCompanyName';

export interface PrivacyModelPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export type SbPrivacyModalProps = PrivacyModelPanelProps;

interface PrivacySection {
  id: string;
  title: string;
  badge: string;
  icon: React.ReactNode;
  content: React.ReactNode;
}

export default function PrivacyModelPanel({ isOpen, onClose }: PrivacyModelPanelProps) {
  const companyName = useCompanyName();
  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // ESC key listener to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const sections: PrivacySection[] = useMemo(() => [
    {
      id: 'overview',
      title: '1. Our Privacy Commitment & Overview',
      badge: 'Commitment',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-600" />,
      content: (
        <div className="space-y-3">
          <p className="font-semibold text-slate-800">
            At BackStory, your personal memories, life stories, voice recordings, and family photos are deeply personal. We believe your history belongs to you and your loved ones.
          </p>
          <p>
            This Privacy Policy explains how {companyName}, the developer and operator of BackStory (&quot;BackStory&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), collects, uses, protects, and discloses personal information when you visit <span className="font-semibold text-slate-800">realbackstory.com</span>, use our storytelling and photo book applications, exchange private messages, interact with our AI studios (StoryMate AI, AI Story Photos, AI Voice Narration, and the Help Assistant), or order custom printed books.
          </p>
          <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl text-[11px] space-y-1">
            <span className="font-bold text-emerald-900 block font-mono uppercase tracking-wider">The BackStory Privacy Pledge</span>
            <p className="text-emerald-800 leading-normal">
              We <strong>NEVER sell your personal information, voice recordings, photos, or the contents of your memoirs</strong> to third-party data brokers or advertisers. Your stories, photos, and voice samples are never used to train open public foundation models.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'collection',
      title: '2. Information We Collect',
      badge: 'Data Collection',
      icon: <Database className="w-4 h-4 text-blue-600" />,
      content: (
        <div className="space-y-3">
          <p>We collect information in four primary categories to operate and fulfill our services:</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 bg-white border border-[#EFECE7] rounded-2xl space-y-1.5 shadow-2xs">
              <span className="font-bold text-slate-800 text-xs block">Account, Auth &amp; Security</span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Name, email address, hashed password, optional Google or Apple Sign-In identifiers, profile avatar, Email MFA verification records, 30-day Trusted Device tokens, and optional Legacy Contact details you designate under <strong>My Profile &rarr; My Legacy Contacts</strong>.
              </p>
            </div>

            <div className="p-3.5 bg-white border border-[#EFECE7] rounded-2xl space-y-1.5 shadow-2xs">
              <span className="font-bold text-slate-800 text-xs block">Stories, Photos &amp; Voice Data</span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Life stories, topic info cards, photo albums, captions, private messages with connections, optional voice calibration recordings and personal voice profiles (<strong>My Voice Translation</strong>), AI story illustrations, and Help Assistant feedback ratings.
              </p>
            </div>

            <div className="p-3.5 bg-white border border-[#EFECE7] rounded-2xl space-y-1.5 shadow-2xs">
              <span className="font-bold text-slate-800 text-xs block">Invitations &amp; Connections</span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Connection lists, custom Groups, and — when you use <strong>Invite Others via Email</strong> — the recipient email address and personal note you provide, used strictly to deliver your invitation.
              </p>
            </div>

            <div className="p-3.5 bg-white border border-[#EFECE7] rounded-2xl space-y-1.5 shadow-2xs">
              <span className="font-bold text-slate-800 text-xs block">Credits, Orders &amp; Device Data</span>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Credit balances and ledger history, validated shipping addresses, book print specifications, order tracking records, IP address, browser/device metadata, and anti-bot security signals.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'usage',
      title: '3. How We Use Your Information',
      badge: 'Data Usage',
      icon: <Sparkles className="w-4 h-4 text-indigo-600" />,
      content: (
        <div className="space-y-2.5 text-slate-600">
          <p>We use collected information strictly for legitimate operational purposes:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-700 text-xs">
            <li><strong>Storytelling, Photo Book &amp; Book Studio:</strong> Storing, formatting, optimizing uploaded images, rendering PDF proofs, and syncing your stories and albums across desktop and mobile devices.</li>
            <li><strong>AI Creative Studios &amp; Help Assistant:</strong> Powering StoryMate AI co-writing, AI Story Photo generation, AI Voice Narration / personal voice cloning, and the free Help Assistant chatbot when you explicitly invoke them.</li>
            <li><strong>Social Connections &amp; Messaging:</strong> Delivering connection requests, email invitations, private messages, and email/in-app notifications according to your notification preferences.</li>
            <li><strong>Print Fulfillment &amp; Credit Billing:</strong> Processing credit top-ups and print orders, validating shipping addresses, transmitting approved print files to certified print-on-demand partners, and tracking delivery.</li>
            <li><strong>Account Security &amp; Anti-Abuse:</strong> Enforcing Email MFA, Trusted Devices, session timeouts, and Cloudflare Turnstile bot protection to safeguard your account.</li>
          </ul>
        </div>
      )
    },
    {
      id: 'protection',
      title: '4. Memoir Confidentiality, Voice Cloning & AI Privacy',
      badge: 'Story & Voice Protection',
      icon: <EyeOff className="w-4 h-4 text-purple-600" />,
      content: (
        <div className="space-y-3">
          <p className="font-semibold text-slate-800">
            How BackStory protects your private stories, family photos, and personal voice profile:
          </p>
          <div className="space-y-2 text-slate-600">
            <div className="p-3 bg-white border border-[#EFECE7] rounded-xl space-y-1">
              <span className="font-bold text-slate-800 text-xs block">Private by Default &amp; Granular Controls</span>
              <p className="text-[11px]">
                Draft stories are always private to you. Published stories and Photo Book albums are visible only to the Groups or individual connections you authorize under <strong>Me &rarr; My Privacy</strong> (My Story Privacy) and <strong>My Profile &rarr; My Profile Display Settings</strong>.
              </p>
            </div>

            <div className="p-3 bg-white border border-[#EFECE7] rounded-xl space-y-1">
              <span className="font-bold text-slate-800 text-xs block">Voice Cloning &amp; Audio Narration Safeguards</span>
              <p className="text-[11px]">
                If you opt into <strong>My Voice Translation</strong>, your calibration audio sample is used solely to synthesize narrations of your own BackStory chapters. You may delete your voice profile or generated narrations at any time, and we never sell, license, or use your voice data to train public AI models.
              </p>
            </div>

            <div className="p-3 bg-white border border-[#EFECE7] rounded-xl space-y-1">
              <span className="font-bold text-slate-800 text-xs block">AI Processing Boundaries</span>
              <p className="text-[11px]">
                StoryMate AI, AI Story Photos, AI Voice Narration, and the Help Assistant process your prompts through secure enterprise AI infrastructure under strict agreements prohibiting use of your inputs to train or fine-tune public models.
              </p>
            </div>

            <div className="p-3 bg-white border border-[#EFECE7] rounded-xl space-y-1">
              <span className="font-bold text-slate-800 text-xs block">Encryption in Transit &amp; At Rest</span>
              <p className="text-[11px]">
                All network traffic is encrypted using modern TLS (HTTPS). Stored memoirs, photos, voice audio, and database records are encrypted at rest using industry-standard AES-256 encryption.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'sharing',
      title: '5. Service Providers, Print Partners & Third Parties',
      badge: 'Service Partners',
      icon: <Printer className="w-4 h-4 text-blue-700" />,
      content: (
        <div className="space-y-3">
          <p>
            We share personal information only with trusted service providers who assist in operating BackStory and fulfilling your requests:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600 text-xs">
            <li>
              <strong>Print-on-Demand &amp; Shipping Partners (e.g., Lulu &amp; Logistics Carriers):</strong> When you place a Book Studio print order, your approved PDF files and validated shipping address are transmitted to certified printing facilities and couriers (such as USPS, UPS, FedEx, or DHL) solely to manufacture and deliver your books.
            </li>
            <li>
              <strong>Payment Processing (Stripe):</strong> Credit purchases and print book orders are processed directly by PCI-DSS compliant Stripe Checkout. BackStory never stores full payment card numbers or CVV codes.
            </li>
            <li>
              <strong>Cloud, AI &amp; Email Infrastructure:</strong> Google Cloud (hosting, database, Vertex AI / Gemini, and Address Validation), Cloudflare Turnstile (anti-bot verification), and Resend (transactional MFA, invitation, and notification emails).
            </li>
            <li>
              <strong>Optional Social Sign-In:</strong> If you choose to sign in with Google or Apple, authentication tokens are verified with the selected provider.
            </li>
            <li>
              <strong>Legal Compliance:</strong> We may disclose information if required by law, subpoena, or to protect the safety and rights of our members and the public.
            </li>
          </ul>
        </div>
      )
    },
    {
      id: 'advertising',
      title: '6. Advertising Transparency & Cookie Choices',
      badge: 'Ad Transparency',
      icon: <Lock className="w-4 h-4 text-amber-600" />,
      content: (
        <div className="space-y-3 text-slate-600">
          <p>
            As detailed in our Terms of Service, BackStory is supported by paid user products (Credits and printed books) and thoughtfully curated, privacy-preserving sponsorships:
          </p>
          <div className="p-3.5 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-[11px] text-amber-900 space-y-1.5">
            <span className="font-bold block uppercase tracking-wider font-mono">No Sale of Personal Data</span>
            <p>
              We do not sell, rent, or trade your contact details, voice data, private messages, or story texts to advertisers. Sponsor placements are displayed without exposing your personal identity or memoir content.
            </p>
          </div>
          <p className="text-xs">
            <strong>Managing Cookies &amp; Storage:</strong> Essential cookies and local browser storage are used for authentication, Trusted Devices, theme/text-size preferences, and performance caching. You can configure your browser to block non-essential cookies, or opt out of third-party ad networks via <span className="font-mono text-blue-700">optout.networkadvertising.org</span> or <span className="font-mono text-blue-700">optout.aboutads.info</span>.
          </p>
        </div>
      )
    },
    {
      id: 'rights',
      title: '7. Your Rights, Data Access & Account Deletion',
      badge: 'Global Rights',
      icon: <Scale className="w-4 h-4 text-slate-700" />,
      content: (
        <div className="space-y-3 text-slate-600">
          <p>
            Whether you reside in the European Economic Area (GDPR), the United Kingdom, California (CCPA/CPRA), or elsewhere, BackStory extends universal privacy protections:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-700 text-xs">
            <li><strong>Right to Access &amp; Portability:</strong> You may export your stories (including via Book Studio PDF preview) or request an archive of the personal records you created on BackStory.</li>
            <li><strong>Right to Correction:</strong> You can edit and update your profile, stories, photo metadata, and Legacy Contacts directly in the app at any time.</li>
            <li><strong>Right to Deletion:</strong> You may delete individual stories, photos, voice profiles, messages, or your entire account. Account deletion permanently removes active memoirs, photos, and voice data from our systems within 30 to 90 days.</li>
            <li><strong>Non-Discrimination:</strong> We will never discriminate against you or degrade your service for exercising your privacy rights.</li>
          </ul>
        </div>
      )
    },
    {
      id: 'contact',
      title: '8. International Transfers & Contact Information',
      badge: 'Contact Us',
      icon: <Globe className="w-4 h-4 text-emerald-700" />,
      content: (
        <div className="space-y-3">
          <p className="text-xs text-slate-600">
            BackStory operates secure cloud systems in the United States and works with certified international print-on-demand partners. If you access the Services outside the United States, your information is processed with appropriate contractual safeguards.
          </p>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-1.5 text-[11px] text-slate-700">
            <span className="font-bold text-slate-900 font-mono uppercase tracking-wider block">Privacy Officer &amp; Inquiries</span>
            <p>If you have any questions, requests to exercise privacy rights, or feedback regarding this policy, please contact us:</p>
            <p className="font-semibold text-slate-800">
              Email: privacy@realbackstory.com &bull; {companyName} Data Protection Office
            </p>
          </div>
        </div>
      )
    }
  ], [companyName]);

  // Filter sections by search query or active category
  const filteredSections = useMemo(() => {
    let result = sections;
    if (activeTab !== 'all') {
      result = result.filter(s => s.id === activeTab);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(s =>
        s.title.toLowerCase().includes(q) ||
        s.badge.toLowerCase().includes(q)
      );
    }
    return result;
  }, [sections, activeTab, searchQuery]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity cursor-default"
          />

          {/* Modal Container */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Privacy Policy"
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-3xl bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl shadow-2xl z-10 overflow-hidden flex flex-col max-h-[92dvh]"
          >
            {/* Top Accent Gradient Line */}
            <div className="h-1.5 bg-gradient-to-r from-emerald-600 via-teal-500 to-blue-600 w-full shrink-0" />

            {/* Modal Header */}
            <div className="p-4 sm:p-6 pb-4 border-b border-[#EFECE7] flex items-center justify-between bg-gradient-to-r from-emerald-50/40 via-teal-50/20 to-blue-50/20 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-700 flex items-center justify-center text-white shadow-xs shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    <span>Privacy Policy</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-100/70 text-emerald-800 rounded-full font-bold">
                      v2026.2
                    </span>
                  </h2>
                  <p className="font-serif text-xs text-slate-500">
                    Effective: December 2026 &bull; Safeguarding Personal Memories, Voice, Photos &amp; Print Data
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Privacy Policy"
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search & Navigation Bar */}
            <div className="p-3 sm:px-6 sm:py-3 bg-white border-b border-[#EFECE7] flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between shrink-0">
              {/* Category Quick Jump Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => { setActiveTab('all'); setSearchQuery(''); }}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'all'
                      ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Sections
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('protection')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'protection'
                      ? 'bg-purple-600 text-white shadow-2xs font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Story &amp; Voice Privacy
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('sharing')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'sharing'
                      ? 'bg-blue-600 text-white shadow-2xs font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Partners &amp; Print
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('rights')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                    activeTab === 'rights'
                      ? 'bg-slate-800 text-white shadow-2xs font-bold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Your Rights
                </button>
              </div>

              {/* Search Field */}
              <div className="relative min-w-[180px] sm:w-56 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter privacy terms..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Modal Body / Scrollable Content */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-6 text-slate-700 text-xs font-serif leading-relaxed">
              {filteredSections.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-2">
                  <p className="font-semibold text-slate-700">No privacy topics match your search.</p>
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); setActiveTab('all'); }}
                    className="text-xs text-emerald-600 font-bold hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                filteredSections.map((sec) => (
                  <section
                    key={sec.id}
                    id={sec.id}
                    className="p-4 sm:p-5 bg-white border border-[#EFECE7] rounded-2xl shadow-2xs space-y-3 transition-all hover:border-slate-300"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 bg-slate-50 border border-slate-200/80 rounded-lg">
                          {sec.icon}
                        </div>
                        <h3 className="font-serif text-sm sm:text-base font-bold text-slate-900">
                          {sec.title}
                        </h3>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md font-semibold">
                        {sec.badge}
                      </span>
                    </div>

                    <div className="text-slate-600 text-xs font-sans leading-relaxed">
                      {sec.content}
                    </div>
                  </section>
                ))
              )}

              {/* Questions & Contact Callout */}
              <div className="p-4 bg-gradient-to-r from-emerald-50/50 to-teal-50/50 border border-emerald-100 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-900 text-xs font-serif">Have questions regarding your Data or Privacy Rights?</span>
                  <p className="text-[11px] text-slate-600 font-sans">
                    Our Data Protection Office and Privacy Team are ready to assist you at privacy@realbackstory.com.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
                >
                  Close &amp; Return
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 px-6 border-t border-[#EFECE7] bg-slate-50 flex items-center justify-between text-[11px] text-slate-500 font-sans shrink-0">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>{companyName} &bull; High-Assurance Data Privacy</span>
              </span>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
      <AdminComponentTag name="privacyModelPanel" />
    </AnimatePresence>
  );
}

export { PrivacyModelPanel, PrivacyModelPanel as privacyModelPanel, PrivacyModelPanel as SbPrivacyModal };
