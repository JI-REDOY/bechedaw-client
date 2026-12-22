'use client';

import React, { useEffect, useState } from 'react';
import { CreditCard, Download, Megaphone, Pause, Play, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { KpiCard, StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { CountdownPill } from '@/components/dashboard/CountdownPill';
import { PosReceiptModal } from '@/components/receipt/PosReceiptModal';
import {
  BrandPromoPosModal,
  type BrandPromoPosRecord,
} from '@/components/receipt/BrandPromoPosModal';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatDateLocale, toBanglaDigits } from '@/lib/i18n';
import type { Order, Payment } from '@/types';

export default function AdminTransactionsPage() {
  const { lang, tr, formatPrice } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [tab, setTab] = useState<'orders' | 'promos'>('orders');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [summary, setSummary] = useState({ totalRevenue: 0, paidTransactions: 0 });
  const [promos, setPromos] = useState<BrandPromoPosRecord[]>([]);
  const [promoMeta, setPromoMeta] = useState({ total: 0, totalRevenue: 0, activeCount: 0 });
  const [posOrderId, setPosOrderId] = useState<string | null>(null);
  const [posPromo, setPosPromo] = useState<BrandPromoPosRecord | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const handleTogglePromo = async (promo: BrandPromoPosRecord) => {
    if (togglingId) return;
    setTogglingId(promo._id);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: BrandPromoPosRecord;
      }>(`/brand-promotions/${promo._id}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ isPaused: !promo.isPaused }),
      });
      setPromos((prev) =>
        prev.map((item) =>
          item._id === promo._id ? { ...item, isPaused: Boolean(res.data?.isPaused) } : item,
        ),
      );
      toast.success(
        res.data?.isPaused
          ? tr(`"${promo.brandName}" paused`, `"${promo.brandName}" বন্ধ করা হয়েছে`)
          : tr(`"${promo.brandName}" is now live`, `"${promo.brandName}" এখন লাইভ আছে`),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Could not update status', 'আপডেট করা যায়নি'));
    } finally {
      setTogglingId(null);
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

  const downloadPromoPdf = async (promoId: string) => {
    const token = getStoredJwt();
    const res = await fetch(`${API_BASE_URL}/brand-promotions/${promoId}/receipt`, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      toast.error(tr('Promotion receipt unavailable.', 'প্রমোশন রসিদ পাওয়া যায়নি।'));
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bechedaw-promo-${promoId.slice(-8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    Promise.all([
      apiFetch<{
        success: boolean;
        data: Payment[];
        summary: { totalRevenue: number; paidTransactions: number };
      }>('/payments/admin?limit=50').catch(() => ({
        success: false,
        data: [],
        summary: { totalRevenue: 0, paidTransactions: 0 },
      })),
      apiFetch<{
        success: boolean;
        data: BrandPromoPosRecord[];
        meta?: { total: number; totalRevenue: number; activeCount: number };
      }>('/brand-promotions/admin').catch(() => ({
        success: false,
        data: [],
        meta: { total: 0, totalRevenue: 0, activeCount: 0 },
      })),
    ])
      .then(([payRes, promoRes]) => {
        setPayments(payRes.data || []);
        if (payRes.summary) setSummary(payRes.summary);
        setPromos(promoRes.data || []);
        if (promoRes.meta) setPromoMeta(promoRes.meta);
      })
      .finally(() => setLoading(false));
  }, []);

  const combinedRevenue = summary.totalRevenue + promoMeta.totalRevenue;

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Payment Transactions', 'পেমেন্ট লেনদেন')}
      subtitle={tr(
        'Audit server-verified Stripe orders and brand promotion subscriptions',
        'Stripe অর্ডার পেমেন্ট ও ব্র্যান্ড প্রমোশন সাবস্ক্রিপশন অডিট করুন',
      )}
    >
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-3.5">
        <div className="col-span-2 lg:col-span-1">
          <KpiCard
            label={tr('Verified Platform Revenue', 'যাচাইকৃত মোট আয়')}
            value={formatPrice(combinedRevenue)}
            sub={tr(
              `Orders ${formatPrice(summary.totalRevenue)} · Promos ${formatPrice(promoMeta.totalRevenue)}`,
              `অর্ডার ${formatPrice(summary.totalRevenue)} · প্রমো ${formatPrice(promoMeta.totalRevenue)}`,
            )}
            icon={<CreditCard className="h-4 w-4" />}
          />
        </div>
        <KpiCard
          label={tr('Order Payments', 'অর্ডার পেমেন্ট')}
          value={num(summary.paidTransactions)}
          sub={tr('Unique server-verified TXNs', 'সার্ভার-যাচাইকৃত লেনদেন')}
        />
        <KpiCard
          label={tr('Brand Promotions', 'ব্র্যান্ড প্রমোশন')}
          value={num(promoMeta.total)}
          sub={tr(`${num(promoMeta.activeCount)} active live`, `${num(promoMeta.activeCount)} টি চালু আছে`)}
        />
      </div>

      {/* Tab Switcher */}
      <div className="mb-4 inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 shadow-[var(--shadow-card)]">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            tab === 'orders'
              ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" />
          {tr('Order Payments', 'অর্ডার পেমেন্ট')}
          <span
            className={`rounded-full px-1.5 text-[10px] font-extrabold tabular-nums ${
              tab === 'orders'
                ? 'bg-white/20 text-[var(--brand-ink)]'
                : 'bg-[var(--band)] text-[var(--ink)]'
            }`}
          >
            {num(payments.length)}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('promos')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            tab === 'promos'
              ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <Megaphone className="h-3.5 w-3.5" />
          {tr('Brand Promotions', 'ব্র্যান্ড প্রমোশন')}
          <span
            className={`rounded-full px-1.5 text-[10px] font-extrabold tabular-nums ${
              tab === 'promos'
                ? 'bg-white/20 text-[var(--brand-ink)]'
                : 'bg-[var(--band)] text-[var(--ink)]'
            }`}
          >
            {num(promos.length)}
          </span>
        </button>
      </div>

      {tab === 'orders' ? (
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
                      {(p.status === 'paid' || p.status === 'refunded') && ord?._id && (
                        <div className="flex gap-1.5 pt-1">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => downloadReceipt(ord._id, p.status === 'refunded')}
                            className="flex-1"
                          >
                            <Download className="h-3.5 w-3.5" />{' '}
                            {p.status === 'refunded' ? 'Refund PDF' : 'PDF'}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setPosOrderId(ord._id)}
                            className="flex-1"
                          >
                            <Printer className="h-3.5 w-3.5" />{' '}
                            {p.status === 'refunded' ? 'Refund POS' : 'POS'}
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
                            {(p.status === 'paid' || p.status === 'refunded') && ord?._id ? (
                              <div className="flex justify-end gap-1.5">
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => downloadReceipt(ord._id, p.status === 'refunded')}
                                >
                                  <Download className="h-3.5 w-3.5" />{' '}
                                  {p.status === 'refunded' ? 'Refund PDF' : 'PDF'}
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => setPosOrderId(ord._id)}
                                >
                                  <Printer className="h-3.5 w-3.5" />{' '}
                                  {p.status === 'refunded' ? 'Refund POS' : 'POS'}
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
      ) : (
        <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--muted)]">Loading brand promotions...</div>
          ) : promos.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--muted)]">
              {tr('No brand promotion payments yet.', 'এখনো কোনো ব্র্যান্ড প্রমোশন পেমেন্ট নেই।')}
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="divide-y divide-[var(--border-soft)] md:hidden">
                {promos.map((p) => {
                  const seller = p.sellerId && typeof p.sellerId === 'object' ? p.sellerId : null;
                  return (
                    <div key={p._id} className="space-y-2 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-extrabold text-[var(--ink)]">
                            {p.brandName}
                          </div>
                          <div className="font-mono text-[10.5px] font-bold break-all text-[var(--brand-text)]">
                            {p.transactionId || p._id.slice(-8).toUpperCase()}
                          </div>
                        </div>
                        <span className="font-price shrink-0 text-[15px] font-extrabold text-[var(--ink)]">
                          {formatPrice(p.amount)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[var(--muted)]">
                          {seller?.name || 'Seller'} &middot; {num(p.durationDays)}d
                        </span>
                        <CountdownPill expiresAt={p.expiresAt} compact />
                      </div>
                      <div className="flex gap-1.5 pt-1">
                        {p.expiresAt && new Date(p.expiresAt) > new Date() && (
                          <button
                            type="button"
                            disabled={togglingId === p._id}
                            onClick={() => void handleTogglePromo(p)}
                            className={`inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border text-[11px] font-extrabold transition disabled:opacity-60 ${
                              p.isPaused
                                ? 'border-[var(--border)] bg-[var(--band)] text-[var(--muted)]'
                                : 'border-[var(--brand)]/35 bg-[var(--brand-soft)] text-[var(--brand-text)]'
                            }`}
                          >
                            {p.isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                            {p.isPaused ? tr('Off', 'বন্ধ') : tr('Live', 'চালু')}
                          </button>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void downloadPromoPdf(p._id)}
                          className="flex-1"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setPosPromo(p)}
                          className="flex-1"
                        >
                          <Printer className="h-3.5 w-3.5" /> POS
                        </Button>
                      </div>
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
                      <th className="px-4 py-3.5">{tr('Brand / Seller', 'ব্র্যান্ড / সেলার')}</th>
                      <th className="px-4 py-3.5">{tr('Plan', 'প্ল্যান')}</th>
                      <th className="px-4 py-3.5">{tr('Amount', 'পরিমাণ')}</th>
                      <th className="px-4 py-3.5">{tr('Remaining', 'বাকি সময়')}</th>
                      <th className="px-4 py-3.5">{tr('Visibility', 'অবস্থা')}</th>
                      <th className="px-4 py-3.5">{tr('Date', 'তারিখ')}</th>
                      <th className="px-4 py-3.5 text-right">{tr('Receipts', 'রসিদ')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-soft)]">
                    {promos.map((p) => {
                      const seller = p.sellerId && typeof p.sellerId === 'object' ? p.sellerId : null;
                      return (
                        <tr key={p._id} className="hover:bg-[var(--surface-soft)]">
                          <td className="px-4 py-3.5 font-mono text-xs font-bold text-[var(--brand-text)]">
                            {p.transactionId || p._id.slice(-8).toUpperCase()}
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <div className="font-bold text-[var(--ink)]">{p.brandName}</div>
                            <div className="text-[var(--muted)]">
                              {seller?.name || 'Seller'} {seller?.email ? `· ${seller.email}` : ''}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs font-bold text-[var(--ink)]">
                            {num(p.durationDays)} {lang === 'bn' ? 'দিন' : 'days'}
                          </td>
                          <td className="font-price px-4 py-3.5 font-extrabold text-[var(--ink)]">
                            {formatPrice(p.amount)}
                          </td>
                          <td className="px-4 py-3.5">
                            <CountdownPill expiresAt={p.expiresAt} />
                          </td>
                          <td className="px-4 py-3.5">
                            {p.expiresAt && new Date(p.expiresAt) > new Date() ? (
                              <button
                                type="button"
                                disabled={togglingId === p._id}
                                onClick={() => void handleTogglePromo(p)}
                                className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-extrabold transition disabled:opacity-60 ${
                                  p.isPaused
                                    ? 'border-[var(--border)] bg-[var(--band)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--brand-text)]'
                                    : 'border-[var(--brand)]/35 bg-[var(--brand-soft)] text-[var(--brand-text)] hover:bg-[var(--brand)] hover:text-[var(--brand-ink)]'
                                }`}
                              >
                                {p.isPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                                {p.isPaused ? tr('Paused · On', 'বন্ধ · চালু') : tr('Live · Off', 'চালু · বন্ধ')}
                              </button>
                            ) : (
                              <span className="text-[11px] text-[var(--muted)]">{tr('Expired', 'মেয়াদ শেষ')}</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[var(--muted)]">
                            {formatDateLocale(p.createdAt, lang)}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex justify-end gap-1.5">
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => void downloadPromoPdf(p._id)}
                              >
                                <Download className="h-3.5 w-3.5" /> PDF
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setPosPromo(p)}
                              >
                                <Printer className="h-3.5 w-3.5" /> POS
                              </Button>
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
      )}

      <PosReceiptModal
        open={Boolean(posOrderId)}
        orderId={posOrderId}
        viewerRole="admin"
        allowRoleSwitch
        onClose={() => setPosOrderId(null)}
      />
      <BrandPromoPosModal
        open={Boolean(posPromo)}
        promo={posPromo}
        viewerRole="admin"
        onClose={() => setPosPromo(null)}
      />
    </DashboardShell>
  );
}
