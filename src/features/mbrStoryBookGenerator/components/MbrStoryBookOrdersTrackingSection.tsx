/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Package,
  Truck,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Printer,
} from 'lucide-react';
import { taskApi, MbrStoryBook, MbrStoryBookOrder } from '@/src/services/api';
import { AdminComponentTag } from '@/src/components/AdminComponentTag';

export interface MbrStoryBookOrdersTrackingSectionProps {
  bookConfig: Partial<MbrStoryBook>;
  pageCount: number;
  isSandbox: boolean;
  mbrId?: string;
  onSwitchToOrderTab: () => void;
}

export function MbrStoryBookOrdersTrackingSection({
  bookConfig,
  pageCount,
  isSandbox,
  mbrId,
  onSwitchToOrderTab,
}: MbrStoryBookOrdersTrackingSectionProps) {
  const [orders, setOrders] = useState<MbrStoryBookOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      if (isSandbox) {
        const stored = sessionStorage.getItem('sb_mock_storybook_orders');
        if (stored) {
          setOrders(JSON.parse(stored));
        } else {
          const defaultMock: MbrStoryBookOrder[] = [
            {
              orderId: 'ord-mock-sample-01',
              mbrId: mbrId || 'e20986fa-0fb9-4081-ae5d-35bc8f504df0',
              bookId: bookConfig.bookId || 'book-mock-01',
              luluPrintJobId: 'LULU-JOB-782194',
              orderStatusCd: 'IN_PRODUCTION',
              paymentStatusCd: 'PAID',
              podPackageId: '0850X1100BWSTDCW060CW444MXX',
              bindingTypeCd: 'HARDCOVER',
              coverFinishCd: 'MATTE',
              paperTypeCd: 'CREAM_60',
              quantity: 1,
              pageCount: pageCount || 48,
              unitCost: 9.83,
              shippingCost: 5.69,
              taxCost: 0.72,
              luluTotalCost: 16.24,
              upsellAmount: 25.0,
              totalCost: 41.24,
              currency: 'USD',
              shippingLevel: 'MAIL',
              recipientName: bookConfig.bookAuthorDisplayName || 'Author Recipient',
              street1: '123 Meadow Lane',
              city: 'Asheville',
              stateCode: 'NC',
              postcode: '28801',
              countryCode: 'US',
              carrierName: 'USPS',
              trackingNumber: '9400111899223194881211',
              trackingUrl: 'https://tools.usps.com/go/TrackConfirmAction?tLabels=9400111899223194881211',
              orderCreatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
              orderUpdatedAt: new Date().toISOString(),
            },
          ];
          setOrders(defaultMock);
          sessionStorage.setItem('sb_mock_storybook_orders', JSON.stringify(defaultMock));
        }
      } else {
        const liveOrders = await taskApi.getMemberStoryBookOrders(mbrId, bookConfig.bookId);
        setOrders(liveOrders);
      }
    } catch (err) {
      console.error('Failed to load storybook orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  }, [isSandbox, mbrId, bookConfig.bookId, pageCount, bookConfig.bookAuthorDisplayName]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    loadOrders();
  }, [loadOrders]);

  const handleSyncStatus = async (orderId: string) => {
    setSyncingOrderId(orderId);
    try {
      if (isSandbox) {
        await new Promise((r) => setTimeout(r, 500));
        setOrders((prev) => {
          const updated = prev.map((o) =>
            o.orderId === orderId
              ? {
                  ...o,
                  orderStatusCd: o.orderStatusCd === 'IN_PRODUCTION' ? 'SHIPPED' : o.orderStatusCd,
                  trackingUrl: o.trackingUrl || 'https://tools.usps.com/go/TrackConfirmAction',
                }
              : o
          );
          sessionStorage.setItem('sb_mock_storybook_orders', JSON.stringify(updated));
          return updated;
        });
      } else {
        const updated = await taskApi.syncLuluOrderStatus(orderId);
        setOrders((prev) => prev.map((o) => (o.orderId === orderId ? updated : o)));
      }
    } catch (err) {
      console.error('Failed to sync order status:', err);
    } finally {
      setSyncingOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FDFCFB] border border-[#EFECE7] rounded-3xl p-6 sm:p-8 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-[#EFECE7] pb-4">
          <div className="flex items-center gap-3">
            <Package className="w-5 h-5 text-amber-800" />
            <div>
              <h3 className="text-lg font-serif font-black text-slate-800">My Print Orders &amp; Tracking</h3>
              <p className="text-xs font-serif text-slate-500">
                Track live production status, payment confirmation, and carrier shipments for your printed StoryBooks.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadOrders}
            disabled={loadingOrders}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-serif font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {loadingOrders && orders.length === 0 ? (
          <div className="text-center py-12 text-xs font-serif text-slate-500">
            Loading your print orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12 space-y-3">
            <Package className="w-9 h-9 text-slate-300 mx-auto" />
            <p className="text-sm font-serif font-bold text-slate-700">No Print Orders Yet</p>
            <p className="text-xs font-serif text-slate-500 max-w-md mx-auto">
              You haven&apos;t placed a physical print order for this book yet. Head to{' '}
              <strong>Order and Ship Book</strong> to configure binding, calculate shipping, and order your copy.
            </p>
            <button
              type="button"
              onClick={onSwitchToOrderTab}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-serif font-bold shadow-xs cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Go to Order and Ship Book</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((ord) => (
              <div
                key={ord.orderId}
                className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-serif font-bold text-slate-800">
                      {ord.bindingTypeCd === 'HARDCOVER' ? 'Library Hardcover' : 'Trade Paperback'} ({ord.quantity}{' '}
                      {ord.quantity === 1 ? 'copy' : 'copies'})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-bold uppercase tracking-wider ${
                        ord.orderStatusCd === 'SHIPPED' || ord.orderStatusCd === 'DELIVERED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : ord.orderStatusCd === 'IN_PRODUCTION' || ord.orderStatusCd === 'CREATED'
                          ? 'bg-amber-100 text-amber-800'
                          : ord.orderStatusCd === 'FULFILLMENT_ERROR'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {ord.orderStatusCd.replace(/_/g, ' ')}
                    </span>
                    {ord.paymentStatusCd && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-bold uppercase tracking-wider ${
                          ord.paymentStatusCd === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : ord.paymentStatusCd === 'FAILED'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-slate-50 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {ord.paymentStatusCd}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-serif text-slate-500">
                    Job ID: <strong>{ord.luluPrintJobId || 'Pending'}</strong> &bull; Total: $
                    {Number(ord.totalCost).toFixed(2)} {ord.currency || 'USD'} &bull; Ordered{' '}
                    {new Date(ord.orderCreatedAt).toLocaleDateString()}
                  </p>
                  <p className="text-[11px] font-serif text-slate-500">
                    Recipient: {ord.recipientName} &bull; {ord.city}, {ord.stateCode} {ord.postcode}
                  </p>
                  {ord.fulfillmentErrorMsg && (
                    <p className="text-[11px] font-serif text-rose-700 flex items-center gap-1 pt-0.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Fulfillment issue noted — our support team has been notified.</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {ord.luluPrintJobId && (
                    <button
                      type="button"
                      onClick={() => handleSyncStatus(ord.orderId)}
                      disabled={syncingOrderId === ord.orderId}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-serif text-slate-700 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Check latest status from Lulu"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncingOrderId === ord.orderId ? 'animate-spin' : ''}`} />
                      <span>Sync Status</span>
                    </button>
                  )}

                  {ord.trackingNumber && (
                    <a
                      href={
                        ord.trackingUrl && /^https?:\/\//i.test(ord.trackingUrl)
                          ? ord.trackingUrl
                          : `https://tools.usps.com/go/TrackConfirmAction?tLabels=${encodeURIComponent(ord.trackingNumber)}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-amber-800 hover:bg-amber-900 text-white text-xs font-serif font-bold flex items-center gap-1.5 shadow-2xs"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Track ({ord.carrierName || 'Carrier'})</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <AdminComponentTag name="mbrStoryBookOrdersTrackingSection" />
    </div>
  );
}
