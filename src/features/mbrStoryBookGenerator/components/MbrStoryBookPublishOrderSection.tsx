/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Printer,
  Package,
  Truck,
  CheckCircle,
  AlertCircle,
  Loader2,
  Download,
  FileCheck,
  ShieldCheck,
  MapPin,
  CreditCard,
  ExternalLink,
  RefreshCw,
  ChevronRight,
  BookOpen,
  Info,
  Gift,
} from 'lucide-react';
import {
  taskApi,
  eventApi,
  mediaApi,
  MbrStoryBook,
  MbrStoryBookOrder,
  LuluCostQuoteResponse,
  AddressValidationResponse,
} from '@/src/services/api';
import { analytics } from '@/src/services/analytics';
import { useMemberCredits } from '@/src/services/creditBalanceService';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';
import ExhaustedCreditsModal from '@/src/components/ExhaustedCreditsModal';
import { StoryBookCheckoutModal } from './StoryBookCheckoutModal';
import {
  StoryBookChapterInput,
  TRIM_SPECS,
} from '../utils/bookStudioConstants';
import type { BookInfoCardPanelData, InfoCardPlacement } from '../utils/bookInfoCardUtils';

export interface MbrStoryBookPublishOrderSectionProps {
  bookConfig: Partial<MbrStoryBook>;
  includedChapters: StoryBookChapterInput[];
  infoCardPanels?: BookInfoCardPanelData[];
  infoCardPlacement?: InfoCardPlacement;
  pageCount: number;
  isSandbox: boolean;
  mbrId?: string;
  onSwitchToStudioTab: () => void;
  onSwitchToOrdersTab?: () => void;
  onSaveBook: () => Promise<any>;
}

