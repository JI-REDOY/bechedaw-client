'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  CreditCard,
  Download,
  Loader2,
  Megaphone,
  Pause,
  Play,
  Printer,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { CountdownPill } from '@/components/dashboard/CountdownPill';
import { BrandPromoPaymentModal } from '@/components/payment/BrandPromoPaymentModal';
import { SslCommerzDemoModal } from '@/components/payment/SslCommerzDemoModal';
import {
  BrandPromoPosModal,
  type BrandPromoPosRecord,
} from '@/components/receipt/BrandPromoPosModal';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { formatDateLocale, formatNumberLocale } from '@/lib/i18n';

interface PromoPlan {
  key: '1d' | '7d' | '30d';
  durationDays: 1 | 7 | 30;
  amount: number;
  perDay: number;
  nameEn: string;
  nameBn: string;
  badgeEn: string;
  badgeBn: string;
  descEn: string;
  descBn: string;
  featuresEn: string[];
  featuresBn: string[];
  highlighted: boolean;
}

interface SellerPromoRecord {
  _id: string;
  brandName: string;
  planKey: '1d' | '7d' | '30d';
  durationDays: number;
  amount: number;
  status: 'active' | 'expired' | 'pending' | 'failed';
  isPaused?: boolean;
  transactionId?: string;
  startsAt?: string;
  expiresAt?: string;
  createdAt: string;
}

