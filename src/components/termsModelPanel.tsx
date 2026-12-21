/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  FileText,
  X,
  ShieldCheck,
  CreditCard,
  Megaphone,
  Printer,
  Sparkles,
  Users,
  Search,
  Scale,
  HeartHandshake,
  UserCheck,
  QrCode,
  Code2
} from 'lucide-react';
import { AdminComponentTag } from './AdminComponentTag';
import { useCompanyName } from '@/src/hooks/useCompanyName';

export interface TermsModelPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export type SbTermsModalProps = TermsModelPanelProps;

interface TermSection {
  id: string;
  title: string;
  badge: string;
  icon: React.ReactNode;
  content: React.ReactNode;
}

export default function TermsModelPanel({ isOpen, onClose }: TermsModelPanelProps) {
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

  const sections: TermSection[] = useMemo(() => [
    {
      id: 'overview',
      title: '1. Overview & Agreement to Terms',
      badge: 'Agreement',
      icon: <FileText className="w-4 h-4 text-blue-600" />,
      content: (
        <div className="space-y-3">
          <p className="font-semibold text-slate-800">
            Welcome to BackStory (<span className="font-mono text-slate-700">realbackstory.com</span>), developed and operated by {companyName}. These Terms of Service (&quot;Terms&quot;) constitute a legally binding agreement between you (&quot;you&quot;, &quot;your&quot;, or &quot;User&quot;) and {companyName} (&quot;BackStory&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;).
          </p>
          <p>
            These Terms govern your access to and use of BackStory websites, mobile web experiences, social connections, private messaging, memoir authoring tools, AI creative studios (StoryMate AI, AI Story Photos, AI Voice Narration / Voice Translation, and the Help Assistant), Photo Book albums, and Book Studio print-on-demand services (collectively, the &quot;Services&quot;).
          </p>
          <div className="p-3.5 bg-blue-50/70 border border-blue-200/80 rounded-2xl text-[11px] space-y-1">
            <span className="font-bold text-blue-900 block font-mono uppercase tracking-wider">Key Agreement Summary</span>
            <p className="text-blue-800 leading-normal">
              By accessing, browsing, registering an account, connecting with other members, purchasing credits, or ordering printed books on BackStory, you acknowledge that you have read, understood, and agreed to be bound by these Terms and our Privacy Policy. If you do not agree to these Terms, you must not access or use our Services.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'services',
      title: '2. The Services We Provide',
      badge: 'Platform',
      icon: <Sparkles className="w-4 h-4 text-indigo-600" />,
      content: (
        <div className="space-y-3">
          <p>
            BackStory is an online storytelling platform and private social connection community designed to capture, preserve, and share personal life journeys and family histories:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
            <li>
              <strong>Social Connections, Groups &amp; Private Messaging:</strong> Connect with family and friends, send email invitations to loved ones, organize connections into Groups, control granular story and album privacy, and exchange private messages with connected members.
            </li>
            <li>
              <strong>Life Story Authoring &amp; InfoCards:</strong> Author workspaces to write, organize, and illustrate memories across life topics, supported by Topic Sparks and Daily Sparks.
            </li>
            <li>
              <strong>AI Creative Studios:</strong> StoryMate AI co-writing, AI Story Photo generation, and AI Voice Narration (including optional personal voice cloning via <strong>My Profile &rarr; My Voice Translation</strong>), plus our free AI Help Assistant.
            </li>
            <li>
              <strong>My Photo Book:</strong> Secure digital albums to organize, caption, and selectively share high-resolution family photographs.
            </li>
            <li>
              <strong>Book Studio Print-on-Demand:</strong> Compile published stories and photos into full-color hardcover or paperback keepsake books with free PDF proof previews and direct shipping.
            </li>
          </ul>
        </div>
      )
    },
    {
      id: 'social',
      title: '3. Social Connections, Private Messaging & Email Invitations',
      badge: 'Social & Messaging',
      icon: <Users className="w-4 h-4 text-blue-600" />,
      content: (
        <div className="space-y-3.5">
          <p className="font-semibold text-slate-800">
            BackStory enables members to connect with others, exchange private messages and comments, and invite family or friends to join. The following rules govern social features:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 bg-white border border-[#EFECE7] rounded-2xl space-y-1.5 shadow-2xs">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-blue-800 uppercase tracking-wider">
                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>Member Interactions &amp; Messaging</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Private Messaging is restricted to connected members. BackStory provides the tools for social connection and communication, but <strong>we do not accept liability for any member post, story, comment, private message, or conduct</strong>. You interact and share with other members at your own discretion.
              </p>
            </div>

            <div className="p-3.5 bg-white border border-[#EFECE7] rounded-2xl space-y-1.5 shadow-2xs">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-indigo-800 uppercase tracking-wider">
                <QrCode className="w-3.5 h-3.5 text-indigo-600" />
                <span>Email Invitations &amp; Invite Links</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                When using <strong>Invite Others via Email</strong> or sharing BackStory invitation links, you represent that you have a genuine personal relationship with the recipient and will not send unsolicited bulk messages, spam, or misleading invitations.
              </p>
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-[11px] text-slate-700">
            <span className="font-bold text-slate-900 block">External Hyperlinks in Stories:</span>
            <p>
              Users may include hyperlinks to external websites (e.g., historical archives, genealogy databases, personal blogs) within their stories or profiles. BackStory does not endorse, verify, or take responsibility for the content, privacy practices, or availability of third-party websites.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'funding',
      title: '4. Credits, Print Orders & Privacy-First Sponsorships',
      badge: 'Credits & Funding',
      icon: <CreditCard className="w-4 h-4 text-emerald-600" />,
      content: (
        <div className="space-y-3.5">
          <p className="font-semibold text-slate-800">
            BackStory is funded through member credit packages, custom printed book orders, and thoughtfully curated, privacy-first sponsorships:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
            {/* Box A: Credits & Paid Products */}
            <div className="p-4 bg-white border border-[#EFECE7] rounded-2xl shadow-2xs space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-emerald-800 uppercase tracking-wider">
                <CreditCard className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>4.1 Credits &amp; Print Orders</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                BackStory uses dedicated credit balances (<strong>Story Credits</strong>, <strong>Voice Credits</strong>, and <strong>Image Credits</strong>) managed under <strong>Me &rarr; My Credits</strong> to power AI creative tools, alongside pay-as-you-go print orders in Book Studio.
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 text-[11px]">
                <li>Complimentary starter credits may be granted to new members; additional credit packages and printed books are priced transparently prior to Stripe Checkout.</li>
                <li>Credits are non-transferable and have no cash value outside BackStory.</li>
                <li>The BackStory Help Assistant chatbot is free (0 credits).</li>
              </ul>
            </div>

            {/* Box B: Paid Advertising & Sponsorship */}
            <div className="p-4 bg-white border border-[#EFECE7] rounded-2xl shadow-2xs space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-amber-800 uppercase tracking-wider">
                <Megaphone className="w-4 h-4 text-amber-600 shrink-0" />
                <span>4.2 Sponsors &amp; Partner Placements</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                To keep core storytelling tools accessible and continuously improve BackStory, we display clearly labeled sponsor spotlights and partner placements in designated areas of the site.
              </p>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 text-[11px]">
                <li><strong>We NEVER sell your personal data:</strong> Sponsors never receive your identity, memoirs, voice data, or contact details.</li>
                <li>Private stories, drafts, and personal messages are never used to target third-party ads.</li>
                <li>Sponsored placements are always transparently labeled.</li>
              </ul>
            </div>
          </div>

          <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-[11px] text-amber-900 leading-normal">
            <strong>Your Privacy In Advertising:</strong> We never use the private contents of your unpublished personal memoirs, private messages, or intimate health/relationship notes to serve personalized third-party ads.
          </div>
        </div>
      )
    },
    {
      id: 'ownership',
      title: '5. Your Content, Voice & Intellectual Property',
      badge: 'Ownership & AI Consent',
      icon: <ShieldCheck className="w-4 h-4 text-blue-700" />,
      content: (
        <div className="space-y-3">
          <p className="font-semibold text-slate-800 text-sm">
            You retain 100% ownership of the copyright and intellectual property in the stories, reflections, voice recordings, and photographs you create and upload to BackStory.
          </p>
          <p>
            Nothing in these Terms takes away your ownership rights. You are free to share, print, export, or publish your personal stories wherever and whenever you choose.
          </p>
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 text-[11px] text-slate-700">
            <span className="font-bold text-slate-900 font-mono uppercase tracking-wider block">Limited Operating License Granted to BackStory:</span>
            <p>
              Solely to enable us to host, optimize, format, generate digital previews, synthesize AI voice narrations or illustrations you request, display stories and albums to your approved connections, and manufacture and ship physical books, you grant BackStory a non-exclusive, worldwide, royalty-free license to store, process, reproduce, and transmit your content.
            </p>
            <p className="font-semibold text-slate-800">
              This license terminates when your content or account is deleted from our active systems.
            </p>
          </div>
          <div className="p-3.5 bg-indigo-50/70 border border-indigo-200/80 rounded-2xl space-y-1 text-[11px] text-indigo-950">
            <span className="font-bold block font-mono uppercase tracking-wider">Voice Cloning &amp; AI Studio Consent Rules</span>
            <p>
              When using <strong>My Voice Translation</strong>, you represent and warrant that you are recording <strong>your own voice</strong> (or a voice for which you hold explicit, verifiable legal consent). Cloning or impersonating another individual&rsquo;s voice without authorization, or generating deceptive or unlawful AI images or audio, is strictly prohibited and may result in immediate account termination.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'platform-ip',
      title: '6. Website Intellectual Property, Anti-Scraping & Feedback',
      badge: 'Website Assets',
      icon: <Code2 className="w-4 h-4 text-slate-700" />,
      content: (
        <div className="space-y-3.5 text-slate-600">
          <div className="p-3.5 bg-white border border-[#EFECE7] rounded-2xl space-y-2 shadow-2xs">
            <span className="font-bold text-slate-900 text-xs block">BackStory Platform Property vs. User Memoirs</span>
            <p className="text-[11px] leading-relaxed">
              All copyright and rights in the BackStory website design, layout architecture, software code, graphic artwork, prompts, question spark libraries, brand names, and logos belong exclusively to {companyName}. You are granted a limited, personal, revocable license to access and use the website for your own personal storytelling.
            </p>
            <p className="text-[11px] font-semibold text-slate-800">
              You are strictly prohibited from using data mining robots, scraping crawlers, metatagging, framing, or mirroring BackStory website content without our prior written permission.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-[11px]">
            <span className="font-bold text-slate-900 block">Product Suggestions &amp; Feedback:</span>
            <p>
              Any feedback, suggestions, Help Assistant ratings, or feature ideas you provide regarding the BackStory platform may be used by {companyName} to improve the Services without royalty or compensation. <strong>This never applies to your personal memoirs, stories, voice recordings, or photos</strong>, which remain your exclusive property under Section 5.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'printing',
      title: '7. Book Studio Production, Printing, Delivery & Guarantee',
      badge: 'Print Orders',
      icon: <Printer className="w-4 h-4 text-purple-600" />,
      content: (
        <div className="space-y-3">
          <p>
            Because each BackStory printed edition is custom manufactured on demand specifically for you, the following terms govern physical book production and fulfillment:
          </p>
          <div className="space-y-2 text-slate-600">
            <div className="p-3 bg-white border border-[#EFECE7] rounded-xl space-y-1">
              <span className="font-bold text-slate-800 text-xs block">Free PDF Proof Review &amp; Approval</span>
              <p className="text-[11px]">
                Book Studio lets you generate a free digital PDF preview before ordering. You are solely responsible for reviewing your proof — including spelling, chapter order, captions, dates, and photo placement — and verifying your shipping address before completing Stripe Checkout. Once a print order is submitted to production, changes cannot be made to that run.
              </p>
            </div>

            <div className="p-3 bg-white border border-[#EFECE7] rounded-xl space-y-1">
              <span className="font-bold text-slate-800 text-xs block">Transparent Print-on-Demand Pricing</span>
              <p className="text-[11px]">
                Book printing and shipping costs are calculated dynamically in Book Studio based on your exact page count, binding (Library Hardcover or Trade Paperback), paper stock, trim size, quantity, and shipping destination, and are displayed in full prior to payment.
              </p>
            </div>

            <div className="p-3 bg-white border border-[#EFECE7] rounded-xl space-y-1">
              <span className="font-bold text-slate-800 text-xs block">Cancellation &amp; Damaged Print Replacement</span>
              <p className="text-[11px]">
                Because printed books are custom-made to order, print orders cannot be refunded once production has begun. If a printed volume arrives damaged, defective in binding, or with manufacturing faults, contact us at support@realbackstory.com with photos within 14 days of delivery for a free prompt replacement.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'commitments',
      title: '8. Your Commitments & Community Guidelines',
      badge: 'Community Standards',
      icon: <Users className="w-4 h-4 text-amber-600" />,
      content: (
        <div className="space-y-3 text-slate-600">
          <p>
            To protect our community and ensure BackStory remains a secure, authentic home for memories, all users must abide by the following standards:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-slate-700">
            <li><strong>Age Requirement:</strong> You must be at least 13 years old to create an account or use BackStory.</li>
            <li><strong>Accurate Information &amp; Account Security:</strong> Provide accurate information, protect your login credentials and Email MFA codes, and avoid trusting public/shared devices.</li>
            <li><strong>Respect Rights &amp; Privacy:</strong> Do not upload photographs, voice recordings, letters, or sensitive materials of third parties without proper consent or authority.</li>
            <li><strong>Prohibited Material:</strong> Do not publish or message defamatory, obscene, harassing, fraudulent, hateful, or unlawful materials.</li>
            <li><strong>System Integrity:</strong> You must not upload malicious code, attempt prompt injection against AI assistants, conduct automated scraping, or bypass platform access controls.</li>
          </ul>
        </div>
      )
    },
    {
      id: 'legacy',
      title: '9. Legacy Contacts & Memorialization',
      badge: 'Memorialization',
      icon: <HeartHandshake className="w-4 h-4 text-rose-600" />,
      content: (
        <div className="space-y-3">
          <p className="font-semibold text-slate-800">
            Because memoirs and family history are meant to endure for generations, BackStory provides legacy preservation protocols:
          </p>
          <p className="text-slate-600">
            You may designate one or more trusted individuals as your <strong>Legacy Contacts</strong> under <strong>Me &rarr; My Profile &rarr; My Legacy Contacts</strong>. In the event of death or incapacity, your designated Legacy Contact or verified legal representative (presenting appropriate documentation) may request limited administrative assistance to preserve your published stories, finalize print orders, or export archives for family posterity.
          </p>
          <div className="p-3 bg-rose-50/70 border border-rose-200/80 rounded-2xl text-[11px] text-rose-900">
            Unless expressly authorized in writing by the account holder prior to passing, a Legacy Contact cannot modify historical stories or alter existing copyrights.
          </div>
        </div>
      )
    },
    {
      id: 'liability',
      title: '10. Disclaimers, Indemnity & Liability Limits',
      badge: 'Legal Provisions',
      icon: <Scale className="w-4 h-4 text-slate-700" />,
      content: (
        <div className="space-y-3 text-slate-600">
          <p>
            <strong>&quot;As Is&quot; Provision:</strong> We work diligently to provide reliable software, AI studios, and print fulfillment. However, digital services are provided on an &quot;AS IS&quot; and &quot;AS AVAILABLE&quot; basis without warranties of any kind, express or implied.
          </p>
          <p>
            <strong>User Indemnification:</strong> By accessing and using BackStory, you agree to indemnify, defend, and hold harmless {companyName}, its directors, officers, and employees from any claims, actions, liabilities, damages, and legal costs arising from content you publish, stories, photos, or voice recordings you upload, or your breach of these Terms.
          </p>
          <p>
            <strong>Limitation of Liability:</strong> To the fullest extent permitted by law, {companyName} shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or loss of profits or data. Our aggregate liability for any claims arising from the Services shall not exceed the greater of $100 or the total amount paid by you to {companyName} in the preceding 12 months.
          </p>
          <p>
            <strong>Governing Law &amp; Jurisdiction:</strong> These Terms are governed by and construed in accordance with applicable laws without regard to conflict of law principles. Any dispute arising under these Terms shall be resolved in competent courts as specified in our dispute resolution protocol.
          </p>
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
            aria-label="Terms of Service"
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.2 }}
            className="relative w-full max-w-3xl bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl shadow-2xl z-10 overflow-hidden flex flex-col max-h-[92dvh]"
          >
            {/* Top Accent Gradient Line */}
            <div className="h-1.5 bg-gradient-to-r from-blue-600 via-indigo-500 to-amber-500 w-full shrink-0" />

            {/* Modal Header */}
            <div className="p-4 sm:p-6 pb-4 border-b border-[#EFECE7] flex items-center justify-between bg-gradient-to-r from-blue-50/40 via-amber-50/20 to-purple-50/20 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-blue-700 flex items-center justify-center text-white shadow-xs shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                    <span>Terms of Service</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-blue-100/70 text-blue-800 rounded-full font-bold">
                      v2026.3
                    </span>
                  </h2>
                  <p className="font-serif text-xs text-slate-500">
                    Effective: December 2026 &bull; Storytelling, AI Studios, Social Connections &amp; Book Studio
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Terms of Service"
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
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${activeTab === 'all'
                    ? 'bg-blue-600 text-white shadow-2xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  All Sections
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('social')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${activeTab === 'social'
                    ? 'bg-blue-600 text-white shadow-2xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  Social &amp; Messaging
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('funding')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${activeTab === 'funding'
                    ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  Credits &amp; Ads
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ownership')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${activeTab === 'ownership'
                    ? 'bg-blue-700 text-white shadow-2xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  Content &amp; Voice IP
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('platform-ip')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${activeTab === 'platform-ip'
                    ? 'bg-slate-800 text-white shadow-2xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  Website Assets
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('printing')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${activeTab === 'printing'
                    ? 'bg-purple-600 text-white shadow-2xs font-bold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  Book Printing
                </button>
              </div>

              {/* Search Field */}
              <div className="relative min-w-[180px] sm:w-56 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter topics..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Modal Body / Scrollable Content */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-6 text-slate-700 text-xs font-serif leading-relaxed">
              {filteredSections.length === 0 ? (
                <div className="p-8 text-center text-slate-500 space-y-2">
                  <p className="font-semibold text-slate-700">No terms match your search.</p>
                  <button
                    type="button"
                    onClick={() => { setSearchQuery(''); setActiveTab('all'); }}
                    className="text-xs text-blue-600 font-bold hover:underline cursor-pointer"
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
              <div className="p-4 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 border border-blue-100 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-900 text-xs font-serif">Have questions regarding our Terms or Community Guidelines?</span>
                  <p className="text-[11px] text-slate-600 font-sans">
                    Our community trust and legal team is here to assist you at support@realbackstory.com.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
                >
                  I Understand &amp; Agree
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 px-6 border-t border-[#EFECE7] bg-slate-50 flex items-center justify-between text-[11px] text-slate-500 font-sans shrink-0">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{companyName} &bull; Community &amp; Trust Assured</span>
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
      <AdminComponentTag name="termsModelPanel" />
    </AnimatePresence>
  );
}

export { TermsModelPanel, TermsModelPanel as termsModelPanel, TermsModelPanel as SbTermsModal };