export function MbrStoryBookPublishOrderSection({
  bookConfig,
  includedChapters,
  infoCardPanels = [],
  infoCardPlacement = 'topic_end',
  pageCount,
  isSandbox,
  mbrId,
  onSwitchToStudioTab,
  onSwitchToOrdersTab,
  onSaveBook,
}: MbrStoryBookPublishOrderSectionProps) {
  // Format & Binding Options
  const [bindingType, setBindingType] = useState<'HARDCOVER' | 'PAPERBACK'>('HARDCOVER');
  const [paperType, setPaperType] = useState<'CREAM_60' | 'WHITE_80'>('WHITE_80');
  const [coverFinish, setCoverFinish] = useState<'MATTE' | 'GLOSS'>('MATTE');
  const [quantity, setQuantity] = useState<number>(1);
  const [shippingLevel, setShippingLevel] = useState<'MAIL' | 'PRIORITY_MAIL' | 'GROUND' | 'EXPEDITED'>('MAIL');

  // Shipping Address Form
  const [address, setAddress] = useState({
    recipientName: bookConfig.bookAuthorDisplayName || '',
    street1: '',
    street2: '',
    city: '',
    stateCode: '',
    postcode: '',
    countryCode: 'US',
    phoneNumber: '',
  });

  // Address Validation State
  const [validatingAddress, setValidatingAddress] = useState<boolean>(false);
  const [addressValidation, setAddressValidation] = useState<AddressValidationResponse | null>(null);
  const [addressModalOpen, setAddressModalOpen] = useState<boolean>(false);
  const [addressOverrideConfirmed, setAddressOverrideConfirmed] = useState<boolean>(false);

  // Quote & Calculation State
  const [calculatingQuote, setCalculatingQuote] = useState<boolean>(false);
  const [quote, setQuote] = useState<LuluCostQuoteResponse | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const updateAddressField = (patch: Partial<typeof address>) => {
    setAddress((prev) => ({ ...prev, ...patch }));
    setAddressValidation(null);
    setAddressModalOpen(false);
    setAddressOverrideConfirmed(false);
    setQuote(null);
  };

  // Digital Proof & Submission State
  const [proofApproved, setProofApproved] = useState<boolean>(false);
  const [placingOrder, setPlacingOrder] = useState<boolean>(false);
  const [checkoutStatusText, setCheckoutStatusText] = useState<string>('Preparing Checkout...');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState<boolean>(false);
  const [checkoutClientSecret, setCheckoutClientSecret] = useState<string | null>(null);
  const [checkoutSessionId, setCheckoutSessionId] = useState<string | null>(null);
  const [freeBookCredits, setFreeBookCredits] = useState<number>(0);

  // Load member's Free Printed Book Order Credit balance (from redeemed Gift Bundles)
  useEffect(() => {
    let cancelled = false;
    const targetMbr = mbrId || bookConfig.mbrId;
    if (!targetMbr) return;
    if (isSandbox) {
      try {
        const raw = sessionStorage.getItem('sb_sandbox_free_book_credits');
        if (!cancelled && raw) setFreeBookCredits(Math.max(0, parseInt(raw, 10) || 0));
      } catch {}
      return;
    }
    taskApi
      .getMemberAccount(targetMbr)
      .then((acct) => {
        if (!cancelled && acct) {
          setFreeBookCredits(acct.mbrAcctBookOrderCreditBalance || 0);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mbrId, bookConfig.mbrId, isSandbox]);

  const isExpressShipping = shippingLevel === 'EXPEDITED' || shippingLevel === 'PRIORITY_MAIL';
  const canUseFreeBookCredit = freeBookCredits >= 1 && quantity === 1 && !isExpressShipping;
  const [orderSuccessMessage, setOrderSuccessMessage] = useState<string | null>(null);
  const [downloadingInterior, setDownloadingInterior] = useState<boolean>(false);
  const [downloadingCover, setDownloadingCover] = useState<boolean>(false);
  const { isExhausted: hasExhaustedCredits } = useMemberCredits(mbrId);
  const [showExhaustedCreditsModal, setShowExhaustedCreditsModal] = useState<boolean>(false);

  const trimCode = bookConfig.bookTrimSizeCd || 'TRADE_6X9';
  const trim = TRIM_SPECS[trimCode] || TRIM_SPECS.TRADE_6X9;

  // Lulu physical manufacturing strictly requires interior blocks to have an even page count
  const evenPageCount = pageCount % 2 !== 0 ? pageCount + 1 : Math.max(pageCount, 4);

  // Resolve verified Lulu Direct POD Package SKU (Standard Full-Color Process)
  const resolvedPodPackageId = useMemo(() => {
    let size = '0600X0900';
    if (trimCode.includes('85X11') || trimCode.includes('LETTER')) {
      size = '0850X1100';
    } else if (trimCode.includes('614X921') || trimCode.includes('ROYAL')) {
      size = '0614X0921';
    } else if (trimCode.includes('55X85') || trimCode.includes('DIGEST')) {
      size = '0550X0850';
    }

    const ink = 'FC';
    const bind = bindingType === 'HARDCOVER' ? 'CW' : 'PB';
    const finishCode = coverFinish === 'GLOSS' ? 'GXX' : 'MXX';
    const paperCode = paperType === 'WHITE_80' ? '080CW444' : '060UW444';

    return `${size}${ink}STD${bind}${paperCode}${finishCode}`;
  }, [trimCode, bindingType, coverFinish, paperType]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, []);

  // Validate Shipping Address via Google Maps Address Validation API (USPS CASS/DPV)
  const validateAddressForQuote = async (): Promise<AddressValidationResponse | null> => {
    setValidatingAddress(true);
    try {
      let res: AddressValidationResponse;
      if (isSandbox) {
        await new Promise((r) => setTimeout(r, 350));
        const st = address.stateCode.trim().toUpperCase();
        const zip = address.postcode.trim();
        const validZip = address.countryCode !== 'US' || /^\d{5}(-\d{4})?$/.test(zip);
        const stdStreet = address.street1.trim().replace(/\bStreet\b/i, 'St').replace(/\bAvenue\b/i, 'Ave').replace(/\bLane\b/i, 'Ln');
        const changed = stdStreet !== address.street1.trim() || st !== address.stateCode;
        res = {
          status: !validZip ? 'UNVERIFIED' : changed ? 'CORRECTED' : 'VERIFIED',
          isDeliverable: validZip,
          standardizedAddress: {
            street1: stdStreet,
            street2: address.street2.trim() || null,
            city: address.city.trim(),
            stateCode: st,
            postcode: zip,
            countryCode: address.countryCode || 'US',
            formattedAddress: `${stdStreet}, ${address.city.trim()}, ${st} ${zip}`,
          },
          changes: changed ? [`Standardized street/state format: '${stdStreet}, ${st}'`] : [],
          warnings: !validZip ? ['Postal code does not match standard US 5-digit or ZIP+4 format.'] : [],
          unconfirmedComponents: !validZip ? ['postal_code'] : [],
          provider: 'sandbox',
        };
      } else {
        res = await taskApi.validateShippingAddress({
          street1: address.street1.trim(),
          street2: address.street2.trim() || null,
          city: address.city.trim(),
          stateCode: address.stateCode.trim().toUpperCase(),
          postcode: address.postcode.trim(),
          countryCode: address.countryCode || 'US',
        });
      }
      setAddressValidation(res);
      return res;
    } catch (err: any) {
      console.error('Error validating shipping address:', err);
      // Graceful degradation: allow quote calculation if validation service is temporarily unreachable
      return null;
    } finally {
      setValidatingAddress(false);
    }
  };

  // Core Lulu quote fetcher given a resolved shipping address
  const fetchLuluQuote = async (targetAddress: typeof address) => {
    const minRequiredPages = bindingType === 'HARDCOVER' ? 24 : 32;
    const bindingLabel = bindingType === 'HARDCOVER' ? 'Hardcover' : 'Paperback';
    if (evenPageCount < minRequiredPages) {
      setQuote(null);
      setQuoteError(
        `You don't have enough content yet to generate a printed ${bindingLabel} book (${minRequiredPages} pages minimum; your book is currently ~${evenPageCount} pages). Please publish more stories on your Author page and include them in your book.`
      );
      return;
    }

    setCalculatingQuote(true);
    setQuoteError(null);
    try {
      if (isSandbox) {
        await new Promise((r) => setTimeout(r, 600));
        const unit = (bindingType === 'HARDCOVER' ? 8.5 : 3.8) + 4.5;
        const ship = shippingLevel === 'EXPEDITED' ? 14.5 : shippingLevel === 'GROUND' ? 8.25 : 5.69;
        const fulfill = 0.75;
        const tax = Math.round((unit * quantity + ship + fulfill) * 0.0725 * 100) / 100;
        const luluTotal = Math.round((unit * quantity + ship + fulfill + tax) * 100) / 100;
        const upsell = 25.0;
        const printBindingRetail = Math.round((unit * quantity + upsell) * 100) / 100;
        const total = Math.round((luluTotal + upsell) * 100) / 100;

        setQuote({
          unitCost: unit,
          shippingCost: ship,
          fulfillmentCost: fulfill,
          taxCost: tax,
          luluTotalCost: luluTotal,
          upsellAmount: upsell,
          printBindingRetailCost: printBindingRetail,
          totalCost: total,
          currency: 'USD',
          warnings: [],
        });
      } else {
        const res = await taskApi.calculateLuluCostQuote({
          pageCount: evenPageCount,
          podPackageId: resolvedPodPackageId,
          quantity,
          shippingLevel,
          recipientName: targetAddress.recipientName || 'Valued Member',
          street1: targetAddress.street1,
          street2: targetAddress.street2 || undefined,
          city: targetAddress.city,
          stateCode: targetAddress.stateCode,
          postcode: targetAddress.postcode,
          countryCode: targetAddress.countryCode || 'US',
          phoneNumber: targetAddress.phoneNumber || undefined,
        });
        setQuote(res);
      }
    } catch (err: any) {
      console.error('Error fetching Lulu quote:', err);
      const rawMsg = String(err?.message || '');
      if (/page_count/i.test(rawMsg) && /range/i.test(rawMsg)) {
        if (evenPageCount > 800) {
          setQuoteError(
            'Your book currently exceeds the 800-page maximum for a single printed volume. Please exclude a few stories or split your memoir into two volumes.'
          );
        } else {
          setQuoteError(
            `You don't have enough content yet to generate a printed ${bindingLabel} book (${minRequiredPages} pages minimum). Please publish more stories on your Author page and include them in your book.`
          );
        }
      } else {
        setQuoteError(rawMsg || 'Unable to fetch shipping quote. Please verify your address.');
      }
    } finally {
      setCalculatingQuote(false);
    }
  };

  // Dialog action: accept standardized address & immediately fetch quote
  const handleConfirmStandardizedAndQuote = async () => {
    if (!addressValidation?.standardizedAddress) return;
    const std = addressValidation.standardizedAddress;
    const updatedAddress = {
      ...address,
      street1: std.street1,
      street2: std.street2 || '',
      city: std.city,
      stateCode: std.stateCode,
      postcode: std.postcode,
      countryCode: std.countryCode || address.countryCode,
    };
    setAddress(updatedAddress);
    setAddressValidation({
      ...addressValidation,
      status: 'VERIFIED',
      isDeliverable: true,
      changes: [],
    });
    setAddressOverrideConfirmed(false);
    setAddressModalOpen(false);
    await fetchLuluQuote(updatedAddress);
  };

  // Dialog action: keep entered address & immediately fetch quote
  const handleKeepEnteredAndQuote = async () => {
    setAddressOverrideConfirmed(true);
    setAddressModalOpen(false);
    await fetchLuluQuote(address);
  };

  // Request Live Cost Quote from Lulu (auto-validates address first!)
  const handleCalculateQuote = async () => {
    if (!address.street1.trim() || !address.city.trim() || !address.stateCode.trim() || !address.postcode.trim()) {
      setQuoteError('Please provide a complete shipping address (Street, City, State, and Postal Code).');
      return;
    }

    setQuoteError(null);

    // Automatically validate address if not yet verified/confirmed since last edit
    if (!addressValidation && !addressOverrideConfirmed) {
      const validationRes = await validateAddressForQuote();
      if (validationRes && validationRes.status !== 'VERIFIED') {
        setAddressModalOpen(true);
        return;
      }
      if (validationRes?.status === 'VERIFIED' && validationRes.standardizedAddress) {
        const std = validationRes.standardizedAddress;
        const verifiedAddr = {
          ...address,
          street1: std.street1,
          street2: std.street2 || address.street2,
          city: std.city,
          stateCode: std.stateCode,
          postcode: std.postcode,
          countryCode: std.countryCode || address.countryCode,
        };
        setAddress(verifiedAddr);
        await fetchLuluQuote(verifiedAddr);
        return;
      }
    } else if (
      addressValidation &&
      addressValidation.status !== 'VERIFIED' &&
      !addressOverrideConfirmed
    ) {
      setAddressModalOpen(true);
      return;
    }

    await fetchLuluQuote(address);
  };

  // Sandbox simulated Stripe payment completion
  const handleSandboxConfirmPayment = async () => {
    if (!quote) return;
    await new Promise((r) => setTimeout(r, 500));
    const luluTotal = quote.luluTotalCost ?? Math.max(0, quote.totalCost - (quote.upsellAmount ?? 25));
    const upsell = quote.upsellAmount ?? 25.0;
    const mockJobId = `LULU-${Math.floor(100000 + Math.random() * 900000)}`;
    const created: MbrStoryBookOrder = {
      orderId: `ord-mock-${Date.now()}`,
      mbrId: mbrId || '00000000-0000-0000-0000-000000000001',
      bookId: bookConfig.bookId || '00000000-0000-0000-0000-000000000002',
      orderStatusCd: 'IN_PRODUCTION',
      paymentStatusCd: 'PAID',
      paidAt: new Date().toISOString(),
      podPackageId: resolvedPodPackageId,
      bindingTypeCd: bindingType,
      coverFinishCd: coverFinish,
      paperTypeCd: paperType,
      quantity,
      pageCount: evenPageCount,
      unitCost: quote.unitCost,
      shippingCost: quote.shippingCost,
      luluFulfillmentCost: quote.fulfillmentCost,
      taxCost: quote.taxCost,
      luluTotalCost: luluTotal,
      upsellAmount: upsell,
      totalCost: quote.totalCost,
      currency: quote.currency || 'USD',
      shippingLevel,
      recipientName: address.recipientName || 'Valued Member',
      street1: address.street1,
      street2: address.street2 || null,
      city: address.city,
      stateCode: address.stateCode,
      postcode: address.postcode,
      countryCode: address.countryCode || 'US',
      phoneNumber: address.phoneNumber || null,
      luluPrintJobId: mockJobId,
      carrierName: shippingLevel === 'EXPEDITED' ? 'FedEx Priority' : 'USPS Tracked Mail',
      trackingNumber: `9400${Math.floor(1000000000000000 + Math.random() * 9000000000000000)}`,
      orderCreatedAt: new Date().toISOString(),
      orderUpdatedAt: new Date().toISOString(),
    };

    const existingRaw = sessionStorage.getItem('sb_mock_storybook_orders');
    const existingList: MbrStoryBookOrder[] = existingRaw ? JSON.parse(existingRaw) : [];
    const updatedList = [created, ...existingList];
    sessionStorage.setItem('sb_mock_storybook_orders', JSON.stringify(updatedList));

    eventApi.logEvent({
      eventSiteCd: 'SB',
      eventActorId: mbrId || bookConfig.mbrId || undefined,
      eventActorTypeCd: 'MBR',
      eventCd: 'STORYBOOK_PRINT_ORDER_PLACE',
      eventDetail: `Member placed storybook physical print order for '${bookConfig.bookTitle || 'My Life Stories'}' (${quantity} ${quantity === 1 ? 'copy' : 'copies'}, ${bindingType}, Job #${mockJobId})`,
      eventTagValue: {
        orderId: created.orderId,
        bookId: bookConfig.bookId,
        bookTitle: bookConfig.bookTitle,
        luluPrintJobId: mockJobId,
        bindingTypeCd: bindingType,
        podPackageId: resolvedPodPackageId,
        quantity,
        pageCount: evenPageCount,
        luluTotalCost: luluTotal,
        upsellAmount: upsell,
        totalCost: quote.totalCost,
        currency: quote.currency || 'USD',
        shippingLevel,
        isSandbox: true,
      },
    }).catch((err) => console.warn('Could not log print order event:', err));

    analytics.purchase({
      orderId: created.orderId,
      totalCost: quote.totalCost,
      currency: quote.currency || 'USD',
      quantity,
      bindingType,
      bookTitle: bookConfig.bookTitle,
      bookId: bookConfig.bookId,
      shippingLevel,
    });

    setOrderSuccessMessage(
      `Payment confirmed! Your print order has been submitted under Job #${mockJobId}. Production begins immediately.`
    );
  };

  // Callback after Live Stripe Embedded Checkout completes & backend verifies payment + submits to Lulu
  const handleLivePaymentVerified = async (result: any) => {
    if (quote) {
      analytics.purchase({
        orderId: result?.orderId || checkoutSessionId || 'storybook-order',
        totalCost: result?.totalCost ?? quote.totalCost,
        currency: result?.currency || quote.currency || 'USD',
        quantity,
        bindingType,
        bookTitle: bookConfig.bookTitle,
        bookId: bookConfig.bookId,
        shippingLevel,
      });
    }
    if (result?.luluPrintJobId) {
      setOrderSuccessMessage(
        `Payment confirmed! Your book has been submitted for printing under Job #${result.luluPrintJobId}. Production begins immediately.`
      );
    } else if (result?.status === 'paid_fulfillment_error') {
      setOrderSuccessMessage(
        `Your Stripe payment succeeded, and our support team has been alerted to complete your print submission. Order ID: ${result.orderId}`
      );
    } else {
      setOrderSuccessMessage('Payment confirmed! Your print order has been queued for production.');
    }
  };

  // Place Physical Print Order (Prepares PDFs -> Opens Stripe Checkout Modal)
  const handlePlaceOrder = async () => {
    if (!proofApproved) {
      alert('Please check the proof approval box before placing your print order.');
      return;
    }
    if (!quote) {
      alert('Please calculate a shipping and print quote first.');
      return;
    }

    setPlacingOrder(true);
    setOrderSuccessMessage(null);
    setCheckoutError(null);

    try {
      setCheckoutStatusText('Saving book configuration...');
      const savedBook = await onSaveBook();
      const targetBookId = savedBook?.bookId || bookConfig.bookId;
      const targetMbrId = mbrId || bookConfig.mbrId;

      if (isSandbox) {
        if (canUseFreeBookCredit) {
          await handleSandboxConfirmPayment();
          setFreeBookCredits((prev) => Math.max(0, prev - 1));
          return;
        }
        setCheckoutClientSecret(null);
        setCheckoutSessionId(null);
        setCheckoutModalOpen(true);
        return;
      }

      if (!targetMbrId || !targetBookId) {
        throw new Error('Please save your book before proceeding to payment.');
      }

      // 1. Generate print-ready Interior & Cover Spread PDFs as Blobs
      setCheckoutStatusText('Generating print-ready PDFs...');
      const { generateStoryBookPdf, generateStoryBookCoverSpread } = await import(
        '../utils/generateStoryBookPdf'
      );
      const [interiorBlob, coverBlob] = await Promise.all([
        generateStoryBookPdf({
          book: bookConfig,
          chapters: includedChapters,
          infoCardPanels,
          infoCardPlacement,
          mode: 'pod-interior',
          returnBlob: true,
        }),
        generateStoryBookCoverSpread({
          book: bookConfig,
          pageCount: evenPageCount,
          bindingType,
          returnBlob: true,
        }),
      ]);

      if (!(interiorBlob instanceof Blob) || !(coverBlob instanceof Blob)) {
        throw new Error('Failed to generate print-ready PDF files.');
      }

      // 2. Upload both PDFs to GCS via sb-api-media under member namespace
      setCheckoutStatusText('Uploading print files securely...');
      const ts = Date.now();
      const interiorPath = `members/${targetMbrId}/books/${targetBookId}/interior_${ts}.pdf`;
      const coverPath = `members/${targetMbrId}/books/${targetBookId}/cover_${ts}.pdf`;

      await Promise.all([
        mediaApi.uploadMedia(interiorBlob, interiorPath, 'application/pdf'),
        mediaApi.uploadMedia(coverBlob, coverPath, 'application/pdf'),
      ]);

      // 3. Request 7-day signed URLs (10080 min) so Lulu Direct can fetch the PDFs reliably
      const [interiorSigned, coverSigned] = await Promise.all([
        mediaApi.getSignedUrl(interiorPath, 'GET', 10080),
        mediaApi.getSignedUrl(coverPath, 'GET', 10080),
      ]);

      // 4. Either redeem Free Gift Book Credit directly to Lulu (skipping Stripe) OR open Stripe Checkout
      if (canUseFreeBookCredit) {
        setCheckoutStatusText('Redeeming Free Book Credit & submitting to Lulu...');
        const freeOrder = await taskApi.redeemFreeStoryBookOrder({
          mbrId: targetMbrId,
          bookId: targetBookId,
          bookTitle: bookConfig.bookTitle || 'StoryBook Keepsake',
          podPackageId: resolvedPodPackageId,
          bindingTypeCd: bindingType,
          coverFinishCd: coverFinish,
          paperTypeCd: paperType,
          quantity: 1,
          pageCount: evenPageCount,
          shippingLevel,
          recipientName: address.recipientName || 'Valued Member',
          street1: address.street1,
          street2: address.street2 || null,
          city: address.city,
          stateCode: address.stateCode,
          postcode: address.postcode,
          countryCode: address.countryCode || 'US',
          phoneNumber: address.phoneNumber || null,
          interiorPdfUrl: interiorSigned.signed_url,
          coverPdfUrl: coverSigned.signed_url,
          uiMode: 'embedded_page',
        });

        setFreeBookCredits((prev) => Math.max(0, prev - 1));
        setOrderSuccessMessage(
          freeOrder.luluPrintJobId
            ? `Free Gift Book Order placed! Your book has been submitted directly to Lulu under Job #${freeOrder.luluPrintJobId}. Production begins immediately.`
            : `Free Gift Book Order placed! Your book has been queued for Lulu printing (Order #${freeOrder.orderId}).`
        );
        return;
      }

      setCheckoutStatusText('Opening secure Stripe checkout...');
      const session = await taskApi.createStoryBookCheckoutSession({
        mbrId: targetMbrId,
        bookId: targetBookId,
        bookTitle: bookConfig.bookTitle || 'StoryBook Keepsake',
        podPackageId: resolvedPodPackageId,
        bindingTypeCd: bindingType,
        coverFinishCd: coverFinish,
        paperTypeCd: paperType,
        quantity,
        pageCount: evenPageCount,
        shippingLevel,
        recipientName: address.recipientName || 'Valued Member',
        street1: address.street1,
        street2: address.street2 || null,
        city: address.city,
        stateCode: address.stateCode,
        postcode: address.postcode,
        countryCode: address.countryCode || 'US',
        phoneNumber: address.phoneNumber || null,
        interiorPdfUrl: interiorSigned.signed_url,
        coverPdfUrl: coverSigned.signed_url,
        uiMode: 'embedded_page',
      });

      if (!session.clientSecret) {
        throw new Error('Stripe checkout session did not return a client secret.');
      }

      setCheckoutClientSecret(session.clientSecret);
      setCheckoutSessionId(session.sessionId);
      setCheckoutModalOpen(true);
    } catch (err: any) {
      console.error('Error initiating StoryBook Stripe checkout:', err);
      setCheckoutError(err?.message || 'Unable to start checkout. Please try again or contact support.');
    } finally {
      setPlacingOrder(false);
    }
  };

  // Download Print Proofs
  const handleDownloadInterior = async () => {
    if (hasExhaustedCredits) {
      setShowExhaustedCreditsModal(true);
      return;
    }
    setDownloadingInterior(true);
    try {
      const { generateStoryBookPdf } = await import('../utils/generateStoryBookPdf');
      await generateStoryBookPdf({
        book: bookConfig,
        chapters: includedChapters,
        infoCardPanels,
        infoCardPlacement,
        mode: 'pod-interior',
      });

      eventApi.logEvent({
        eventSiteCd: 'SB',
        eventActorId: mbrId || bookConfig.mbrId || undefined,
        eventActorTypeCd: 'MBR',
        eventCd: 'STORYBOOK_PDF_PROOF_INTERIOR_GENERATE',
        eventDetail: `Member downloaded POD interior proof PDF for storybook '${bookConfig.bookTitle || 'My Life Stories'}' (${includedChapters.length} chapters, ${trim.label})`,
        eventTagValue: {
          bookId: bookConfig.bookId,
          bookTitle: bookConfig.bookTitle,
          mode: 'pod-interior',
          pageCount: evenPageCount,
          trimSizeCd: trimCode,
          isSandbox,
        },
      }).catch((err) => console.warn('Could not log interior proof event:', err));

      analytics.storybookPdf({
        bookTitle: bookConfig.bookTitle,
        bookId: bookConfig.bookId,
        mode: 'pod-interior',
        trimSize: trimCode,
        chaptersCount: includedChapters.length,
        estimatedPages: evenPageCount,
      });
    } catch (err) {
      console.error('Error downloading POD interior:', err);
    } finally {
      setDownloadingInterior(false);
    }
  };

  const handleDownloadCoverSpread = async () => {
    if (hasExhaustedCredits) {
      setShowExhaustedCreditsModal(true);
      return;
    }
    setDownloadingCover(true);
    try {
      const { generateStoryBookCoverSpread } = await import('../utils/generateStoryBookPdf');
      await generateStoryBookCoverSpread({
        book: bookConfig,
        pageCount: evenPageCount,
        bindingType,
      });

      eventApi.logEvent({
        eventSiteCd: 'SB',
        eventActorId: mbrId || bookConfig.mbrId || undefined,
        eventActorTypeCd: 'MBR',
        eventCd: 'STORYBOOK_PDF_PROOF_COVER_GENERATE',
        eventDetail: `Member downloaded Lulu wrap cover spread proof PDF for storybook '${bookConfig.bookTitle || 'My Life Stories'}' (${bindingType}, ${trim.label})`,
        eventTagValue: {
          bookId: bookConfig.bookId,
          bookTitle: bookConfig.bookTitle,
          mode: 'cover-spread',
          bindingType,
          pageCount: evenPageCount,
          trimSizeCd: trimCode,
          isSandbox,
        },
      }).catch((err) => console.warn('Could not log cover proof event:', err));

      analytics.storybookPdf({
        bookTitle: bookConfig.bookTitle,
        bookId: bookConfig.bookId,
        mode: 'cover-spread',
        trimSize: trimCode,
        chaptersCount: includedChapters.length,
        estimatedPages: evenPageCount,
      });
    } catch (err) {
      console.error('Error downloading cover wrap spread:', err);
    } finally {
      setDownloadingCover(false);
    }
  };

  return (
    <div className="space-y-8">
      {orderSuccessMessage && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-serif font-bold text-emerald-900">Order Placed Successfully!</h4>
              <p className="text-xs font-serif text-emerald-800 leading-relaxed">{orderSuccessMessage}</p>
            </div>
          </div>
          {onSwitchToOrdersTab && (
            <button
              type="button"
              onClick={onSwitchToOrdersTab}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-serif font-bold shrink-0 cursor-pointer"
            >
              View Order Status &amp; Tracking
            </button>
          )}
        </div>
      )}

      {/* Main 4-Step Order Form */}
      <div className="space-y-6">
        {/* STEP 1: Format & Binding */}
        <div className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-[#EFECE7] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-800 text-white text-xs font-serif font-bold flex items-center justify-center">
                  1
                </span>
                <h3 className="text-base font-serif font-bold text-slate-800">Binding & Paper Specifications</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSwitchToStudioTab();
                  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                }}
                className="text-xs font-serif text-amber-800 hover:text-amber-900 underline flex items-center gap-1 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Edit Book Content</span>
              </button>
            </div>

            {/* Binding Type Selector */}
            <div className="space-y-2">
              <label className="text-xs font-serif font-bold text-slate-700">Cover & Binding Style</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setBindingType('HARDCOVER')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    bindingType === 'HARDCOVER'
                      ? 'border-amber-700 bg-amber-50/50 shadow-2xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif font-bold text-slate-800">Library Hardcover</span>
                    {bindingType === 'HARDCOVER' && <CheckCircle className="w-4 h-4 text-amber-700" />}
                  </div>
                  <p className="text-[11px] font-serif text-slate-500 mt-1">
                    Sturdy casebound board with linen texture & printed cover wrap. Built for generations.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setBindingType('PAPERBACK')}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    bindingType === 'PAPERBACK'
                      ? 'border-amber-700 bg-amber-50/50 shadow-2xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-serif font-bold text-slate-800">Trade Paperback</span>
                    {bindingType === 'PAPERBACK' && <CheckCircle className="w-4 h-4 text-amber-700" />}
                  </div>
                  <p className="text-[11px] font-serif text-slate-500 mt-1">
                    Lightweight perfect-bound bookstore paperback. Ideal for casual family copies.
                  </p>
                </button>
              </div>
            </div>

            {/* Standard Full-Color Process Banner */}
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center shrink-0 text-amber-800 mt-0.5">
                <CheckCircle className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-serif font-bold text-amber-950">Standard Full-Color Process</h4>
                  <span className="px-2 py-0.5 bg-amber-200/70 text-amber-900 rounded-md text-[10px] font-serif font-semibold">
                    Always Included
                  </span>
                </div>
                <p className="text-[11px] font-serif text-amber-900/85 leading-relaxed">
                  Every heirloom storybook is printed in vibrant 4-color CMYK photographic process so all family photos, archival scans, chapter dividers, and portrait medallions are reproduced in true-to-life full color.
                </p>
              </div>
            </div>

            {/* Paper Stock & Finish Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-serif font-bold text-slate-700">Interior Paper Stock</label>
                <select
                  value={paperType}
                  onChange={(e) => setPaperType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                >
                  <option value="CREAM_60">60# Uncoated Warm Cream (Literary Memoir)</option>
                  <option value="WHITE_80">80# Coated Silk White (Vibrant Photographs)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-serif font-bold text-slate-700">Cover Finish</label>
                <select
                  value={coverFinish}
                  onChange={(e) => setCoverFinish(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                >
                  <option value="MATTE">Velvet Soft-Touch Matte (Glare-Free)</option>
                  <option value="GLOSS">Lustre Gloss (High Sheen)</option>
                </select>
              </div>
            </div>

            {/* Quantity */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
              <div>
                <label className="text-xs font-serif font-bold text-slate-700">Number of Copies</label>
                <p className="text-[11px] font-serif text-slate-500">Order copies for children, siblings, or archives</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {[1, 2, 3, 5, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQuantity(num)}
                    className={`w-9 h-9 rounded-xl text-xs font-serif font-bold transition-all cursor-pointer ${
                      quantity === num
                        ? 'bg-amber-800 text-white shadow-2xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {num}
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={quantity}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed)) {
                      setQuantity(Math.max(1, Math.min(100, parsed)));
                    }
                  }}
                  aria-label="Custom number of copies"
                  className="w-16 h-9 px-2 rounded-xl border border-slate-300 bg-white text-center text-xs font-serif font-bold text-slate-800"
                />
              </div>
            </div>
          </div>

          {/* STEP 2: Shipping Destination Address */}
          <div className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFECE7] pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-800 text-white text-xs font-serif font-bold flex items-center justify-center">
                  2
                </span>
                <h3 className="text-base font-serif font-bold text-slate-800">Shipping Destination</h3>
              </div>
              {addressValidation?.status === 'VERIFIED' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-sans font-bold">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{addressValidation.dpvConfirmation === 'Y' ? 'USPS Verified' : 'Address Verified'}</span>
                </span>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-serif font-semibold text-slate-700">Recipient Full Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Eleanor Grace Ross"
                  value={address.recipientName}
                  onChange={(e) => setAddress({ ...address, recipientName: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-serif font-semibold text-slate-700">Street Address *</label>
                <input
                  type="text"
                  placeholder="123 Meadow Lane"
                  value={address.street1}
                  onChange={(e) => updateAddressField({ street1: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-serif font-semibold text-slate-700">Apartment, Suite, Unit</label>
                <input
                  type="text"
                  placeholder="Apt 4B (Optional)"
                  value={address.street2}
                  onChange={(e) => updateAddressField({ street2: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs font-serif font-semibold text-slate-700">City *</label>
                  <input
                    type="text"
                    placeholder="Asheville"
                    value={address.city}
                    onChange={(e) => updateAddressField({ city: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-serif font-semibold text-slate-700">State / Region *</label>
                  <input
                    type="text"
                    placeholder="NC"
                    value={address.stateCode}
                    onChange={(e) => updateAddressField({ stateCode: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 mt-1 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-serif font-semibold text-slate-700">Postal Code *</label>
                  <input
                    type="text"
                    placeholder="28801"
                    value={address.postcode}
                    onChange={(e) => updateAddressField({ postcode: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-serif font-semibold text-slate-700">Country *</label>
                  <select
                    value={address.countryCode}
                    onChange={(e) => updateAddressField({ countryCode: e.target.value })}
                    className="w-full px-3 py-2 mt-1 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                  >
                    <option value="US">United States (US)</option>
                    <option value="CA">Canada (CA)</option>
                    <option value="GB">United Kingdom (GB)</option>
                    <option value="AU">Australia (AU)</option>
                    <option value="DE">Germany (DE)</option>
                    <option value="FR">France (FR)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-serif font-semibold text-slate-700">Phone Number (Carrier Tracking)</label>
                <input
                  type="tel"
                  placeholder="555-555-5555"
                  value={address.phoneNumber}
                  onChange={(e) => setAddress({ ...address, phoneNumber: e.target.value })}
                  className="w-full px-3 py-2 mt-1 rounded-xl border border-slate-300 text-xs font-serif bg-white"
                />
              </div>
            </div>
          </div>

          {/* STEP 3: Shipping Carrier Service & Live Quote */}
          <div className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 border-b border-[#EFECE7] pb-3">
              <span className="w-6 h-6 rounded-full bg-amber-800 text-white text-xs font-serif font-bold flex items-center justify-center">
                3
              </span>
              <h3 className="text-base font-serif font-bold text-slate-800">Delivery Speed & Live Quote</h3>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'MAIL', label: 'Standard Mail', days: '7-10 Days' },
                { id: 'PRIORITY_MAIL', label: 'Priority Mail', days: '3-5 Days' },
                { id: 'GROUND', label: 'Ground Carrier', days: '3-5 Days' },
                { id: 'EXPEDITED', label: 'Express Priority', days: '1-2 Days' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setShippingLevel(m.id as any)}
                  className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                    shippingLevel === m.id
                      ? 'border-amber-800 bg-amber-50 text-amber-900 font-bold shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Truck className="w-4 h-4 mx-auto mb-1 text-slate-500" />
                  <div className="text-xs font-serif">{m.label}</div>
                  <div className="text-[10px] text-slate-400">{m.days}</div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleCalculateQuote}
              disabled={calculatingQuote || validatingAddress}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold font-serif transition-all cursor-pointer disabled:opacity-50"
            >
              {validatingAddress ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Shipping Address...</span>
                </>
              ) : calculatingQuote ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connecting to Lulu Direct...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Calculate Live Print &amp; Shipping Quote</span>
                </>
              )}
            </button>

            {quoteError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-serif flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{quoteError}</span>
              </div>
            )}

            {quote && ((quote.warnings && quote.warnings.length > 0) || quote.suggestedAddress) && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-serif space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <Info className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Carrier Shipping Notice (Lulu Direct)</span>
                </div>
                {quote.warnings?.map((w: any, idx: number) => (
                  <p key={idx} className="text-[11px] text-amber-900">
                    &bull; {typeof w === 'string' ? w : w?.message || JSON.stringify(w)}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* STEP 4: Order Summary & Checkout (Positioned below Step 3 Delivery Speed & Live Quote) */}
          <div className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-6 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[#EFECE7] pb-3">
              <span className="w-6 h-6 rounded-full bg-amber-800 text-white text-xs font-serif font-bold flex items-center justify-center">
                4
              </span>
              <h3 className="text-base font-serif font-bold text-slate-800">
                Order Summary
              </h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Itemized Cost Breakdown */}
              <div className="lg:col-span-7 space-y-4">
                {freeBookCredits >= 1 && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/90 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <Gift className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <div className="text-xs font-serif text-emerald-950 space-y-0.5">
                        <p className="font-bold">
                          Free Printed Book Credit Available ({freeBookCredits} remaining)
                        </p>
                        {canUseFreeBookCredit ? (
                          <p className="text-[11px] text-emerald-800">
                            Your Gift Book Credit covers 100% of this printed book + Standard Ground shipping — no Stripe payment required!
                          </p>
                        ) : (
                          <p className="text-[11px] text-emerald-800">
                            Free Gift Book Credits cover 1 copy with Standard Ground shipping.
                          </p>
                        )}
                      </div>
                    </div>
                    {!canUseFreeBookCredit && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuantity(1);
                          setShippingLevel('GROUND');
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-sans font-bold shrink-0 cursor-pointer"
                      >
                        Apply Free Book
                      </button>
                    )}
                  </div>
                )}

                {quote ? (
                  <div className="space-y-3 font-serif bg-slate-50/70 p-4 rounded-2xl border border-slate-200/70">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>
                        Print &amp; Binding ({quantity} {quantity === 1 ? 'copy' : 'copies'})
                      </span>
                      <span className={`font-semibold ${canUseFreeBookCredit ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        $
                        {(
                          quote.printBindingRetailCost ??
                          Math.round((quote.unitCost * quantity + (quote.upsellAmount ?? 0)) * 100) / 100
                        ).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Shipping ({shippingLevel.replace('_', ' ')})</span>
                      <span className={`font-semibold ${canUseFreeBookCredit ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        ${quote.shippingCost.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Packaging &amp; Fulfillment</span>
                      <span className={`font-semibold ${canUseFreeBookCredit ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        ${quote.fulfillmentCost.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Sales Tax</span>
                      <span className={`font-semibold ${canUseFreeBookCredit ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        ${quote.taxCost.toFixed(2)}
                      </span>
                    </div>
                    {canUseFreeBookCredit && (
                      <div className="flex justify-between text-xs font-bold text-emerald-700 bg-emerald-50/80 px-2.5 py-1.5 rounded-lg border border-emerald-200/70">
                        <span className="inline-flex items-center gap-1.5">
                          <Gift className="w-3.5 h-3.5" />
                          Gift Printed Book Credit (1 Free Book + Ground Shipping)
                        </span>
                        <span>-${quote.totalCost.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="border-t border-slate-200 pt-3 flex justify-between text-base font-black text-amber-900">
                      <span>Total Order</span>
                      {canUseFreeBookCredit ? (
                        <span className="text-emerald-700">$0.00 USD (FREE)</span>
                      ) : (
                        <span>${quote.totalCost.toFixed(2)} USD</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-center space-y-2">
                    <Info className="w-5 h-5 text-amber-700 mx-auto" />
                    <p className="text-xs font-serif text-amber-900 font-semibold">Live Quote Pending</p>
                    <p className="text-[11px] font-serif text-amber-700 max-w-md mx-auto">
                      Enter your address in Step 2, select your delivery speed in Step 3, and click <strong>Calculate Live Print & Shipping Quote</strong> to retrieve real-time rates from Lulu.
                    </p>
                  </div>
                )}
              </div>

              {/* Right Column: Digital Proofs & Checkout Submission */}
              <div className="lg:col-span-5 space-y-4">
                {/* Digital Proof Download Options */}
                <div className="space-y-2">
                  <label className="text-xs font-serif font-bold text-slate-700">Verify Print Proofs (Lulu POD)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadInterior}
                      disabled={downloadingInterior}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-serif font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {downloadingInterior ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      <span>Interior PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadCoverSpread}
                      disabled={downloadingCover}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-serif font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {downloadingCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                      <span>Cover Spread</span>
                    </button>
                  </div>
                </div>

                {/* Proof Approval Checkbox */}
                <div className="border-t border-[#EFECE7] pt-3">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={proofApproved}
                      onChange={(e) => setProofApproved(e.target.checked)}
                      className="mt-0.5 w-4 h-4 text-amber-800 rounded border-slate-300 focus:ring-amber-700"
                    />
                    <span className="text-xs font-serif text-slate-600 leading-tight">
                      I have previewed my book chapters and approve this heirloom book configuration for physical printing and shipment.
                    </span>
                  </label>
                </div>

                {checkoutError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-serif flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                {/* Pay & Place Print Order Button (or Free Gift Book Direct-to-Lulu Button) */}
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={placingOrder || !proofApproved || !quote}
                  className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-white font-serif font-black text-sm transition-all shadow-md cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    canUseFreeBookCredit
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-amber-800 hover:bg-amber-900'
                  }`}
                >
                  {placingOrder ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{checkoutStatusText}</span>
                    </>
                  ) : canUseFreeBookCredit ? (
                    <>
                      <Gift className="w-4 h-4" />
                      <span>Place Free Book Order ($0.00 — Send to Print)</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>Pay &amp; Order Book (${quote ? quote.totalCost.toFixed(2) : '0.00'})</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] font-serif text-slate-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Archival Quality Guarantee &bull; Tracked Carrier Shipping</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      {/* Address Verification Prompt Dialog */}
      {addressModalOpen && addressValidation && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="address-validation-dialog-title"
          onClick={() => setAddressModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-gradient-to-r from-amber-900 to-amber-800 text-white flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-amber-700/60 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-amber-100" />
              </div>
              <div>
                <h3 id="address-validation-dialog-title" className="text-base font-serif font-black text-amber-50">
                  {addressValidation.status === 'CORRECTED'
                    ? 'Confirm Your Shipping Address'
                    : addressValidation.status === 'MISSING_SUBPREMISE'
                    ? 'Apartment or Suite May Be Missing'
                    : 'Verify Shipping Address'}
                </h3>
                <p className="text-[11px] font-serif text-amber-200">
                  {addressValidation.status === 'CORRECTED'
                    ? 'We found a standardized postal address to ensure smooth delivery.'
                    : 'Please review your shipping address before calculating delivery rates.'}
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4 font-serif">
              {addressValidation.warnings.length > 0 && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                    addressValidation.status === 'UNVERIFIED'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  {addressValidation.warnings.map((w, idx) => (
                    <p key={idx} className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <p className="font-sans text-[10px] uppercase tracking-wider font-bold text-slate-500">
                    You Entered
                  </p>
                  <p className="font-bold text-slate-800">
                    {address.street1}
                    {address.street2 ? `, ${address.street2}` : ''}
                  </p>
                  <p className="text-slate-600">
                    {address.city}, {address.stateCode} {address.postcode}
                  </p>
                  <p className="text-[11px] text-slate-400">{address.countryCode}</p>
                </div>

                {addressValidation.status === 'CORRECTED' && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/80 border-2 border-emerald-300 space-y-1">
                    <p className="font-sans text-[10px] uppercase tracking-wider font-bold text-emerald-700 flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" />
                      Recommended Standardized
                    </p>
                    <p className="font-bold text-emerald-950">
                      {addressValidation.standardizedAddress.street1}
                      {addressValidation.standardizedAddress.street2
                        ? `, ${addressValidation.standardizedAddress.street2}`
                        : ''}
                    </p>
                    <p className="text-emerald-900">
                      {addressValidation.standardizedAddress.city}, {addressValidation.standardizedAddress.stateCode}{' '}
                      {addressValidation.standardizedAddress.postcode}
                    </p>
                    <p className="text-[11px] text-emerald-700">{addressValidation.standardizedAddress.countryCode}</p>
                  </div>
                )}
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-end">
                {addressValidation.status !== 'CORRECTED' && (
                  <button
                    type="button"
                    onClick={() => setAddressModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-bold cursor-pointer"
                  >
                    Edit Address
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleKeepEnteredAndQuote}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  Keep What I Entered
                </button>

                {addressValidation.status === 'CORRECTED' && (
                  <button
                    type="button"
                    onClick={handleConfirmStandardizedAndQuote}
                    className="px-5 py-2.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-black shadow-sm cursor-pointer"
                  >
                    Use Standardized Address
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <StoryBookCheckoutModal
        isOpen={checkoutModalOpen}
        isSandbox={isSandbox}
        bookTitle={bookConfig.bookTitle || 'My Life Stories'}
        bindingType={bindingType}
        quantity={quantity}
        pageCount={evenPageCount}
        totalCost={quote?.totalCost ?? 0}
        currency={quote?.currency || 'USD'}
        recipientSummary={`${address.recipientName || 'Recipient'} — ${address.city}, ${address.stateCode} ${address.postcode}`}
        clientSecret={checkoutClientSecret}
        sessionId={checkoutSessionId}
        onClose={() => setCheckoutModalOpen(false)}
        onPaymentVerified={handleLivePaymentVerified}
        onSandboxConfirm={handleSandboxConfirmPayment}
        onViewOrders={onSwitchToOrdersTab}
      />

      <ExhaustedCreditsModal
        isOpen={showExhaustedCreditsModal}
        onClose={() => setShowExhaustedCreditsModal(false)}
        actionAttempted="Downloading Book Proof PDF"
      />
      <AdminComponentTag name="MbrStoryBookPublishOrderSection" />
    </div>
  );
}

