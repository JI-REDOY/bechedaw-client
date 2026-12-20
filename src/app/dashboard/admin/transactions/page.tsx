'use client';

import React, { useEffect, useState } from 'react';
import { CreditCard, Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { KpiCard, StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { PosReceiptModal } from '@/components/receipt/PosReceiptModal';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatDateLocale, toBanglaDigits } from '@/lib/i18n';
import type { Order, Payment } from '@/types';

export default function AdminTransactionsPage() {
  const { lang, tr, formatPrice } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState({ totalRevenue: 0, paidTransactions: 0 });
  const [posOrderId, setPosOrderId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const downloadReceipt = async (orderId: string) => {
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
    a.download = `bechedaw-receipt-${orderId.slice(-8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    apiFetch<{
      success: boolean;
      data: Payment[];
      summary: { totalRevenue: number; paidTransactions: number };
    }>('/payments/admin?limit=50')
      .then((res) => {
        setPayments(res.data || []);
        if (res.summary) setSummary(res.summary);
      })
      .catch(() => setPayments([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Payment Transactions', 'পেমেন্ট লেনদেন')}
      subtitle={tr(
        'Audit server-verified Stripe and SSLCommerz payments across Bechedaw.com',
        'Stripe ও SSLCommerz-এর সার্ভার-যাচাইকৃত সকল লেনদেন দেখুন',
      )}
    >
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-3.5">
        <div className="col-span-2 lg:col-span-1">
          <KpiCard
            label={tr('Verified Platform Revenue', 'যাচাইকৃত মোট আয়')}
            value={formatPrice(summary.totalRevenue)}
            sub={tr('Sum of all paid transactions', 'সকল পরিশোধিত লেনদেনের যোগফল')}
            icon={<CreditCard className="h-4 w-4" />}
          />
        </div>
        <KpiCard
          label={tr('Successful Payments', 'সফল পেমেন্ট')}
          value={num(summary.paidTransactions)}
          sub={tr('Unique server-verified TXNs', 'সার্ভার-যাচাইকৃত লেনদেন')}
        />
        <KpiCard
          label={tr('Total Payment Logs', 'মোট লেনদেন লগ')}
          value={num(payments.length)}
          sub={tr('Including pending/failed', 'পেন্ডিং/ব্যর্থসহ')}
        />
      </div>

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading transactions...</div>
        ) : payments.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">No transactions recorded yet.</div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-[var(--border-soft)] md:hidden">
              {payments.map((p) => {
                const ord = typeof p.orderId === 'object' ? (p.orderId as Order) : null;
                const buyer = ord && typeof ord.buyerId === 'object' ? ord.buyerId : null;
                const seller = ord && typeof ord.sellerId === 'object' ? ord.sellerId : null;
                return (
                  <div key={p._id} className="space-y-2 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold break-all text-[var(--brand-text)]">
                          {p.transactionId}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                          {ord ? `#${ord._id.slice(-8).toUpperCase()}` : String(p.orderId)} &middot;{' '}
                          {formatDateLocale(p.createdAt, lang)}
                        </div>
                      </div>
                      <span className="font-price shrink-0 text-[15px] font-extrabold text-[var(--ink)]">
                        {formatPrice(p.amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--muted)]">
                        {buyer?.name || 'Buyer'} &rarr; {seller?.businessName || seller?.name || 'Seller'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-[var(--band)] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[var(--ink)]">
                          {p.method}
                        </span>
                        <StatusBadge status={p.status} />
                      </div>
                    </div>
                    {p.status === 'paid' && ord?._id && (
                      <div className="flex gap-1.5 pt-1">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => downloadReceipt(ord._id)}
                          className="flex-1"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setPosOrderId(ord._id)}
                          className="flex-1"
                        >
                          <Printer className="h-3.5 w-3.5" /> POS
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-left text-sm tabular-nums">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">Transaction ID</th>
                  <th className="px-4 py-3.5">Order / Parties</th>
                  <th className="px-4 py-3.5">Method</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5 text-right">{tr('Receipts', 'রসিদ')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {payments.map((p) => {
                  const ord = typeof p.orderId === 'object' ? (p.orderId as Order) : null;
                  const buyer = ord && typeof ord.buyerId === 'object' ? ord.buyerId : null;
                  const seller = ord && typeof ord.sellerId === 'object' ? ord.sellerId : null;
                  return (
                    <tr key={p._id} className="hover:bg-[var(--surface-soft)]">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[var(--brand-text)]">
                        {p.transactionId}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-bold text-[var(--ink)]">
                          {ord ? `#${ord._id.slice(-8).toUpperCase()}` : String(p.orderId)}
                        </div>
                        <div className="text-[var(--muted)]">
                          {buyer?.name || 'Buyer'} &rarr; {seller?.businessName || seller?.name || 'Seller'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold uppercase text-[var(--ink)]">
                        {p.method}
                      </td>
                      <td className="font-price px-4 py-3.5 font-extrabold text-[var(--ink)]">
                        {formatPrice(p.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--muted)]">
                        {formatDateLocale(p.createdAt, lang)}
                      </td>
                      <td className="px-4 py-3.5">
                        {p.status === 'paid' && ord?._id ? (
                          <div className="flex justify-end gap-1.5">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => downloadReceipt(ord._id)}
                            >
                              <Download className="h-3.5 w-3.5" /> PDF
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setPosOrderId(ord._id)}
                            >
                              <Printer className="h-3.5 w-3.5" /> POS
                            </Button>
                          </div>
                        ) : (
                          <span className="block text-right text-xs text-[var(--subtle)]">—</span>
                        )}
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
