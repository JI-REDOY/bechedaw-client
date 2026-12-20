'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Megaphone, Pause, Play, Printer, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { MyOrdersView } from '@/components/dashboard/MyOrdersView';
import { CountdownPill } from '@/components/dashboard/CountdownPill';
import {
  BrandPromoPosModal,
  type BrandPromoPosRecord,
} from '@/components/receipt/BrandPromoPosModal';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatDateLocale, formatNumberLocale } from '@/lib/i18n';

export default function SellerPurchasesPage() {
  const { lang, tr, formatPrice } = useLanguage();
  const [tab, setTab] = useState<'orders' | 'promos'>('orders');
  const [promos, setPromos] = useState<BrandPromoPosRecord[]>([]);
  const [promosLoading, setPromosLoading] = useState(true);
  const [posPromo, setPosPromo] = useState<BrandPromoPosRecord | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleTogglePromo = async (promo: BrandPromoPosRecord) => {
    if (togglingId) return;
    setTogglingId(promo._id);
    try {
      const res = await apiFetch<{
        success: boolean;
        message?: string;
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

  const loadPromos = useCallback(() => {
    setPromosLoading(true);
    apiFetch<{ success: boolean; data: BrandPromoPosRecord[] }>('/brand-promotions/mine')
      .then((res) => setPromos(res.data || []))
      .catch(() => setPromos([]))
      .finally(() => setPromosLoading(false));
  }, []);

  useEffect(() => {
    loadPromos();
  }, [loadPromos]);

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

  const switcher = (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 shadow-[var(--shadow-card)]">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            tab === 'orders'
              ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          {tr('Product Orders', 'পণ্য অর্ডার')}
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
          {promos.length > 0 && (
            <span
              className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold tabular-nums ${
                tab === 'promos'
                  ? 'bg-white/20 text-[var(--brand-ink)]'
                  : 'bg-[var(--band)] text-[var(--ink)]'
              }`}
            >
              {formatNumberLocale(promos.length, lang)}
            </span>
          )}
        </button>
      </div>

      {tab === 'promos' && (
        <Link href="/promote">
          <Button variant="honey" size="sm">
            <Megaphone className="h-3.5 w-3.5" />
            {tr('Promote Brand', 'ব্র্যান্ড প্রমোট')}
          </Button>
        </Link>
      )}
    </div>
  );

  if (tab === 'orders') {
    return <MyOrdersView roleScope="seller" beforeContent={switcher} />;
  }

  return (
    <DashboardShell
      roleScope="seller"
      title={tr('My Purchases', 'আমার ক্রয়')}
      subtitle={tr(
        'Track your product orders and homepage brand promotion subscriptions',
        'আপনার পণ্যের অর্ডার এবং হোমপেজ ব্র্যান্ড প্রমোশন সাবস্ক্রিপশন দেখুন',
      )}
    >
      {switcher}

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {promosLoading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">
            {tr('Loading brand promotions…', 'ব্র্যান্ড প্রমোশন লোড হচ্ছে…')}
          </div>
        ) : promos.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-bold text-[var(--ink)]">
              {tr('No brand promotions purchased yet', 'এখনো কোনো ব্র্যান্ড প্রমোশন কেনা হয়নি')}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {tr(
                'Feature your shop name on the homepage marquee for 1, 7, or 30 days.',
                '১, ৭ অথবা ৩০ দিনের জন্য হোমপেজ মার্কিতে আপনার শপের নাম প্রদর্শন করুন।',
              )}
            </p>
            <Link href="/promote" className="mt-4 inline-block">
              <Button variant="primary">
                <Megaphone className="h-4 w-4" />
                {tr('Promote Your Brand', 'ব্র্যান্ড প্রমোট করুন')}
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {/* Mobile Zero-Scroll Cards */}
            <div className="divide-y divide-[var(--border-soft)] md:hidden">
              {promos.map((p) => (
                <div key={p._id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-[var(--ink)]">
                        {p.brandName}
                      </div>
                      <div className="mt-0.5 font-mono text-[10.5px] font-semibold break-all text-[var(--brand-text)]">
                        {p.transactionId || p._id.slice(-8).toUpperCase()}
                      </div>
                    </div>
                    <span className="font-price shrink-0 text-[15px] font-extrabold text-[var(--ink)]">
                      {formatPrice(p.amount)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--muted)]">
                      {formatNumberLocale(p.durationDays, lang)} {lang === 'bn' ? 'দিন' : 'days'} &middot;{' '}
                      {p.expiresAt ? formatDateLocale(p.expiresAt, lang) : '—'}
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
                            ? 'border-[var(--border)] bg-[var(--band)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--brand-text)]'
                            : 'border-[var(--brand)]/35 bg-[var(--brand-soft)] text-[var(--brand-text)] hover:bg-[var(--brand)] hover:text-[var(--brand-ink)]'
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
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[780px] text-left text-sm tabular-nums">
                <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3.5">{tr('Brand & TXN', 'ব্র্যান্ড ও TXN')}</th>
                    <th className="px-4 py-3.5">{tr('Plan', 'প্ল্যান')}</th>
                    <th className="px-4 py-3.5">{tr('Amount', 'পরিমাণ')}</th>
                    <th className="px-4 py-3.5">{tr('Remaining Time', 'বাকি সময়')}</th>
                    <th className="px-4 py-3.5">{tr('Visibility', 'অবস্থা')}</th>
                    <th className="px-4 py-3.5">{tr('Expires', 'মেয়াদ শেষ')}</th>
                    <th className="px-4 py-3.5 text-right">{tr('Receipts', 'রসিদ')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {promos.map((p) => (
                    <tr key={p._id} className="hover:bg-[var(--surface-soft)]">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[var(--ink)]">{p.brandName}</div>
                        <div className="font-mono text-[11px] font-semibold text-[var(--brand-text)]">
                          {p.transactionId || p._id.slice(-8).toUpperCase()}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-[var(--ink)]">
                        {formatNumberLocale(p.durationDays, lang)} {lang === 'bn' ? 'দিন' : 'days'}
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
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                p.isPaused ? 'bg-[var(--subtle)]' : 'bg-[var(--brand)]'
                              }`}
                            />
                            {p.isPaused ? tr('Paused · Turn On', 'বন্ধ · চালু করুন') : tr('Live · Turn Off', 'চালু · বন্ধ করুন')}
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--muted)]">{tr('Expired', 'মেয়াদোত্তীর্ণ')}</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--muted)]">
                        {p.expiresAt ? formatDateLocale(p.expiresAt, lang) : '—'}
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
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <BrandPromoPosModal
        open={Boolean(posPromo)}
        promo={posPromo}
        viewerRole="seller"
        onClose={() => setPosPromo(null)}
      />
    </DashboardShell>
  );
}
