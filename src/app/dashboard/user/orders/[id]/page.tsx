'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, CreditCard, Download, Printer, RotateCcw, Star } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { StripePaymentModal } from '@/components/payment/StripePaymentModal';
import { PosReceiptModal, type PosViewerRole } from '@/components/receipt/PosReceiptModal';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useHighlightParam } from '@/hooks/useHighlightParam';
import type { Order, Payment, Review } from '@/types';

interface OrderDetailData {
  order: Order;
  payment: Payment | null;
  review: Review | null;
}

export default function OrderDetailsPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { tr, formatPrice } = useLanguage();

  const [data, setData] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [openingPayment, setOpeningPayment] = useState(false);
  const [posOpen, setPosOpen] = useState(false);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [trackingNote, setTrackingNote] = useState('');
  const [returnBusy, setReturnBusy] = useState(false);
  const highlightSection = useHighlightParam(!loading && Boolean(data?.order));
  const [stripeModal, setStripeModal] = useState<{
    open: boolean;
    clientSecret: string | null;
    amount: number;
    customerName: string;
    customerEmail: string;
  }>({
    open: false,
    clientSecret: null,
    amount: 0,
    customerName: '',
    customerEmail: '',
  });

  const loadOrder = useCallback(async () => {
    if (!params?.id) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: OrderDetailData }>(
        `/orders/${params.id}`,
      );
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const handleMarkDelivered = async () => {
    if (!data?.order) return;
    try {
      await apiFetch(`/orders/${data.order._id}/deliver`, { method: 'PATCH' });
      toast.success('Order marked as delivered!');
      void loadOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleSubmitRefundRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.order) return;
    setReturnBusy(true);
    try {
      const res = await apiFetch<{ message?: string }>(`/orders/${data.order._id}/refund-request`, {
        method: 'POST',
        body: JSON.stringify({
          reason:
            returnReason.trim() ||
            (data.order.status === 'delivered'
              ? 'Buyer requested return & refund after delivery.'
              : 'Buyer requested refund review before delivery.'),
        }),
      });
      toast.success(res.message || tr('Return request submitted.', 'রিটার্ন আবেদন পাঠানো হয়েছে।'));
      setReturnModalOpen(false);
      setReturnReason('');
      void loadOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to request refund');
    } finally {
      setReturnBusy(false);
    }
  };

  const handleShipReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.order) return;
    setReturnBusy(true);
    try {
      const res = await apiFetch<{ message?: string }>(`/orders/${data.order._id}/return-ship`, {
        method: 'PATCH',
        body: JSON.stringify({
          trackingNote:
            trackingNote.trim() || 'Item shipped back to seller by buyer.',
        }),
      });
      toast.success(res.message || tr('Return marked as shipped!', 'রিটার্ন পাঠানো হয়েছে!'));
      setTrackingNote('');
      void loadOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update return shipment');
    } finally {
      setReturnBusy(false);
    }
  };

  const handleSellerConfirmReturn = async () => {
    if (!data?.order) return;
    setReturnBusy(true);
    try {
      const res = await apiFetch<{ message?: string }>(`/orders/${data.order._id}/return-confirm`, {
        method: 'PATCH',
        body: JSON.stringify({
          note: 'Seller received returned item and requested admin to issue refund.',
        }),
      });
      toast.success(
        res.message ||
          tr('Confirmed! Refund request sent to Admin.', 'কনফার্ম হয়েছে! অ্যাডমিনকে রিফান্ড অনুরোধ পাঠানো হয়েছে।'),
      );
      void loadOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not confirm return');
    } finally {
      setReturnBusy(false);
    }
  };

  const handleAdminRefundNow = async () => {
    if (!data?.order) return;
    setReturnBusy(true);
    try {
      await apiFetch(`/orders/admin/${data.order._id}/refund`, {
        method: 'PATCH',
        body: JSON.stringify({
          reason: data.order.refundReason || 'Refund approved by platform administrator.',
        }),
      });
      toast.success(
        tr('Refund issued! Refund PDF & POS receipt ready.', 'রিফান্ড সম্পন্ন! PDF ও POS রসিদ তৈরি।'),
      );
      void loadOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Refund failed');
    } finally {
      setReturnBusy(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.order) return;
    setSubmittingReview(true);
    try {
      await apiFetch('/reviews', {
        method: 'POST',
        body: JSON.stringify({ orderId: data.order._id, rating, comment }),
      });
      toast.success('Review submitted! Thank you for helping the community.');
      setComment('');
      void loadOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handlePayNow = async () => {
    if (!data?.order) return;
    setOpeningPayment(true);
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
        body: JSON.stringify({ orderId: data.order._id }),
      });

      if (!payRes.data?.clientSecret) {
        throw new Error(tr('Could not initialize payment form.', 'পেমেন্ট ফর্ম চালু করা যায়নি।'));
      }

      setStripeModal({
        open: true,
        clientSecret: payRes.data.clientSecret,
        amount: payRes.data.amount || data.order.amount,
        customerName: payRes.data.customerName || data.order.shippingAddress.fullName || '',
        customerEmail: payRes.data.customerEmail || user?.email || '',
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Payment failed to start', 'পেমেন্ট শুরু করা যায়নি'));
    } finally {
      setOpeningPayment(false);
    }
  };

  const downloadReceipt = async () => {
    if (!data?.order) return;
    const isRefunded = data.order.paymentStatus === 'refunded' || data.order.status === 'refunded';
    const token = getStoredJwt();
    const res = await fetch(`${API_BASE_URL}/orders/${data.order._id}/receipt`, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return toast.error('Receipt unavailable');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${isRefunded ? 'bechedaw-refund' : 'bechedaw-receipt'}-${data.order._id.slice(-8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const order = data?.order;
  const seller = order && typeof order.sellerId === 'object' ? order.sellerId : null;
  const buyer = order && typeof order.buyerId === 'object' ? order.buyerId : null;
  const isBuyer = buyer && user?._id === buyer._id;
  const isSellerViewer = seller && user?._id === seller._id;
  const posRole: PosViewerRole =
    user?.role === 'admin' ? 'admin' : isSellerViewer && !isBuyer ? 'seller' : 'buyer';

  return (
    <DashboardShell
      roleScope="any"
      title={order ? `${tr('Order', 'অর্ডার')} #${order._id.slice(-8).toUpperCase()}` : tr('Order Details', 'অর্ডার বিস্তারিত')}
      subtitle={tr('Full order timeline, payment verification, receipt, and review', 'অর্ডারের বিস্তারিত সময়রেখা, পেমেন্ট, PDF রসিদ ও রিভিউ')}
    >
      <Link
        href={
          user?.role === 'admin'
            ? '/dashboard/admin/orders'
            : user?.role === 'seller'
              ? '/dashboard/seller/sales'
              : '/dashboard/user/orders'
        }
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted)] hover:text-[var(--brand-text)]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Orders
      </Link>

      {loading ? (
        <div className="mt-6 h-64 animate-pulse rounded-2xl bg-[var(--surface)]" />
      ) : !order ? (
        <div className="mt-5 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)] shadow-[var(--shadow-card)]">
          Order not found or you do not have permission to view it.
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {/* Item Summary */}
            <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
              {(order.paymentStatus === 'refunded' || order.status === 'refunded') && (
                <div className="mb-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#7F1D1D] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]">
                  <div className="font-extrabold uppercase tracking-wider">
                    {tr('Refund Completed', 'রিফান্ড সম্পন্ন হয়েছে')}
                    {order.refundTransactionId ? ` · ${order.refundTransactionId}` : ''}
                  </div>
                  {order.refundReason && <p className="mt-0.5">{order.refundReason}</p>}
                </div>
              )}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-4">
                  {order.listingSnapshot?.image && (
                    <img
                      src={order.listingSnapshot.image}
                      alt=""
                      className="h-20 w-20 rounded-xl object-cover"
                    />
                  )}
                  <div>
                    <h2 className="text-lg font-extrabold text-[var(--ink)]">
                      {order.listingSnapshot?.title}
                    </h2>
                    <div className="font-price mt-1 text-xl font-extrabold text-[var(--brand-text)]">
                      {formatPrice(order.amount)}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <StatusBadge status={order.status} />
                      <StatusBadge status={order.paymentStatus} />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {isBuyer && order.status === 'pending' && order.paymentStatus === 'unpaid' && (
                    <Button size="sm" disabled={openingPayment} onClick={handlePayNow}>
                      <CreditCard className="h-4 w-4" />{' '}
                      {openingPayment
                        ? tr('Opening Card Form...', 'কার্ড ফর্ম খুলছে...')
                        : tr('Pay Now (Stripe)', 'পেমেন্ট করুন (Stripe)')}
                    </Button>
                  )}
                  {(order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') && (
                    <>
                      <Button variant="secondary" size="sm" onClick={downloadReceipt}>
                        <Download className="h-4 w-4" />{' '}
                        {order.paymentStatus === 'refunded'
                          ? tr('Refund PDF', 'রিফান্ড PDF')
                          : 'PDF'}
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => setPosOpen(true)}>
                        <Printer className="h-4 w-4" />{' '}
                        {order.paymentStatus === 'refunded'
                          ? tr('Refund POS', 'রিফান্ড POS')
                          : tr('POS Receipt', 'POS রসিদ')}
                      </Button>
                    </>
                  )}
                  {isBuyer && order.paymentStatus === 'paid' && order.status === 'shipped' && (
                    <Button size="sm" onClick={handleMarkDelivered}>
                      <CheckCircle2 className="h-4 w-4" /> Mark as Delivered
                    </Button>
                  )}
                  {isBuyer &&
                    order.paymentStatus === 'paid' &&
                    !['refunded', 'cancelled'].includes(order.status) &&
                    !order.refundRequested && (
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        onClick={() => setReturnModalOpen(true)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />{' '}
                        {order.status === 'delivered'
                          ? tr('Request Return', 'রিটার্ন ও রিফান্ড')
                          : tr('Request Refund', 'রিফান্ড চান')}
                      </Button>
                    )}
                </div>
              </div>
            </div>

            {/* 4-Step Return & Refund Workflow Card */}
            {(order.refundRequested || (order.returnStage && order.returnStage !== 'none')) &&
              order.status !== 'refunded' && (() => {
                const stage = order.returnStage || 'requested';
                const stageIdx =
                  stage === 'completed'
                    ? 4
                    : stage === 'return_received'
                      ? 3
                      : stage === 'return_shipped'
                        ? 2
                        : 1;
                const steps = [
                  { n: 1, label: tr('Return Requested', 'রিটার্ন আবেদন') },
                  { n: 2, label: tr('Buyer Shipped Back', 'ক্রেতা ফেরত পাঠিয়েছে') },
                  { n: 3, label: tr('Seller Confirmed → Admin', 'সেলার গ্রহণ → অ্যাডমিন') },
                  { n: 4, label: tr('Admin Refunded', 'অ্যাডমিন রিফান্ড') },
                ];
                return (
                  <div
                    id="return"
                    data-highlight-id="return"
                    className={`rounded-[22px] border border-[#F2B142]/45 bg-[#FFF9EB]/80 p-5 shadow-[var(--shadow-card)] dark:border-[#F2B142]/30 dark:bg-[#2B200B]/55 sm:p-6 ${highlightSection === 'return' ? 'notif-highlight' : ''}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#6B4300] dark:text-[#FCE096]">
                        {tr('Return & Refund Progress', 'রিটার্ন ও রিফান্ড ধাপসমূহ')}
                      </h3>
                      <span className="rounded-full bg-[#F2B142]/30 px-2.5 py-0.5 text-[10.5px] font-bold text-[#6B4300] dark:text-[#FCE096]">
                        {stage === 'requested'
                          ? tr('Waiting for buyer return shipment', 'ক্রেতার রিটার্ন পাঠানোর অপেক্ষায়')
                          : stage === 'return_shipped'
                            ? tr('Waiting for seller receipt confirmation', 'সেলারের গ্রহণের অপেক্ষায়')
                            : tr('Ready for admin refund', 'অ্যাডমিন রিফান্ডের অপেক্ষায়')}
                      </span>
                    </div>

                    {order.refundReason && (
                      <p className="mt-2 text-xs font-medium text-[#5B4514] dark:text-[#F6CA70]">
                        <strong>{tr('Reason:', 'কারণ:')}</strong> {order.refundReason}
                      </p>
                    )}

                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {steps.map((s) => {
                        const done = s.n <= stageIdx;
                        return (
                          <div
                            key={s.n}
                            className={`rounded-xl border px-3 py-2 text-[11px] font-bold ${
                              done
                                ? 'border-[#0D4B3F]/30 bg-[#E6F2EE] text-[#0D4B3F] dark:border-[#32C2A2]/35 dark:bg-[#13332B] dark:text-[#5CE0C1]'
                                : 'border-[#0D4B3F]/10 bg-white/60 text-[var(--muted)] dark:border-white/10 dark:bg-white/5'
                            }`}
                          >
                            <span className="mr-1 font-extrabold">{s.n}.</span>
                            {s.label}
                          </div>
                        );
                      })}
                    </div>

                    {order.returnTrackingNote && (
                      <div className="mt-3 rounded-xl border border-[#0D4B3F]/12 bg-white/75 px-3.5 py-2 text-xs text-[var(--ink)] dark:border-white/10 dark:bg-white/5">
                        <strong>{tr('Return Courier / Note:', 'রিটার্ন কুরিয়ার / নোট:')}</strong>{' '}
                        {order.returnTrackingNote}
                      </div>
                    )}

                    {/* Buyer Action: Ship Return Item */}
                    {isBuyer && stage === 'requested' && (
                      <form onSubmit={handleShipReturn} className="mt-4 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={trackingNote}
                          onChange={(e) => setTrackingNote(e.target.value)}
                          placeholder={tr(
                            'Courier name / tracking ID or handover note...',
                            'কুরিয়ারের নাম / ট্র্যাকিং আইডি বা হ্যান্ডওভার নোট...',
                          )}
                          className="h-9 flex-1 rounded-full border border-[#0D4B3F]/20 bg-white px-4 text-xs text-[#102521] focus:border-[#0D4B3F] focus:outline-none dark:border-white/15 dark:bg-[#101D19] dark:text-white"
                        />
                        <Button type="submit" size="sm" disabled={returnBusy}>
                          {returnBusy
                            ? tr('Updating...', 'হচ্ছে...')
                            : tr('I Shipped Item Back', 'পণ্য ফেরত পাঠিয়েছি')}
                        </Button>
                      </form>
                    )}

                    {/* Seller Action: Confirm Received & Request Admin Refund */}
                    {isSellerViewer &&
                      !isBuyer &&
                      (stage === 'return_shipped' || stage === 'requested') && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[#5B4514] dark:text-[#F6CA70]">
                            {tr(
                              'Confirm only after you receive & inspect the returned item.',
                              'পণ্য হাতে পেয়ে যাচাই করার পরেই কনফার্ম করুন।',
                            )}
                          </span>
                          <Button size="sm" disabled={returnBusy} onClick={handleSellerConfirmReturn}>
                            <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                            {returnBusy
                              ? tr('Sending...', 'পাঠানো হচ্ছে...')
                              : tr('Received Back — Request Admin Refund', 'পণ্য পেয়েছি — অ্যাডমিনকে রিফান্ড দিন')}
                          </Button>
                        </div>
                      )}

                    {/* Admin Action: Issue Refund directly */}
                    {user?.role === 'admin' && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#5B4514] dark:text-[#F6CA70]">
                          {stage === 'return_received'
                            ? tr(
                                'Seller confirmed receipt. Ready to issue refund & generate Refund PDF/POS.',
                                'সেলার পণ্য পেয়েছে। এখন রিফান্ড দিয়ে Refund PDF ও POS তৈরি করতে পারেন।',
                              )
                            : tr(
                                'Admin can override and resolve dispute refund anytime.',
                                'প্রয়োজনে অ্যাডমিন যেকোনো সময় ডিসপিউট রিফান্ড করতে পারবেন।',
                              )}
                        </span>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={returnBusy}
                          onClick={handleAdminRefundNow}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />{' '}
                          {returnBusy
                            ? tr('Refunding...', 'রিফান্ড হচ্ছে...')
                            : tr('Issue Refund Now', 'এখনই রিফান্ড দিন')}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })()}

            {/* Order Timeline */}
            <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
              <h3 className="text-base font-extrabold text-[var(--ink)]">Order Timeline</h3>
              <ol className="mt-4 space-y-4 border-l-2 border-[var(--brand-soft)] pl-5">
                {order.timeline.map((step, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[25px] top-1 h-3 w-3 rounded-full bg-[var(--brand)]" />
                    <div className="text-xs font-extrabold uppercase text-[var(--brand-text)]">
                      {step.status.replace(/_/g, ' ')}
                    </div>
                    <div className="text-sm text-[var(--ink)]">{step.note}</div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {new Date(step.at).toLocaleString()}
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Review Section (Only once delivered) */}
            {isBuyer && order.status === 'delivered' && (
              <div
                id="review"
                data-highlight-id="review"
                className={`rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6 ${highlightSection === 'review' ? 'notif-highlight' : ''}`}
              >
                <h3 className="text-base font-extrabold text-[var(--ink)]">Seller Review</h3>
                {data?.review ? (
                  <div className="mt-3 rounded-xl bg-[var(--surface-soft)] p-4">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[#6B4300] dark:text-[#F6CA70]">
                      <div className="flex items-center gap-0.5 text-[#F2B142]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-4 w-4 ${
                              i < data.review!.rating ? 'fill-current' : 'opacity-25'
                            }`}
                          />
                        ))}
                      </div>
                      <span>({data.review.rating}/5)</span>
                    </div>
                    <p className="mt-1 text-sm text-[var(--ink)]">{data.review.comment}</p>
                    <p className="mt-2 text-xs text-[var(--muted)]">
                      Submitted on {new Date(data.review.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="mt-4 space-y-4">
                    <div>
                      <label className="text-xs font-bold text-[var(--muted)]">Rating (1–5)</label>
                      <div className="mt-2 flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setRating(n)}
                            className="p-1 cursor-pointer"
                          >
                            <Star
                              className={`h-6 w-6 ${
                                n <= rating ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-[var(--border)]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-[var(--muted)]">Your Feedback *</label>
                      <textarea
                        required
                        minLength={5}
                        rows={3}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Share how the item condition, communication, and delivery went..."
                        className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                      />
                    </div>
                    <Button type="submit" disabled={submittingReview}>
                      {submittingReview ? 'Submitting...' : 'Submit Verified Review'}
                    </Button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Side Metadata */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                Seller Information
              </h3>
              <div className="mt-3 text-sm font-bold text-[var(--ink)]">
                {seller?.businessName || seller?.name || 'Verified Seller'}
              </div>
              <div className="text-xs text-[var(--muted)]">{seller?.email}</div>
              {seller?.phone && <div className="text-xs text-[var(--muted)]">{seller.phone}</div>}
            </div>

            <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                Shipping Address
              </h3>
              <div className="mt-3 space-y-1 text-xs text-[var(--ink)]">
                <div className="font-bold">{order.shippingAddress.fullName}</div>
                <div>{order.shippingAddress.phone}</div>
                <div>
                  {order.shippingAddress.street}
                  {order.shippingAddress.area ? `, ${order.shippingAddress.area}` : ''}
                </div>
                <div>{order.shippingAddress.city}</div>
              </div>
            </div>

            {data?.payment && (
              <div className="panel-forest rounded-[22px] p-5 text-white shadow-[var(--shadow-card)]">
                <h3 className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#F6CA70]">
                  Payment Transaction
                </h3>
                <div className="mt-3 space-y-1.5 text-xs text-[#D5E6E1]">
                  <div className="font-mono font-bold text-[#5CE0C1]">
                    {data.payment.transactionId}
                  </div>
                  <div>
                    Method: <strong className="uppercase text-white">{data.payment.method}</strong>
                  </div>
                  <div className="flex items-center gap-2">
                    Status: <StatusBadge status={data.payment.status} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {order && (
        <StripePaymentModal
          open={stripeModal.open}
          orderId={order._id}
          itemTitle={order.listingSnapshot?.title || 'Order'}
          itemImage={order.listingSnapshot?.image}
          amount={stripeModal.amount || order.amount}
          customerName={stripeModal.customerName}
          customerEmail={stripeModal.customerEmail}
          clientSecret={stripeModal.clientSecret}
          onClose={() =>
            setStripeModal((prev) => ({ ...prev, open: false, clientSecret: null }))
          }
          onSuccess={() => {
            setStripeModal((prev) => ({ ...prev, open: false, clientSecret: null }));
            void loadOrder();
          }}
        />
      )}
      {order && (
        <PosReceiptModal
          open={posOpen}
          orderId={order._id}
          viewerRole={posRole}
          allowRoleSwitch={user?.role === 'admin'}
          initialData={{
            orderId: order._id,
            transactionId: data?.payment?.transactionId,
            method: data?.payment?.method || 'online',
            status: order.status,
            paymentStatus: order.paymentStatus,
            paidAt: data?.payment?.createdAt,
            createdAt: order.createdAt,
            refundedAt: order.refundedAt,
            refundReason: order.refundReason,
            refundTransactionId: order.refundTransactionId,
            amount: order.amount,
            itemTitle: order.listingSnapshot?.title || 'Order',
            itemCondition: order.listingSnapshot?.condition,
            buyerName: buyer?.name || order.shippingAddress.fullName,
            buyerEmail: buyer?.email,
            sellerName: seller?.businessName || seller?.name,
            sellerEmail: seller?.email,
            shippingAddress: order.shippingAddress,
          }}
          onClose={() => setPosOpen(false)}
        />
      )}

      {/* Return / Refund Request Modal */}
      {returnModalOpen && order && (
        <div
          onClick={() => setReturnModalOpen(false)}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#06110E]/60 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSubmitRefundRequest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--shadow-float)]"
          >
            <h3 className="font-display text-lg font-extrabold text-[var(--ink)]">
              {order.status === 'delivered'
                ? tr('Request Return & Refund', 'রিটার্ন ও রিফান্ড আবেদন')
                : tr('Request Refund', 'রিফান্ড আবেদন')}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
              {order.status === 'delivered'
                ? tr(
                    'Since this order is already delivered: 1) Submit your reason, 2) Ship the item back to the seller with tracking note, 3) Once the seller confirms receipt, they request Admin to refund your payment.',
                    'পণ্য ডেলিভার হয়ে যাওয়ায়: ১) কারণ লিখুন, ২) ট্র্যাকিং নোটসহ পণ্য সেলারের কাছে ফেরত পাঠান, ৩) সেলার পণ্য পেয়ে কনফার্ম করলে অ্যাডমিন আপনার টাকা রিফান্ড করবেন।',
                  )
                : tr(
                    'Your order has not been delivered yet, so this request goes directly to Admin for review.',
                    'পণ্য এখনো ডেলিভার হয়নি, তাই এই অনুরোধ সরাসরি অ্যাডমিনের কাছে যাবে।',
                  )}
            </p>
            <textarea
              required
              minLength={5}
              rows={3}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              placeholder={tr(
                'Explain the issue (e.g. item damaged, wrong model, defective)...',
                'সমস্যাটি লিখুন (যেমন: পণ্য নষ্ট, ভুল মডেল, ত্রুটি)...',
              )}
              className="mt-4 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={returnBusy}
                onClick={() => setReturnModalOpen(false)}
              >
                {tr('Cancel', 'বাতিল')}
              </Button>
              <Button type="submit" variant="danger" disabled={returnBusy}>
                {returnBusy
                  ? tr('Submitting...', 'পাঠানো হচ্ছে...')
                  : order.status === 'delivered'
                    ? tr('Submit Return Request', 'রিটার্ন আবেদন জমা দিন')
                    : tr('Submit Refund Request', 'রিফান্ড আবেদন জমা দিন')}
              </Button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
