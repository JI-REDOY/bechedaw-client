'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Download, Eye, Star, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { formatBDT } from '@/lib/utils';
import type { Order } from '@/types';

export function MyOrdersView({ roleScope = 'user' }: { roleScope?: 'user' | 'seller' }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Order[] }>('/orders/my-purchases');
      setOrders(res.data || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const markDelivered = async (id: string) => {
    try {
      await apiFetch(`/orders/${id}/deliver`, { method: 'PATCH' });
      toast.success('Order confirmed as delivered! You can now leave a review.');
      void loadOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update order');
    }
  };

  const handleCancelOrder = async () => {
    if (!cancelId) return;
    setBusy(true);
    try {
      await apiFetch(`/orders/${cancelId}/cancel`, { method: 'PATCH' });
      toast.success('Unpaid order cancelled.');
      setCancelId(null);
      void loadOrders();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not cancel order');
    } finally {
      setBusy(false);
    }
  };

  const downloadReceipt = async (orderId: string) => {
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
    a.download = `bechedaw-receipt-${orderId.slice(-8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardShell
      roleScope={roleScope}
      title={roleScope === 'seller' ? 'My Purchases' : 'My Orders'}
      subtitle="Track payments, delivery progress, receipts, and reviews"
    >
      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading your orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-bold text-[var(--ink)]">No orders placed yet</p>
            <Link href="/listings" className="mt-4 inline-block">
              <Button>Browse Marketplace</Button>
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm tabular-nums">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">Order / Item</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Payment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-[var(--surface-soft)]">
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
                            {new Date(order.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-extrabold text-[var(--brand-text)]">
                      {formatBDT(order.amount)}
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
                            <Eye className="h-3.5 w-3.5" /> Details
                          </Button>
                        </Link>
                        {order.paymentStatus === 'paid' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => downloadReceipt(order._id)}
                          >
                            <Download className="h-3.5 w-3.5" /> PDF
                          </Button>
                        )}
                        {order.paymentStatus === 'paid' && order.status === 'shipped' && (
                          <Button size="sm" onClick={() => markDelivered(order._id)}>
                            <CheckCircle2 className="h-3.5 w-3.5" /> Delivered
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
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => setCancelId(order._id)}
                          >
                            <XCircle className="h-3.5 w-3.5" /> Cancel
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
    </DashboardShell>
  );
}
