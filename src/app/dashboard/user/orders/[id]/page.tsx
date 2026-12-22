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

  const handleRequestRefund = async () => {
    if (!data?.order) return;
    try {
      await apiFetch(`/orders/${data.order._id}/refund-request`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Buyer requested refund review from Order Details' }),
      });
      toast.success('Refund request sent to platform administrators.');
      void loadOrder();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to request refund');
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
                      <Button variant="dangerOutline" size="sm" onClick={handleRequestRefund}>
                        <RotateCcw className="h-3.5 w-3.5" /> Request Refund
                      </Button>
                    )}
                </div>
              </div>
            </div>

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
              <div id="review" className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
                <h3 className="text-base font-extrabold text-[var(--ink)]">Seller Review</h3>
                {data?.review ? (
                  <div className="mt-3 rounded-xl bg-[var(--surface-soft)] p-4">
                    <div className="text-sm font-bold text-[var(--accent)]">
                      {'★'.repeat(data.review.rating)} ({data.review.rating}/5)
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
    </DashboardShell>
  );
}
