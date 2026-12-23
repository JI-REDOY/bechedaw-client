'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, CreditCard, Download, Eye, Printer, Star, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { StripePaymentModal } from '@/components/payment/StripePaymentModal';
import { PosReceiptModal } from '@/components/receipt/PosReceiptModal';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { formatDateLocale } from '@/lib/i18n';
import type { Order } from '@/types';

export function MyOrdersView({
  roleScope = 'user',
  beforeContent,
}: {
  roleScope?: 'user' | 'seller';
  beforeContent?: React.ReactNode;
}) {
  const { lang, tr, formatPrice } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [posOrderId, setPosOrderId] = useState<string | null>(null);
  const [stripeModal, setStripeModal] = useState<{
    open: boolean;
    orderId: string;
    itemTitle: string;
    itemImage: string;
    amount: number;
    customerName: string;
    customerEmail: string;
    clientSecret: string | null;
  }>({
    open: false,
    orderId: '',
    itemTitle: '',
    itemImage: '',
    amount: 0,
    customerName: '',
    customerEmail: '',
    clientSecret: null,
  });

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Order[] }>('/orders/my-purchases');
      setOrders(res.data || []);
    } catch {
      if (!silent) setOrders([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);
  useLiveRefresh(() => loadOrders(true));

  const markDelivered = async (id: string) => {
    setBusyActionId(id);
    try {
      await apiFetch(`/orders/${id}/deliver`, { method: 'PATCH' });
      toast.success('Order confirmed as delivered! You can now leave a review.');
      void loadOrders(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update order');
    } finally {
      setBusyActionId(null);
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelId) return;
    setBusy(true);
    try {
      await apiFetch(`/orders/${cancelId}/cancel`, { method: 'PATCH' });
      toast.success('Unpaid order cancelled.');
      setCancelId(null);
      void loadOrders(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not cancel order');
    } finally {
      setBusy(false);
    }
  };

  const handlePayNow = async (order: Order) => {
    setPayingOrderId(order._id);
    try {
      const payRes = await apiFetch<{
        success: boolean;
        data: {
          clientSecret: string;
          amount: number;
          customerName: string;
          customerEmail: string;
        };
      }>('/payments/stripe/create-payment-intent', {
        method: 'POST',
        body: JSON.stringify({ orderId: order._id }),
      });

      if (!payRes.data?.clientSecret) {
        throw new Error(tr('Could not initialize payment form.', 'পেমেন্ট ফর্ম চালু করা যায়নি।'));
      }

      setStripeModal({
        open: true,
        orderId: order._id,
        itemTitle: order.listingSnapshot?.title || 'Order',
        itemImage: order.listingSnapshot?.image || '',
        amount: payRes.data.amount || order.amount,
        customerName: payRes.data.customerName || order.shippingAddress?.fullName || '',
        customerEmail: payRes.data.customerEmail || '',
        clientSecret: payRes.data.clientSecret,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Payment failed to start', 'পেমেন্ট শুরু করা যায়নি'));
    } finally {
      setPayingOrderId(null);
    }
  };

  const downloadReceipt = async (orderId: string, isRefunded = false) => {
    const token = getStoredJwt();
    const res = await fetch(`${API_BASE_URL}/orders/${orderId}/receipt`, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      toast.error('Receipt download failed.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${isRefunded ? 'bechedaw-refund' : 'bechedaw-receipt'}-${orderId.slice(-8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell
      roleScope={roleScope}
      title={roleScope === 'seller' ? tr('My Purchases', 'আমার ক্রয়') : tr('My Orders', 'আমার অর্ডার')}
      subtitle={tr(
        'Track payments, delivery progress, receipts, and reviews',
        'পেমেন্ট, ডেলিভারি অবস্থা, PDF রসিদ ও রিভিউ দেখুন',
      )}
    >
      {beforeContent}
      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">
            {tr('Loading your orders...', 'অর্ডার লোড হচ্ছে...')}
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-bold text-[var(--ink)]">
              {tr('No orders placed yet', 'এখনো কোনো অর্ডার নেই')}
            </p>
            <Link href="/listings" className="mt-4 inline-block">
              <Button>{tr('Browse Marketplace', 'মার্কেটপ্লেস দেখুন')}</Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile Card Layout (Zero horizontal scroll) */}
            <div className="divide-y divide-[var(--border-soft)] md:hidden">
              {orders.map((order) => (
                <div
                  key={order._id}
                  className={`space-y-3 p-4 ${
                    order.status === 'shipped' ||
                    (order.status === 'pending' && order.paymentStatus === 'unpaid')
                      ? 'action-needed-row'
                      : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {order.listingSnapshot?.image && (
                      <img
                        src={order.listingSnapshot.image}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-xl object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 text-sm font-bold leading-snug text-[var(--ink)]">
                        {order.listingSnapshot?.title}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--muted)]">
                        #{order._id.slice(-8).toUpperCase()} &middot;{' '}
                        {formatDateLocale(order.createdAt, lang)}
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-price text-[15px] font-extrabold text-[var(--brand-text)]">
                          {formatPrice(order.amount)}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <StatusBadge status={order.paymentStatus} />
                          <StatusBadge status={order.status} />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Link href={`/dashboard/user/orders/${order._id}`} className="flex-1 min-w-[92px]">
                      <Button variant="secondary" size="sm" className="w-full">
                        <Eye className="h-3.5 w-3.5" /> {tr('Details', 'বিস্তারিত')}
                      </Button>
                    </Link>
                    {(order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') && (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => downloadReceipt(order._id, order.paymentStatus === 'refunded')}
                        >
                          <Download className="h-3.5 w-3.5" />{' '}
                          {order.paymentStatus === 'refunded' ? 'Refund PDF' : 'PDF'}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setPosOrderId(order._id)}
                        >
                          <Printer className="h-3.5 w-3.5" />{' '}
                          {order.paymentStatus === 'refunded' ? 'Refund POS' : 'POS'}
                        </Button>
                      </>
                    )}
                    {order.paymentStatus === 'paid' && order.status === 'shipped' && (
                      <Button
                        size="sm"
                        disabled={busyActionId === order._id}
                        onClick={() => markDelivered(order._id)}
                        className="w-full"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                        {busyActionId === order._id ? tr('Saving...', 'হচ্ছে...') : tr('Mark Delivered', 'ডেলিভার্ড')}
                      </Button>
                    )}
                    {order.status === 'delivered' && !order.hasReviewed && (
                      <Link href={`/dashboard/user/orders/${order._id}#review`} className="w-full">
                        <Button variant="accent" size="sm" className="w-full">
                          <Star className="h-3.5 w-3.5" /> {tr('Leave Review', 'রিভিউ দিন')}
                        </Button>
                      </Link>
                    )}
                    {order.status === 'pending' && order.paymentStatus === 'unpaid' && (
                      <>
                        <Button
                          size="sm"
                          disabled={payingOrderId === order._id}
                          onClick={() => handlePayNow(order)}
                          className="flex-1"
                        >
                          <CreditCard className="h-3.5 w-3.5" />{' '}
                          {payingOrderId === order._id
                            ? tr('Opening...', 'খুলছে...')
                            : tr('Pay Now', 'পে করুন')}
                        </Button>
                        <Button
                          variant="dangerOutline"
                          size="sm"
                          onClick={() => setCancelId(order._id)}
                        >
                          <XCircle className="h-3.5 w-3.5" /> {tr('Cancel', 'বাতিল')}
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (Unchanged) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] text-left text-sm tabular-nums">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">{tr('Order / Item', 'অর্ডার / পণ্য')}</th>
                  <th className="px-4 py-3.5">{tr('Amount', 'পরিমাণ')}</th>
                  <th className="px-4 py-3.5">{tr('Payment', 'পেমেন্ট')}</th>
                  <th className="px-4 py-3.5">{tr('Status', 'অবস্থা')}</th>
                  <th className="px-4 py-3.5 text-right">{tr('Actions', 'অ্যাকশন')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {orders.map((order) => (
                  <tr
                    key={order._id}
                    className={`hover:bg-[var(--surface-soft)] ${
                      order.status === 'shipped' ||
                      (order.status === 'pending' && order.paymentStatus === 'unpaid')
                        ? 'action-needed-row'
                        : ''
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {order.listingSnapshot?.image && (
                          <img
                            src={order.listingSnapshot.image}
                            alt=""
                            className="h-11 w-11 rounded-lg object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="max-w-[260px] truncate font-bold text-[var(--ink)]">
                            {order.listingSnapshot?.title}
                          </div>
                          <div className="font-mono text-[11px] text-[var(--muted)]">
                            #{order._id.slice(-8).toUpperCase()} &middot;{' '}
                            {formatDateLocale(order.createdAt, lang)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="font-price px-4 py-3.5 font-extrabold text-[var(--brand-text)]">
                      {formatPrice(order.amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Link href={`/dashboard/user/orders/${order._id}`}>
                          <Button variant="secondary" size="sm">
                            <Eye className="h-3.5 w-3.5" /> {tr('Details', 'বিস্তারিত')}
                          </Button>
                        </Link>
                        {(order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') && (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => downloadReceipt(order._id, order.paymentStatus === 'refunded')}
                            >
                              <Download className="h-3.5 w-3.5" />{' '}
                              {order.paymentStatus === 'refunded' ? 'Refund PDF' : 'PDF'}
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setPosOrderId(order._id)}
                            >
                              <Printer className="h-3.5 w-3.5" />{' '}
                              {order.paymentStatus === 'refunded' ? 'Refund POS' : 'POS'}
                            </Button>
                          </>
                        )}
                        {order.paymentStatus === 'paid' && order.status === 'shipped' && (
                          <Button
                            size="sm"
                            disabled={busyActionId === order._id}
                            onClick={() => markDelivered(order._id)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                            {busyActionId === order._id ? '...' : 'Delivered'}
                          </Button>
                        )}
                        {order.status === 'delivered' && !order.hasReviewed && (
                          <Link href={`/dashboard/user/orders/${order._id}#review`}>
                            <Button variant="accent" size="sm">
                              <Star className="h-3.5 w-3.5" /> Review
                            </Button>
                          </Link>
                        )}
                        {order.status === 'pending' && order.paymentStatus === 'unpaid' && (
                          <>
                            <Button
                              size="sm"
                              disabled={payingOrderId === order._id}
                              onClick={() => handlePayNow(order)}
                            >
                              <CreditCard className="h-3.5 w-3.5" />{' '}
                              {payingOrderId === order._id
                                ? tr('Opening...', 'খুলছে...')
                                : tr('Pay Now', 'পে করুন')}
                            </Button>
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              onClick={() => setCancelId(order._id)}
                            >
                              <XCircle className="h-3.5 w-3.5" /> {tr('Cancel', 'বাতিল')}
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(cancelId)}
        title="Cancel this unpaid order?"
        description="Once cancelled, this order cannot be paid for. You can always place a new order if the item is still available."
        confirmLabel="Yes, Cancel Order"
        loading={busy}
        onConfirm={handleCancelOrder}
        onCancel={() => setCancelId(null)}
      />

      <StripePaymentModal
        open={stripeModal.open}
        orderId={stripeModal.orderId}
        itemTitle={stripeModal.itemTitle}
        itemImage={stripeModal.itemImage}
        amount={stripeModal.amount}
        customerName={stripeModal.customerName}
        customerEmail={stripeModal.customerEmail}
        clientSecret={stripeModal.clientSecret}
        onClose={() =>
          setStripeModal((prev) => ({ ...prev, open: false, clientSecret: null }))
        }
        onSuccess={() => {
          setStripeModal((prev) => ({ ...prev, open: false, clientSecret: null }));
          void loadOrders();
        }}
      />
      <PosReceiptModal
        open={Boolean(posOrderId)}
        orderId={posOrderId}
        viewerRole="buyer"
        onClose={() => setPosOrderId(null)}
      />
    </DashboardShell>
  );
}
