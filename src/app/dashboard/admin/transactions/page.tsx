'use client';

import React, { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { KpiCard, StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/utils';
import type { Order, Payment } from '@/types';

export default function AdminTransactionsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState({ totalRevenue: 0, paidTransactions: 0 });
  const [loading, setLoading] = useState(true);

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
      title="Payment Transactions"
      subtitle="Audit server-verified Stripe and SSLCommerz payments across Bechedaw.com"
    >
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-3.5">
        <div className="col-span-2 lg:col-span-1">
          <KpiCard
            label="Verified Platform Revenue"
            value={formatBDT(summary.totalRevenue)}
            sub="Sum of all paid transactions"
            icon={<CreditCard className="h-4 w-4" />}
          />
        </div>
        <KpiCard
          label="Successful Payments"
          value={summary.paidTransactions}
          sub="Unique server-verified TXNs"
        />
        <KpiCard label="Total Payment Logs" value={payments.length} sub="Including pending/failed" />
      </div>

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading transactions...</div>
        ) : payments.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">No transactions recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm tabular-nums">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">Transaction ID</th>
                  <th className="px-4 py-3.5">Order / Parties</th>
                  <th className="px-4 py-3.5">Method</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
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
                      <td className="px-4 py-3.5 font-extrabold text-[var(--ink)]">
                        {formatBDT(p.amount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--muted)]">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
