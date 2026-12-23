'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Download, Eye, Printer, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SellerApprovalGate } from '@/components/dashboard/SellerApprovalGate';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { PosReceiptModal } from '@/components/receipt/PosReceiptModal';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useHighlightParam } from '@/hooks/useHighlightParam';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import type { Order } from '@/types';

export default function SellerSalesPage() {
  const { tr, formatPrice } = useLanguage();
  const [sales, setSales] = useState<Order[]>([]);
  const [posOrderId, setPosOrderId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const highlightId = useHighlightParam(!loading && sales.length > 0);

  const loadSales = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Order[] }>('/orders/my-sales');
      setSales(res.data || []);
    } catch {
      if (!silent) setSales([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);
  useLiveRefresh(() => loadSales(true));

  const markShipped = async (id: string) => {
    setBusyId(id);
    try {
      await apiFetch(`/orders/${id}/ship`, {
        method: 'PATCH',
        body: JSON.stringify({ note: 'Dispatched via courier by seller.' }),
      });
      toast.success('Order marked as shipped!');
      void loadSales(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const markDelivered = async (id: string) => {
    setBusyId(id);
    try {
      await apiFetch(`/orders/${id}/deliver`, { method: 'PATCH' });
      toast.success('Order marked as delivered!');
      void loadSales(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const downloadReceipt = async (orderId: string, isRefunded = false) => {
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
      roleScope="seller"
      title={tr('My Sales', 'আমার বিক্রি')}
      subtitle={tr(
        'Orders received for your listings — mark paid orders as shipped or delivered',
        'প্রাপ্ত অর্ডারগুলো পরিচালনা করুন ও শিপমেন্ট স্ট্যাটাস আপডেট করুন',
      )}
    >
      <SellerApprovalGate>
        <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--muted)]">Loading sales...</div>
          ) : sales.length === 0 ? (
            <div className="p-12 text-center text-sm text-[var(--muted)]">No sales received yet.</div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="divide-y divide-[var(--border-soft)] md:hidden">
                {sales.map((order) => {
                  const buyer = typeof order.buyerId === 'object' ? order.buyerId : null;
                  const needsAction =
                    (order.status === 'confirmed' && order.paymentStatus === 'paid') ||
                    order.returnStage === 'return_shipped';
                  return (
                    <div
                      key={order._id}
                      data-highlight-id={order._id}
                      className={`space-y-2.5 p-4 transition-colors ${needsAction ? 'action-needed-row' : ''} ${highlightId === order._id ? 'notif-highlight' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="line-clamp-2 text-sm font-bold text-[var(--ink)]">
                            {order.listingSnapshot?.title}
                          </div>
                          <div className="font-mono text-[11px] text-[var(--muted)]">
                            #{order._id.slice(-8).toUpperCase()}
                          </div>
                        </div>
                        <span className="font-price shrink-0 text-[15px] font-extrabold text-[var(--brand-text)]">
                          {formatPrice(order.amount)}
                        </span>
                      </div>
                      <div className="rounded-xl bg-[var(--band)] px-3 py-2 text-xs">
                        <div className="font-bold text-[var(--ink)]">
                          {buyer?.name || order.shippingAddress.fullName}
                        </div>
                        <div className="text-[var(--muted)]">
                          {order.shippingAddress.city} &middot; {order.shippingAddress.phone}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={order.paymentStatus} />
                        <StatusBadge status={order.status} />
                        {order.refundRequested && (
                          <span className="rounded-full border border-[#F2B142]/60 bg-[#FFF6E0] px-2 py-0.5 text-[10px] font-extrabold text-[#6B4300] dark:bg-[#312510] dark:text-[#FCE096]">
                            {order.returnStage === 'return_received'
                              ? tr('Admin Refund Pending', 'অ্যাডমিন রিফান্ড অপেক্ষায়')
                              : order.returnStage === 'return_shipped'
                                ? tr('Return Shipped — Confirm', 'রিটার্ন আসছে — কনফার্ম করুন')
                                : tr('Return Requested', 'রিটার্ন আবেদন')}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        <Link href={`/dashboard/user/orders/${order._id}`} className="flex-1 min-w-[88px]">
                          <Button variant="secondary" size="sm" className="w-full">
                            <Eye className="h-3.5 w-3.5" /> {tr('View', 'দেখুন')}
                          </Button>
                        </Link>
                        {(order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') && (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => void downloadReceipt(order._id, order.paymentStatus === 'refunded')}
                            >
                              <Download className="h-3.5 w-3.5" />{' '}
                              {order.paymentStatus === 'refunded' ? 'Refund PDF' : 'PDF'}
                            </Button>
                            <Button variant="secondary" size="sm" onClick={() => setPosOrderId(order._id)}>
                              <Printer className="h-3.5 w-3.5" />{' '}
                              {order.paymentStatus === 'refunded' ? 'Refund POS' : 'POS'}
                            </Button>
                          </>
                        )}
                        {order.paymentStatus === 'paid' && order.status === 'confirmed' && (
                          <Button
                            size="sm"
                            disabled={busyId === order._id}
                            onClick={() => markShipped(order._id)}
                            className="flex-1"
                          >
                            <Truck className="h-3.5 w-3.5" />{' '}
                            {busyId === order._id ? '...' : tr('Ship', 'পাঠান')}
                          </Button>
                        )}
                        {order.paymentStatus === 'paid' && order.status === 'shipped' && (
                          <Button
                            variant="accent"
                            size="sm"
                            disabled={busyId === order._id}
                            onClick={() => markDelivered(order._id)}
                            className="flex-1"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                            {busyId === order._id ? '...' : tr('Deliver', 'ডেলিভার')}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[780px] text-left text-sm tabular-nums">
                <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3.5">{tr('Item', 'পণ্য')}</th>
                    <th className="px-4 py-3.5">{tr('Buyer', 'ক্রেতা')}</th>
                    <th className="px-4 py-3.5">{tr('Amount', 'পরিমাণ')}</th>
                    <th className="px-4 py-3.5">{tr('Payment', 'পেমেন্ট')}</th>
                    <th className="px-4 py-3.5">{tr('Status', 'অবস্থা')}</th>
                    <th className="px-4 py-3.5 text-right">{tr('Actions', 'অ্যাকশন')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {sales.map((order) => {
                    const buyer = typeof order.buyerId === 'object' ? order.buyerId : null;
                    const needsAction =
                      (order.status === 'confirmed' && order.paymentStatus === 'paid') ||
                      order.returnStage === 'return_shipped';
                    return (
                      <tr
                        key={order._id}
                        data-highlight-id={order._id}
                        className={`hover:bg-[var(--surface-soft)] transition-colors ${needsAction ? 'action-needed-row' : ''} ${highlightId === order._id ? 'notif-highlight' : ''}`}
                      >
                        <td className="px-4 py-3.5">
                          <div className="max-w-[230px] truncate font-bold text-[var(--ink)]">
                            {order.listingSnapshot?.title}
                          </div>
                          <div className="font-mono text-[11px] text-[var(--muted)]">
                            #{order._id.slice(-8).toUpperCase()}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[var(--ink)]">
                            {buyer?.name || order.shippingAddress.fullName}
                          </div>
                          <div className="text-xs text-[var(--muted)]">
                            {order.shippingAddress.city} &middot; {order.shippingAddress.phone}
                          </div>
                        </td>
                        <td className="font-price px-4 py-3.5 font-extrabold text-[var(--brand-text)]">
                          {formatPrice(order.amount)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={order.paymentStatus} />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={order.status} />
                            {order.refundRequested && (
                              <span className="rounded-full border border-[#F2B142]/60 bg-[#FFF6E0] px-2 py-0.5 text-[10px] font-extrabold text-[#6B4300] dark:bg-[#312510] dark:text-[#FCE096]">
                                {order.returnStage === 'return_received'
                                  ? tr('Admin Refund Pending', 'অ্যাডমিন রিফান্ড অপেক্ষায়')
                                  : order.returnStage === 'return_shipped'
                                    ? tr('Return Shipped', 'রিটার্ন আসছে')
                                    : tr('Return Requested', 'রিটার্ন আবেদন')}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <Link href={`/dashboard/user/orders/${order._id}`}>
                              <Button variant="secondary" size="sm">
                                <Eye className="h-3.5 w-3.5" /> View
                              </Button>
                            </Link>
                            {(order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') && (
                              <>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => void downloadReceipt(order._id, order.paymentStatus === 'refunded')}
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
                            {order.paymentStatus === 'paid' && order.status === 'confirmed' && (
                              <Button
                                size="sm"
                                disabled={busyId === order._id}
                                onClick={() => markShipped(order._id)}
                              >
                                <Truck className="h-3.5 w-3.5" /> {busyId === order._id ? '...' : 'Ship'}
                              </Button>
                            )}
                            {order.paymentStatus === 'paid' && order.status === 'shipped' && (
                              <Button
                                variant="accent"
                                size="sm"
                                disabled={busyId === order._id}
                                onClick={() => markDelivered(order._id)}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> {busyId === order._id ? '...' : 'Deliver'}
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
      </SellerApprovalGate>

      <PosReceiptModal
        open={Boolean(posOrderId)}
        orderId={posOrderId}
        viewerRole="seller"
        onClose={() => setPosOrderId(null)}
      />
    </DashboardShell>
  );
}