export default function PromoteBrandPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { lang, tr, formatPrice } = useLanguage();

  const [plans, setPlans] = useState<PromoPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [myPromos, setMyPromos] = useState<SellerPromoRecord[]>([]);
  const [brandName, setBrandName] = useState('');
  const [payMethod, setPayMethod] = useState<'stripe' | 'sslcommerz'>('stripe');
  const [sslMode, setSslMode] = useState<'live' | 'sandbox' | 'demo' | 'unavailable'>('demo');
  const [startingPlan, setStartingPlan] = useState<PromoPlan['key'] | null>(null);
  const [posPromo, setPosPromo] = useState<BrandPromoPosRecord | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const handleTogglePromo = async (promo: SellerPromoRecord) => {
    if (togglingId) return;
    setTogglingId(promo._id);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: SellerPromoRecord;
      }>(`/brand-promotions/${promo._id}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ isPaused: !promo.isPaused }),
      });
      setMyPromos((prev) =>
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
  const [sslState, setSslState] = useState<{
    open: boolean;
    promotionId: string;
    transactionId: string;
    brandName: string;
    durationDays: number;
    amount: number;
    customerPhone: string;
  }>({
    open: false,
    promotionId: '',
    transactionId: '',
    brandName: '',
    durationDays: 7,
    amount: 799,
    customerPhone: '',
  });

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

  const [modalState, setModalState] = useState<{
    open: boolean;
    clientSecret: string | null;
    promotionId: string;
    brandName: string;
    durationDays: number;
    amount: number;
    customerName: string;
    customerEmail: string;
  }>({
    open: false,
    clientSecret: null,
    promotionId: '',
    brandName: '',
    durationDays: 7,
    amount: 799,
    customerName: '',
    customerEmail: '',
  });

  const isApprovedSeller =
    Boolean(user) &&
    (user?.role === 'seller' && user?.sellerStatus === 'approved');
  const isPendingSeller =
    Boolean(user) &&
    (user?.role === 'seller' && user?.sellerStatus !== 'approved');

  const fetchMyPromos = useCallback(() => {
    if (!isApprovedSeller) return;
    apiFetch<{ success: boolean; data: SellerPromoRecord[] }>('/brand-promotions/mine')
      .then((res) => setMyPromos(res.data || []))
      .catch(() => setMyPromos([]));
  }, [isApprovedSeller]);

  useEffect(() => {
    apiFetch<{ success: boolean; data: PromoPlan[] }>('/brand-promotions/plans')
      .then((res) => setPlans(res.data || []))
      .catch(() => setPlans([]))
      .finally(() => setPlansLoading(false));

    apiFetch<{
      success: boolean;
      data: { sslcommerzMode: 'live' | 'sandbox' | 'demo' | 'unavailable' };
    }>('/payments/config')
      .then((res) => {
        if (res.data?.sslcommerzMode) setSslMode(res.data.sslcommerzMode);
      })
      .catch(() => undefined);

    if (typeof window !== 'undefined') {
      const qs = new URLSearchParams(window.location.search);
      const promoResult = qs.get('promo');
      if (promoResult === 'success') {
        toast.success(
          lang === 'bn'
            ? 'ব্র্যান্ড প্রমোশন পেমেন্ট নিশ্চিত ও লাইভ হয়েছে!'
            : 'Brand promotion payment confirmed & live!',
        );
        window.history.replaceState({}, '', '/promote');
      } else if (promoResult === 'cancelled') {
        toast.info(
          lang === 'bn'
            ? 'SSLCommerz পেমেন্ট বাতিল করা হয়েছে।'
            : 'SSLCommerz payment was cancelled.',
        );
        window.history.replaceState({}, '', '/promote');
      } else if (promoResult === 'failed') {
        toast.error(
          lang === 'bn'
            ? 'SSLCommerz পেমেন্ট ব্যর্থ হয়েছে, আবার চেষ্টা করুন।'
            : 'SSLCommerz payment failed. Please try again.',
        );
        window.history.replaceState({}, '', '/promote');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user && !brandName) {
      setBrandName(user.businessName?.trim() || user.name || '');
    }
    fetchMyPromos();
  }, [user, brandName, fetchMyPromos]);

  const activePromo = myPromos.find(
    (p) => p.status === 'active' && p.expiresAt && new Date(p.expiresAt) > new Date(),
  );

  const handleSubscribe = async (plan: PromoPlan) => {
    if (!isApprovedSeller) return;
    const cleanedBrand = brandName.trim() || user?.businessName || user?.name || 'My Brand';
    if (cleanedBrand.length < 2) {
      toast.error(tr('Please enter a valid brand/shop name.', 'একটি সঠিক ব্র্যান্ড বা শপের নাম লিখুন।'));
      return;
    }

    setStartingPlan(plan.key);
    try {
      if (payMethod === 'sslcommerz') {
        if (sslMode === 'sandbox' || sslMode === 'live') {
          const initRes = await apiFetch<{
            success: boolean;
            data: { gatewayUrl: string; transactionId: string };
          }>('/brand-promotions/sslcommerz/init', {
            method: 'POST',
            body: JSON.stringify({ planKey: plan.key, brandName: cleanedBrand }),
          });
          if (!initRes.data?.gatewayUrl) {
            throw new Error(tr('Could not open SSLCommerz gateway.', 'SSLCommerz গেটওয়ে চালু করা যায়নি।'));
          }
          window.location.href = initRes.data.gatewayUrl;
          return;
        }
        if (sslMode === 'unavailable') {
          throw new Error(tr('SSLCommerz is currently unavailable. Please pay with Stripe.', 'SSLCommerz এখন বন্ধ আছে, Stripe দিয়ে পেমেন্ট করুন।'));
        }
        const res = await apiFetch<{
          success: boolean;
          data: {
            promotionId: string;
            transactionId: string;
            brandName: string;
            durationDays: number;
            amount: number;
            customerPhone: string;
          };
        }>('/brand-promotions/sslcommerz/demo-init', {
          method: 'POST',
          body: JSON.stringify({ planKey: plan.key, brandName: cleanedBrand }),
        });

        setSslState({
          open: true,
          promotionId: res.data.promotionId,
          transactionId: res.data.transactionId,
          brandName: res.data.brandName,
          durationDays: res.data.durationDays,
          amount: res.data.amount,
          customerPhone: res.data.customerPhone || '',
        });
        return;
      }

      const res = await apiFetch<{
        success: boolean;
        data: {
          clientSecret: string;
          promotionId: string;
          brandName: string;
          durationDays: number;
          amount: number;
          customerName: string;
          customerEmail: string;
        };
      }>('/brand-promotions/create-payment-intent', {
        method: 'POST',
        body: JSON.stringify({ planKey: plan.key, brandName: cleanedBrand }),
      });

      setModalState({
        open: true,
        clientSecret: res.data.clientSecret,
        promotionId: res.data.promotionId,
        brandName: res.data.brandName,
        durationDays: res.data.durationDays,
        amount: res.data.amount,
        customerName: res.data.customerName,
        customerEmail: res.data.customerEmail,
      });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr('Could not initialize payment.', 'পেমেন্ট শুরু করা যায়নি।'),
      );
    } finally {
      setStartingPlan(null);
    }
  };

  const previewName = brandName.trim() || user?.businessName || tr('Your Brand Name', 'আপনার ব্র্যান্ডের নাম');

  return (
    <div className="bg-[var(--bg)] pb-12 pt-5 sm:pb-14 sm:pt-6">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8">
        {/* Back link */}
        <Link
          href="/"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--muted)] transition-colors hover:text-[var(--brand-text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {tr('Back to Home', 'হোমপেজে ফিরুন')}
        </Link>

        {/* Header */}
        <div className="mb-4 flex flex-col items-start justify-between gap-3 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.09em] text-[var(--brand-text)]">
              <Sparkles className="h-3 w-3 text-[#D99315]" />
              {tr('Homepage Brand Marquee', 'হোমপেজ ব্র্যান্ড মার্কি')}
            </div>
            <h1 className="font-display text-[26px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[var(--ink)] sm:text-[34px]">
              {tr('Promote your brand to every shopper.', 'আপনার ব্র্যান্ড পৌঁছে দিন প্রতিটি ক্রেতার কাছে।')}
            </h1>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--muted)] sm:text-[14px]">
              {tr(
                'Feature your shop name in the scrolling spotlight right below our homepage hero. Shoppers tap your brand and land straight on your full shop page.',
                'হোমপেজ হিরোর ঠিক নিচেই চলমান মার্কিতে আপনার শপের নাম দেখান। ক্লিক করলেই ক্রেতারা সরাসরি আপনার সব পণ্য দেখতে পারবে।',
              )}
            </p>
          </div>

          {activePromo && activePromo.expiresAt && (
            <div className="inline-flex shrink-0 items-center gap-2.5 rounded-2xl border border-[var(--brand)]/30 bg-[var(--brand-soft)] px-4 py-2.5 text-xs font-bold text-[var(--brand-text)]">
              <Clock className="h-4 w-4 shrink-0" />
              <div>
                <div>{tr(`Active: ${activePromo.brandName}`, `চালু আছে: ${activePromo.brandName}`)}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold">
                  <CountdownPill expiresAt={activePromo.expiresAt} compact className="!bg-white/60 dark:!bg-black/25" />
                  <span className="opacity-75">
                    {tr('until', 'পর্যন্ত')} {formatDateLocale(activePromo.expiresAt, lang)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Live Marquee Preview Strip + Brand Name Input + Payment Method Toggle */}
        <div className="mb-5 overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-2.5 border-b border-[var(--border-soft)] px-4 py-2.5 lg:flex-row lg:items-center lg:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-3">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">
                {tr('Live Marquee Preview', 'লাইভ মার্কি প্রিভিউ')}
              </div>
              <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--band)] p-0.5">
                <button
                  type="button"
                  onClick={() => setPayMethod('stripe')}
                  className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-bold transition ${
                    payMethod === 'stripe'
                      ? 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <CreditCard className="h-3 w-3" />
                  {tr('Stripe Card', 'Stripe কার্ড')}
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod('sslcommerz')}
                  className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-bold transition ${
                    payMethod === 'sslcommerz'
                      ? 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Smartphone className="h-3 w-3" />
                  {tr('SSLCommerz · bKash/Nagad', 'SSLCommerz · বিকাশ/নগদ')}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="promo-brand-input"
                className="shrink-0 text-xs font-bold text-[var(--ink)]"
              >
                {tr('Display name:', 'প্রদর্শনের নাম:')}
              </label>
              <input
                id="promo-brand-input"
                type="text"
                maxLength={60}
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder={tr('e.g., Dhaka Gadget Hub', 'যেমন: ঢাকা গ্যাজেট হাব')}
                className="h-9 w-full min-w-0 rounded-full border border-[var(--border)] bg-[var(--band)] px-3.5 text-xs font-semibold text-[var(--ink)] outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)] sm:w-64"
              />
            </div>
          </div>

          <div className="flex h-[52px] items-center bg-[#136656] px-4 text-white dark:bg-[#0E2621] sm:px-5">
            <div className="brand-marquee-viewport relative min-w-0 flex-1 overflow-hidden">
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#136656] to-transparent dark:from-[#0E2621]" />
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#136656] to-transparent dark:from-[#0E2621]" />
              <div className="brand-marquee-track items-center">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex shrink-0 items-center gap-8 pr-8">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <span
                        key={i}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-bold text-white"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-[#F2B142]" />
                        <span className="font-display whitespace-nowrap">{previewName}</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <div className="ml-3 hidden shrink-0 items-center border-l border-white/15 pl-4 sm:flex">
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#F2B142] px-3 text-[11px] font-extrabold text-[#2B1C03]">
                <Megaphone className="h-3.5 w-3.5" />
                {tr('Promote your brand', 'ব্র্যান্ড প্রমোট করুন')}
                <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </div>
        </div>

        {/* Role Notice Banner (non-approved sellers see helpful action) */}
        {!authLoading && !isApprovedSeller && (
          <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#F2B142]/45 bg-[var(--honey-soft)] px-4 py-2.5 text-[#5C3A00] dark:text-[#F6CA70] sm:flex-row sm:items-center sm:px-5">
            <div className="flex items-start gap-2.5 text-xs font-semibold sm:text-[13px]">
              <Store className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {!user
                  ? tr(
                      'Brand promotions are available to approved sellers. Sign in to your seller account to subscribe.',
                      'ব্র্যান্ড প্রমোশন শুধু অনুমোদিত সেলারদের জন্য। সাবস্ক্রাইব করতে আপনার সেলার অ্যাকাউন্টে লগইন করুন।',
                    )
                  : isPendingSeller
                    ? tr(
                        'Your seller account is still awaiting admin approval. Once approved, you can promote your shop here.',
                        'আপনার সেলার অ্যাকাউন্ট এখনো অ্যাডমিন অনুমোদনের অপেক্ষায় আছে। অনুমোদনের পর এখান থেকে প্রমোট করতে পারবেন।',
                      )
                    : tr(
                        'Upgrade your buyer account to a verified seller shop first, then promote your brand on the homepage marquee.',
                        'আগে আপনার বায়ার অ্যাকাউন্টটি সেলার শপে আপগ্রেড করুন, তারপর হোমপেজ মার্কিতে আপনার ব্র্যান্ড প্রমোট করুন।',
                      )}
              </span>
            </div>
            {!user ? (
              <Link href="/login" className="shrink-0">
                <Button size="sm" variant="primary">
                  {tr('Sign In', 'লগইন করুন')} <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : !isPendingSeller ? (
              <Link href="/become-seller" className="shrink-0">
                <Button size="sm" variant="primary">
                  {tr('Become a Seller', 'সেলার হোন')} <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : null}
          </div>
        )}

        {/* 3 Subscription Plan Cards */}
        {plansLoading ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[340px] rounded-[24px]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-3">
            {plans.map((plan) => {
              const isPopular = plan.highlighted;
              const isBusy = startingPlan === plan.key;
              return (
                <motion.div
                  key={plan.key}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.18 }}
                  className={`relative flex flex-col rounded-[24px] p-5 ${
                    isPopular
                      ? 'panel-forest border border-[#32C2A2]/40 text-white shadow-[var(--shadow-frame)]'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-card)]'
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] ${
                        isPopular
                          ? 'bg-[#F2B142] text-[#2B1C03]'
                          : 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
                      }`}
                    >
                      {lang === 'bn' ? plan.badgeBn : plan.badgeEn}
                    </span>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        isPopular ? 'text-[#A9C4BC]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {formatNumberLocale(plan.durationDays, lang)}{' '}
                      {lang === 'bn' ? 'দিন' : plan.durationDays === 1 ? 'day' : 'days'}
                    </span>
                  </div>

                  <h2 className="font-display text-xl font-extrabold tracking-[-0.02em]">
                    {lang === 'bn' ? plan.nameBn : plan.nameEn}
                  </h2>
                  <p
                    className={`mt-1.5 text-[12.5px] leading-relaxed ${
                      isPopular ? 'text-[#A9C4BC]' : 'text-[var(--muted)]'
                    }`}
                  >
                    {lang === 'bn' ? plan.descBn : plan.descEn}
                  </p>

                  <div className="my-4 flex items-baseline gap-2 border-y border-current/10 py-3">
                    <span className="font-price text-[30px] font-extrabold leading-none tracking-[-0.03em]">
                      {formatPrice(plan.amount)}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        isPopular ? 'text-[#5CE0C1]' : 'text-[var(--brand-text)]'
                      }`}
                    >
                      {formatPrice(plan.perDay)} / {lang === 'bn' ? 'দিন' : 'day'}
                    </span>
                  </div>

                  <ul className="mb-5 flex-1 space-y-2">
                    {(lang === 'bn' ? plan.featuresBn : plan.featuresEn).map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-[12.5px]">
                        <span
                          className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                            isPopular
                              ? 'bg-[#32C2A2]/20 text-[#5CE0C1]'
                              : 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                        <span className={isPopular ? 'text-[#EEF5F2]' : 'text-[var(--ink)]'}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    disabled={!isApprovedSeller || Boolean(startingPlan)}
                    onClick={() => void handleSubscribe(plan)}
                    className={`inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-[13px] font-extrabold transition disabled:cursor-not-allowed disabled:opacity-55 ${
                      isPopular
                        ? 'bg-[#F2B142] text-[#2B1C03] hover:brightness-95'
                        : 'bg-[var(--brand)] text-[var(--brand-ink)] hover:bg-[var(--brand-dark)]'
                    }`}
                  >
                    {isBusy ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {tr('Preparing checkout…', 'চেকআউট তৈরি হচ্ছে…')}
                      </>
                    ) : isApprovedSeller ? (
                      <>
                        {tr(
                          `Choose ${plan.durationDays}d · ${formatPrice(plan.amount)}`,
                          `${formatNumberLocale(plan.durationDays, lang)} দিন নিন · ${formatPrice(plan.amount)}`,
                        )}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    ) : (
                      tr('Approved sellers only', 'শুধু অনুমোদিত সেলারদের জন্য')
                    )}
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Seller Promotion History */}
        {isApprovedSeller && myPromos.length > 0 && (
          <div className="mt-10 overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-5 py-3.5">
              <h3 className="font-display text-sm font-extrabold text-[var(--ink)]">
                {tr('Your Brand Promotions', 'আপনার ব্র্যান্ড প্রমোশনসমূহ')}
              </h3>
              <Link
                href="/"
                className="text-xs font-bold text-[var(--brand-text)] hover:underline"
              >
                {tr('View Live Marquee →', 'লাইভ মার্কি দেখুন →')}
              </Link>
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border-soft)] bg-[var(--band)]/60 text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  <tr>
                    <th className="px-5 py-3">{tr('Brand Name', 'ব্র্যান্ড নাম')}</th>
                    <th className="px-4 py-3">{tr('Plan', 'প্ল্যান')}</th>
                    <th className="px-4 py-3">{tr('Amount', 'পরিমাণ')}</th>
                    <th className="px-4 py-3">{tr('Remaining', 'বাকি সময়')}</th>
                    <th className="px-4 py-3">{tr('Visibility', 'অবস্থা')}</th>
                    <th className="px-4 py-3">{tr('Expires', 'মেয়াদ শেষ')}</th>
                    <th className="px-5 py-3 text-right">{tr('Receipts', 'রসিদ')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {myPromos.map((p) => (
                    <tr key={p._id} className="hover:bg-[var(--band)]/40">
                      <td className="px-5 py-3">
                        <div className="font-bold text-[var(--ink)]">{p.brandName}</div>
                        <div className="font-mono text-[10.5px] text-[var(--muted)]">
                          {p.transactionId || '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--muted)]">
                        {formatNumberLocale(p.durationDays, lang)} {lang === 'bn' ? 'দিন' : 'days'}
                      </td>
                      <td className="font-price px-4 py-3 font-bold text-[var(--ink)]">
                        {formatPrice(p.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <CountdownPill expiresAt={p.expiresAt} />
                      </td>
                      <td className="px-4 py-3">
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
                      <td className="px-4 py-3 text-[var(--muted)]">
                        {p.expiresAt ? formatDateLocale(p.expiresAt, lang) : '—'}
                      </td>
                      <td className="px-5 py-3">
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

            {/* Mobile zero-scroll cards */}
            <div className="divide-y divide-[var(--border-soft)] md:hidden">
              {myPromos.map((p) => (
                <div key={p._id} className="space-y-2 px-4 py-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-bold text-[var(--ink)]">{p.brandName}</span>
                    <CountdownPill expiresAt={p.expiresAt} compact />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--muted)]">
                    <span>
                      {formatNumberLocale(p.durationDays, lang)} {lang === 'bn' ? 'দিন' : 'days'} ·{' '}
                      <strong className="font-price text-[var(--ink)]">{formatPrice(p.amount)}</strong>
                    </span>
                    <span>{p.expiresAt ? formatDateLocale(p.expiresAt, lang) : '—'}</span>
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
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Embedded Stripe Modal */}
      <BrandPromoPaymentModal
        open={modalState.open}
        clientSecret={modalState.clientSecret}
        promotionId={modalState.promotionId}
        brandName={modalState.brandName}
        durationDays={modalState.durationDays}
        amount={modalState.amount}
        customerName={modalState.customerName}
        customerEmail={modalState.customerEmail}
        onClose={() => setModalState((prev) => ({ ...prev, open: false, clientSecret: null }))}
        onSuccess={() => {
          setModalState((prev) => ({ ...prev, open: false, clientSecret: null }));
          fetchMyPromos();
        }}
      />
      <SslCommerzDemoModal
        open={sslState.open}
        mode="promotion"
        orderId={sslState.promotionId}
        promotionId={sslState.promotionId}
        transactionId={sslState.transactionId}
        amount={sslState.amount}
        itemTitle={`${sslState.brandName} (${sslState.durationDays}d Marquee)`}
        customerPhone={sslState.customerPhone}
        onClose={() => setSslState((prev) => ({ ...prev, open: false }))}
        onFail={() => {
          setSslState((prev) => ({ ...prev, open: false }));
          fetchMyPromos();
        }}
        onSuccess={() => {
          setSslState((prev) => ({ ...prev, open: false }));
          toast.success(
            tr(
              `"${sslState.brandName}" is now live on the homepage marquee!`,
              `"${sslState.brandName}" এখন হোমপেজ মার্কিতে লাইভ আছে!`,
            ),
          );
          fetchMyPromos();
        }}
      />
      <BrandPromoPosModal
        open={Boolean(posPromo)}
        promo={posPromo}
        viewerRole="seller"
        onClose={() => setPosPromo(null)}
      />
    </div>
  );
}
