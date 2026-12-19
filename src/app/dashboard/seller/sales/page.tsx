'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Eye, Printer, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SellerApprovalGate } from '@/components/dashboard/SellerApprovalGate';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { PosReceiptModal } from '@/components/receipt/PosReceiptModal';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { Order } from '@/types';

export default function SellerSalesPage() {
  const { tr, formatPrice } = useLanguage();
  const [sales, setSales] = useState<Order[]>([]);
  const [posOrderId, setPosOrderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadSales = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Order[] }>('/orders/my-sales');
      setSales(res.data || []);
    } catch {
      setSales([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);

  const markShipped = async (id: string) => {
    try {
      await apiFetch(`/orders/${id}/ship`, {
        method: 'PATCH',
        body: JSON.stringify({ note: 'Dispatched via courier by seller.' }),
      });
      toast.success('Order marked as shipped!');
      void loadSales();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const markDelivered = async (id: string) => {
    try {
      await apiFetch(`/orders/${id}/deliver`, { method: 'PATCH' });
      toast.success('Order marked as delivered!');
      void loadSales();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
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
            <div className="overflow-x-auto">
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
                    return (
                      <tr key={order._id} className="hover:bg-[var(--surface-soft)]">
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
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex justify-end gap-1.5">
                            <Link href={`/dashboard/user/orders/${order._id}`}>
                              <Button variant="secondary" size="sm">
                                <Eye className="h-3.5 w-3.5" /> View
                              </Button>
                            </Link>
                            {order.paymentStatus === 'paid' && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setPosOrderId(order._id)}
                              >
                                <Printer className="h-3.5 w-3.5" /> POS
                              </Button>
                            )}
                            {order.paymentStatus === 'paid' && order.status === 'confirmed' && (
                              <Button size="sm" onClick={() => markShipped(order._id)}>
                                <Truck className="h-3.5 w-3.5" /> Ship
                              </Button>
                            )}
                            {order.paymentStatus === 'paid' && order.status === 'shipped' && (
                              <Button
                                variant="accent"
                                size="sm"
                                onClick={() => markDelivered(order._id)}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Deliver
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
