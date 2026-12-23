'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Eye, Printer, RotateCcw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { PosReceiptModal } from '@/components/receipt/PosReceiptModal';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useHighlightParam } from '@/hooks/useHighlightParam';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import type { Order } from '@/types';

export default function AdminOrdersPage() {
  const { tr, formatPrice } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [refundTarget, setRefundTarget] = useState<Order | null>(null);
  const [posOrderId, setPosOrderId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const highlightId = useHighlightParam(!loading && orders.length > 0);

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '50' });
      if (search.trim()) qs.set('search', search.trim());
      if (status) qs.set('status', status);
      if (paymentStatus) qs.set('paymentStatus', paymentStatus);
      if (fromDate) qs.set('fromDate', fromDate);
      if (toDate) qs.set('toDate', `${toDate}T23:59:59.999Z`);
      const res = await apiFetch<{ success: boolean; data: Order[] }>(
        `/orders/admin/all?${qs.toString()}`,
      );
      setOrders(res.data || []);
    } catch {
      if (!silent) setOrders([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, status, paymentStatus, fromDate, toDate]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);
  useLiveRefresh(() => loadOrders(true));

  const processRefund = async () => {
    if (!refundTarget) return;
    setBusy(true);
    try {
      await apiFetch(`/orders/admin/${refundTarget._id}/refund`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: 'Refund approved by platform administrator.' }),
      });
      toast.success(
        tr(
          'Order refunded! Refund POS & PDF receipt are ready.',
          'রিফান্ড সম্পন্ন হয়েছে! রিফান্ড POS ও PDF রসিদ তৈরি হয়েছে।',
        ),
      );
      setRefundTarget(null);
      void loadOrders(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Refund failed');
    } finally {
      setBusy(false);
    }
  };

  const downloadReceipt = async (orderId: string, isRefunded: boolean) => {
    const token = getStoredJwt();
    const res = await fetch(`${API_BASE_URL}/orders/${orderId}/receipt`, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      toast.error(tr('Receipt unavailable.', 'রসিদ পাওয়া যায়নি।'));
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
      roleScope="admin"
      title={tr('Manage Orders & Refunds', 'অর্ডার ও রিফান্ড পরিচালনা')}
      subtitle={tr(
        'Search platform orders by ID or buyer, filter by payment status, and resolve refunds',
        'অর্ডার আইডি বা ক্রেতা দিয়ে খুঁজুন, পেমেন্ট ফিল্টার ও রিফান্ড সমাধান করুন',
      )}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID, item, or buyer..."
            className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
        >
          <option value="">All Order Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
        </select>
        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className="h-10 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
        >
          <option value="">All Payment Status</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
        <div className="flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 shadow-[var(--shadow-card)]">
          <span className="text-[10.5px] font-bold uppercase text-[var(--subtle)]">{tr('From', 'হতে')}</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="Filter from date"
            className="bg-transparent text-xs font-semibold text-[var(--ink)] focus:outline-none"
          />
          <span className="text-[10.5px] font-bold uppercase text-[var(--subtle)]">{tr('To', 'পর্যন্ত')}</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="Filter to date"
            className="bg-transparent text-xs font-semibold text-[var(--ink)] focus:outline-none"
          />
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
              }}
              className="ml-1 rounded-full bg-[var(--band)] px-2 py-0.5 text-[10px] font-bold text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              {tr('Clear', 'মুছুন')}
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">No orders found.</div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-[var(--border-soft)] md:hidden">
              {orders.map((o) => {
                const buyer = typeof o.buyerId === 'object' ? o.buyerId : null;
                const seller = typeof o.sellerId === 'object' ? o.sellerId : null;
                const needsAction =
                  (o.refundRequested && !['refunded', 'cancelled'].includes(o.status)) ||
                  (o.returnStage === 'return_received' && o.status !== 'refunded');
                return (
                  <div
                    key={o._id}
                    data-highlight-id={o._id}
                    className={`space-y-2.5 p-4 transition-colors ${needsAction ? 'action-needed-row' : ''} ${highlightId === o._id ? 'notif-highlight' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="line-clamp-2 text-sm font-bold text-[var(--ink)]">
                          {o.listingSnapshot?.title}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--muted)]">
                          #{o._id.slice(-8).toUpperCase()}
                          {o.refundRequested && (
                            <span
                              className={`ml-2 font-sans font-bold ${
                                o.returnStage === 'return_received'
                                  ? 'text-[#0D4B3F] dark:text-[#5CE0C1]'
                                  : 'text-[#B45309] dark:text-[#FCD34D]'
                              }`}
                            >
                              •{' '}
                              {o.returnStage === 'return_received'
                                ? 'Seller Confirmed — Ready to Refund'
                                : o.returnStage === 'return_shipped'
                                  ? 'Return Shipped by Buyer'
                                  : 'Return Requested (Wait Buyer Ship)'}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-price shrink-0 text-[15px] font-extrabold text-[var(--brand-text)]">
                        {formatPrice(o.amount)}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      <strong className="text-[var(--ink)]">{buyer?.name || 'Buyer'}</strong> &rarr;{' '}
                      {seller?.businessName || seller?.name || 'Seller'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <StatusBadge status={o.paymentStatus} />
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      <Link href={`/dashboard/user/orders/${o._id}`} className="flex-1 min-w-[84px]">
                        <Button variant="secondary" size="sm" className="w-full">
                          <Eye className="h-3.5 w-3.5" /> View
                        </Button>
                      </Link>
                      {(o.paymentStatus === 'paid' || o.paymentStatus === 'refunded') && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void downloadReceipt(o._id, o.paymentStatus === 'refunded')}
                          >
                            <Download className="h-3.5 w-3.5" />{' '}
                            {o.paymentStatus === 'refunded' ? 'Refund PDF' : 'PDF'}
                          </Button>
                          <Button variant="secondary" size="sm" onClick={() => setPosOrderId(o._id)}>
                            <Printer className="h-3.5 w-3.5" />{' '}
                            {o.paymentStatus === 'refunded' ? 'Refund POS' : 'POS'}
                          </Button>
                        </>
                      )}
                      {o.paymentStatus === 'paid' && o.status !== 'refunded' && (
                        <Button
                          variant="dangerOutline"
                          size="sm"
                          onClick={() => setRefundTarget(o)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Refund
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[840px] text-left text-sm tabular-nums">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">Order / Item</th>
                  <th className="px-4 py-3.5">Buyer &rarr; Seller</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {orders.map((o) => {
                  const buyer = typeof o.buyerId === 'object' ? o.buyerId : null;
                  const seller = typeof o.sellerId === 'object' ? o.sellerId : null;
                  const needsAction =
                    (o.refundRequested && !['refunded', 'cancelled'].includes(o.status)) ||
                    (o.returnStage === 'return_received' && o.status !== 'refunded');
                  return (
                    <tr
                      key={o._id}
                      data-highlight-id={o._id}
                      className={`hover:bg-[var(--surface-soft)] transition-colors ${needsAction ? 'action-needed-row' : ''} ${highlightId === o._id ? 'notif-highlight' : ''}`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="max-w-[230px] truncate font-bold text-[var(--ink)]">
                          {o.listingSnapshot?.title}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--muted)]">
                          #{o._id.slice(-8).toUpperCase()}
                          {o.refundRequested && (
                            <span
                              className={`ml-2 font-sans font-bold ${
                                o.returnStage === 'return_received'
                                  ? 'text-[#0D4B3F] dark:text-[#5CE0C1]'
                                  : 'text-[#B45309] dark:text-[#FCD34D]'
                              }`}
                            >
                              •{' '}
                              {o.returnStage === 'return_received'
                                ? 'Seller Confirmed — Ready to Refund'
                                : o.returnStage === 'return_shipped'
                                  ? 'Return Shipped by Buyer'
                                  : 'Return Requested (Wait Buyer Ship)'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-semibold text-[var(--ink)]">{buyer?.name || 'Buyer'}</div>
                        <div className="text-[var(--muted)]">
                          &rarr; {seller?.businessName || seller?.name || 'Seller'}
                        </div>
                      </td>
                      <td className="font-price px-4 py-3.5 font-extrabold text-[var(--brand-text)]">
                        {formatPrice(o.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={o.paymentStatus} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <Link href={`/dashboard/user/orders/${o._id}`}>
                            <Button variant="secondary" size="sm">
                              <Eye className="h-3.5 w-3.5" /> View
                            </Button>
                          </Link>
                          {(o.paymentStatus === 'paid' || o.paymentStatus === 'refunded') && (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => void downloadReceipt(o._id, o.paymentStatus === 'refunded')}
                              >
                                <Download className="h-3.5 w-3.5" />{' '}
                                {o.paymentStatus === 'refunded' ? 'Refund PDF' : 'PDF'}
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setPosOrderId(o._id)}
                              >
                                <Printer className="h-3.5 w-3.5" />{' '}
                                {o.paymentStatus === 'refunded' ? 'Refund POS' : 'POS'}
                              </Button>
                            </>
                          )}
                          {o.paymentStatus === 'paid' && o.status !== 'refunded' && (
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              onClick={() => setRefundTarget(o)}
                            >
                              <RotateCcw className="h-3.5 w-3.5" /> Refund
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(refundTarget)}
        title="Approve refund for this order?"
        description={`This will mark order #${refundTarget?._id.slice(-8).toUpperCase()} (${formatPrice(refundTarget?.amount || 0)}) as refunded and notify both buyer and seller.`}
        confirmLabel="Process Refund"
        loading={busy}
        onConfirm={processRefund}
        onCancel={() => setRefundTarget(null)}
      />
      <PosReceiptModal
        open={Boolean(posOrderId)}
        orderId={posOrderId}
        viewerRole="admin"
        allowRoleSwitch
        onClose={() => setPosOrderId(null)}
      />
    </DashboardShell>
  );
}
