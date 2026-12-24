'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/ui/Skeleton';
import { CommunityReviews } from '@/components/home/CommunityReviews';
import { CategoryShowcase } from '@/components/home/CategoryShowcase';
import { BudgetConditionSection } from '@/components/home/BudgetConditionSection';
import { CityBrowseSection } from '@/components/home/CityBrowseSection';
import { SafeTradeFaqSection } from '@/components/home/SafeTradeFaqSection';
import { FALLBACK_HERO } from '@/components/home/HeroMosaic';
import { HeroWheel } from '@/components/home/HeroWheel';
import { BrandMarquee } from '@/components/home/BrandMarquee';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatBDTLocale, translateLocation } from '@/lib/i18n';
import { apiFetch, readPublicSnapshot } from '@/lib/api';
import type { Category, Listing, Review } from '@/types';

const CITIES = [
  { val: 'All Cities', bn: 'সব শহর' },
  { val: 'Dhaka', bn: 'ঢাকা' },
  { val: 'Chattogram', bn: 'চট্টগ্রাম' },
  { val: 'Sylhet', bn: 'সিলেট' },
  { val: 'Rajshahi', bn: 'রাজশাহী' },
  { val: 'Khulna', bn: 'খুলনা' },
];
const TRENDING_CHIPS = [
  { val: 'iPhone 13', en: 'iPhone 13', bn: 'আইফোন ১৩' },
  { val: 'MacBook Air', en: 'MacBook Air', bn: 'ম্যাকবুক এয়ার' },
  { val: 'Teak Desk', en: 'Teak Desk', bn: 'পড়ার টেবিল' },
  { val: 'Sony Camera', en: 'Sony Camera', bn: 'সনি ক্যামেরা' },
  { val: 'Books', en: 'Books', bn: 'বই' },
];

type FeedTab = 'featured' | 'drops' | 'popular' | 'newest';
type StepTab = 'buyers' | 'sellers';
const FEED_TAB_ORDER: FeedTab[] = ['featured', 'drops', 'popular', 'newest'];
const FEED_SLIDE_MS = 3500;

export default function HomePage() {
  const router = useRouter();
  const { lang, t } = useLanguage();

  const [featured, setFeatured] = useState<Listing[]>([]);
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [testimonials, setTestimonials] = useState<Review[]>([]);
  const [testimonialsMeta, setTestimonialsMeta] = useState<{ total: number; avgRating: number }>({
    total: 0,
    avgRating: 0,
  });
  const [loading, setLoading] = useState(true);

  const [heroQuery, setHeroQuery] = useState('');
  const [heroCity, setHeroCity] = useState('Dhaka');
  const [feedTab, setFeedTab] = useState<FeedTab>('featured');
  const [feedPaused, setFeedPaused] = useState(false);
  const [stepTab, setStepTab] = useState<StepTab>('buyers');

  useEffect(() => {
    let active = true;

    // Instant stale-while-revalidate hydration so returning visitors never stare at skeletons during server wake-up
    const snapFeat = readPublicSnapshot<{ success: boolean; data: Listing[] }>('/listings/featured');
    const snapAll = readPublicSnapshot<{ success: boolean; data: Listing[] }>(
      '/listings?sort=newest&limit=48',
    );
    const snapCat = readPublicSnapshot<{ success: boolean; data: Category[] }>('/categories');
    const snapRev = readPublicSnapshot<{
      success: boolean;
      data: Review[];
      meta?: { total: number; avgRating: number };
    }>('/reviews/testimonials?limit=30');

    if (snapFeat?.data?.length) setFeatured(snapFeat.data);
    if (snapAll?.data?.length) setAllListings(snapAll.data);
    if (snapCat?.data?.length) setCategories(snapCat.data);
    if (snapRev?.data?.length) {
      setTestimonials(snapRev.data);
      setTestimonialsMeta(snapRev.meta || { total: snapRev.data.length, avgRating: 0 });
    }
    if (snapFeat?.data?.length || snapAll?.data?.length || snapCat?.data?.length) {
      setLoading(false);
    }

    Promise.all([
      apiFetch<{ success: boolean; data: Listing[] }>('/listings/featured').catch(() => ({
        success: false,
        data: [],
      })),
      apiFetch<{ success: boolean; data: Listing[]; meta?: { totalPages?: number } }>(
        '/listings?sort=newest&limit=48',
      ).catch(() => ({
        success: false,
        data: [],
        meta: { totalPages: 1 },
      })),
      apiFetch<{ success: boolean; data: Category[] }>('/categories').catch(() => ({
        success: false,
        data: [],
      })),
      apiFetch<{
        success: boolean;
        data: Review[];
        meta?: { total: number; avgRating: number };
      }>('/reviews/testimonials?limit=30').catch(() => ({
        success: false,
        data: [],
        meta: { total: 0, avgRating: 0 },
      })),
    ]).then(([featRes, allRes, catRes, revRes]) => {
      if (!active) return;
      setFeatured(featRes.data || []);
      const firstPageListings = allRes.data || [];
      setAllListings(firstPageListings);
      setCategories(catRes.data || []);
      setTestimonials(revRes.data || []);
      setTestimonialsMeta(
        revRes.meta || { total: (revRes.data || []).length, avgRating: 0 },
      );
      setLoading(false);

      // If marketplace grows past 48 listings, quietly fetch remaining pages so hero rotates all items
      const totalPages = Math.min(allRes.meta?.totalPages || 1, 5);
      if (totalPages > 1) {
        Promise.all(
          Array.from({ length: totalPages - 1 }, (_, i) =>
            apiFetch<{ success: boolean; data: Listing[] }>(
              `/listings?sort=newest&limit=48&page=${i + 2}`,
            ).catch(() => ({ success: false, data: [] })),
          ),
        ).then((extraPages) => {
          if (!active) return;
          const extras = extraPages.flatMap((p) => p.data || []);
          if (extras.length > 0) {
            setAllListings((prev) => {
              const seen = new Set(prev.map((x) => x._id));
              return [...prev, ...extras.filter((x) => !seen.has(x._id))];
            });
          }
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const displayedListings = useMemo(() => {
    if (feedTab === 'featured') {
      return (featured.length > 0 ? featured : allListings).slice(0, 8);
    }
    if (feedTab === 'drops') {
      const drops = allListings.filter(
        (item) => item.previousPrice && item.previousPrice > item.price,
      );
      return (drops.length > 0 ? drops : allListings).slice(0, 8);
    }
    if (feedTab === 'popular') {
      return [...allListings]
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 8);
    }
    return allListings.slice(0, 8);
  }, [feedTab, featured, allListings]);

  // Smoothly auto-slide Featured Listings tabs every 3.5s (pauses on hover/focus/hidden tab/reduced motion)
  useEffect(() => {
    if (loading || feedPaused || allListings.length === 0) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setFeedTab((prev) => {
        const nextIdx = (FEED_TAB_ORDER.indexOf(prev) + 1) % FEED_TAB_ORDER.length;
        return FEED_TAB_ORDER[nextIdx];
      });
    }, FEED_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [loading, feedPaused, feedTab, allListings.length]);

  const heroPool = useMemo(() => {
    const seen = new Set<string>();
    const combined: Listing[] = [];
    for (const item of [...allListings, ...featured]) {
      if (!item?._id || seen.has(item._id)) continue;
      seen.add(item._id);
      combined.push(item);
    }
    return combined;
  }, [allListings, featured]);

  const aiMatch = useMemo(() => {
    const pool = featured.length > 0 ? featured : allListings;
    const phone = pool.find((i) => /iphone|phone|pixel|samsung/i.test(i.title));
    const chosen = phone || pool[0];
    if (chosen) {
      return {
        title: chosen.title.split(',')[0],
        price: chosen.price,
        location: chosen.location.split(',')[0],
        image: chosen.images?.[0] || FALLBACK_HERO[0].image,
        href: `/listings/${chosen._id}`,
      };
    }
    return {
      title: 'iPhone 13 · 128GB',
      price: 29000,
      location: 'Dhanmondi',
      image: FALLBACK_HERO[0].image,
      href: '/listings',
    };
  }, [featured, allListings]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroQuery.trim()) params.set('search', heroQuery.trim());
    if (heroCity && heroCity !== 'All Cities') params.set('location', heroCity);
    const qs = params.toString();
    router.push(qs ? `/listings?${qs}` : '/listings');
  };

  const openAiDrawer = () => {
    window.dispatchEvent(new CustomEvent('bechedaw:open-ai'));
  };

  const steps =
    stepTab === 'buyers'
      ? [
          { n: '01', t: t('buyerStep1T'), d: t('buyerStep1D'), icon: <UserPlus className="h-[15px] w-[15px]" /> },
          { n: '02', t: t('buyerStep2T'), d: t('buyerStep2D'), icon: <Compass className="h-[15px] w-[15px]" /> },
          { n: '03', t: t('buyerStep3T'), d: t('buyerStep3D'), icon: <ShieldCheck className="h-[15px] w-[15px]" /> },
          { n: '04', t: t('buyerStep4T'), d: t('buyerStep4D'), icon: <Star className="h-[15px] w-[15px]" /> },
        ]
      : [
          { n: '01', t: t('sellerStep1T'), d: t('sellerStep1D'), icon: <UserCheck className="h-[15px] w-[15px]" /> },
          { n: '02', t: t('sellerStep2T'), d: t('sellerStep2D'), icon: <Compass className="h-[15px] w-[15px]" /> },
          { n: '03', t: t('sellerStep3T'), d: t('sellerStep3D'), icon: <ShieldCheck className="h-[15px] w-[15px]" /> },
          { n: '04', t: t('sellerStep4T'), d: t('sellerStep4D'), icon: <Star className="h-[15px] w-[15px]" /> },
        ];

  const whyItems = [
    { t: t('why1T'), d: t('why1D'), icon: <UserCheck className="h-4 w-4" /> },
    { t: t('why2T'), d: t('why2D'), icon: <ShieldCheck className="h-4 w-4" /> },
    { t: t('why3T'), d: t('why3D'), icon: <CreditCard className="h-4 w-4" /> },
    { t: t('why4T'), d: t('why4D'), icon: <Star className="h-4 w-4" /> },
  ];

  const stepIndex = (n: string) =>
    lang === 'bn' ? n.replace('0', '০').replace('1', '১').replace('2', '২').replace('3', '৩').replace('4', '৪') : n;

  return (
    <div>
      {/* 1. HERO SECTION — Centered Orbital Stage + Clockwise Rotating Wheel */}
      <HeroWheel
        listings={heroPool}
        trustScore={testimonialsMeta.avgRating}
        reviewCount={testimonialsMeta.total}
        aiMatch={aiMatch}
        heroQuery={heroQuery}
        setHeroQuery={setHeroQuery}
        heroCity={heroCity}
        setHeroCity={setHeroCity}
        cities={CITIES}
        trendingChips={TRENDING_CHIPS}
        onSearch={handleHeroSearch}
        onOpenAi={openAiDrawer}
      />

      {/* 1.5 PROMOTED BRANDS MARQUEE (STATIC RIGHT CTA) */}
      <BrandMarquee />

      {/* 2. EDITORIAL INTERACTIVE DEPARTMENT INDEX (EXACT REFERENCE DESIGN B) */}
      <CategoryShowcase categories={categories} loading={loading} />

      {/* 3. FEATURED LISTINGS (EXACT TICKET CARD DESIGN + AUTO-SLIDING TABS) */}
      <section
        onMouseEnter={() => setFeedPaused(true)}
        onMouseLeave={() => setFeedPaused(false)}
        onFocus={() => setFeedPaused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setFeedPaused(false);
          }
        }}
        className="site-aura-surface bg-[#F4F7F5] py-10 [--notch-bg:#F4F7F5] dark:bg-[var(--bg)] dark:[--notch-bg:var(--bg)] sm:py-[56px]"
      >
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
            <div>
              <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#C2D9D0] bg-[#E6F2EE] px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#0D4B3F] dark:border-[#32C2A2]/25 dark:bg-[#19302A] dark:text-[#5CE0C1] sm:px-3 sm:py-1 sm:text-[10.5px]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                {t('featKicker')}
              </div>
              <h2 className="font-display text-[23px] font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-[31px]">
                {lang === 'bn' ? (
                  t('featTitle')
                ) : (
                  <>
                    Featured{' '}
                    <span className="font-serif font-semibold italic text-[#136656] dark:text-[#46D2B2]">
                      listings
                    </span>
                  </>
                )}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 shadow-[0_1px_4px_rgba(14,61,50,0.05)]">
                {(
                  [
                    { key: 'featured', label: t('featTabFeatured') },
                    { key: 'drops', label: t('featTabDrops') },
                    { key: 'popular', label: lang === 'bn' ? 'জনপ্রিয়' : 'Most Viewed' },
                    { key: 'newest', label: t('featTabNewest') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFeedTab(tab.key)}
                    className={`relative overflow-hidden rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-colors cursor-pointer ${
                      feedTab === tab.key
                        ? 'text-white dark:text-[#06211B]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {feedTab === tab.key && (
                      <motion.span
                        layoutId="home-feed-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[#136656] dark:bg-[#32C2A2]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                ))}
              </div>
              <Link
                href="/listings"
                className="inline-flex items-center gap-1 text-[13px] font-bold text-[var(--ink)] transition-colors hover:text-[var(--brand-text)]"
              >
                {t('featSeeAll')} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-[18px] lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          ) : displayedListings.length === 0 ? (
            <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-12 text-center shadow-[var(--shadow-card)]">
              <p className="text-base font-bold text-[var(--ink)]">{t('featEmptyTitle')}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{t('featEmptySub')}</p>
              <Link href="/listings" className="mt-5 inline-block">
                <Button variant="primary">{t('featBrowseBtn')}</Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-clip">
              <AnimatePresence mode="wait">
                <motion.div
                  key={feedTab}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className={`grid grid-cols-2 gap-2.5 sm:gap-[18px] ${
                    displayedListings.length === 3
                      ? 'lg:grid-cols-3'
                      : displayedListings.length <= 2
                        ? 'lg:grid-cols-2'
                        : 'lg:grid-cols-4'
                  }`}
                >
                  {displayedListings.map((item) => (
                    <ListingCard key={item._id} listing={item} />
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </div>
      </section>

      {/* 3.5 SHOP BY BUDGET & CONDITION GRADING GUIDE */}
      <BudgetConditionSection listings={heroPool} loading={loading} />

      {/* 3.6 SHOP BY CITY — LOCAL PICKUP HUBS */}
      <CityBrowseSection listings={heroPool} loading={loading} />

      {/* 4. V8 UNIFIED ARCHITECTURAL SPLIT SHOWCASE (SIMPLE AS THAT + WHY BECHEDAW.COM + AI THUMBNAIL) */}
      <section className="site-aura-surface bg-[var(--band)] py-10 sm:py-14">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-frame)] lg:grid-cols-[1.12fr_0.88fr] lg:rounded-[28px]">
            {/* LEFT PANEL: SIMPLE AS THAT (4 Exact Steps — 2×2 Hairline Matrix) */}
            <div className="flex flex-col bg-[var(--surface)] px-5 pb-5 pt-6 sm:px-[38px] sm:pb-7 sm:pt-9">
              <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:mb-6 sm:flex-row">
                <div>
                  <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#C2D9D0] bg-[#E6F2EE] px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#0D4B3F] dark:border-[#32C2A2]/25 dark:bg-[#19302A] dark:text-[#5CE0C1] sm:px-3 sm:py-1 sm:text-[10px]">
                    <span className="h-[6px] w-[6px] rounded-full bg-[var(--honey)]" />
                    {t('simpleKicker')}
                  </div>
                  <h2 className="font-display text-[21px] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)] sm:text-[27px]">
                    {lang === 'bn' ? (
                      t('simpleTitle')
                    ) : (
                      <>
                        Good deals, four calm{' '}
                        <span className="font-serif font-semibold italic text-[#136656] dark:text-[#46D2B2]">
                          steps.
                        </span>
                      </>
                    )}
                  </h2>
                </div>

                {/* Buyers / Sellers Switch */}
                <div className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] p-[3px] sm:mt-1.5">
                  {(
                    [
                      { key: 'buyers', label: t('simpleBuyers') },
                      { key: 'sellers', label: t('simpleSellers') },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.key}
                      type="button"
                      onClick={() => setStepTab(st.key)}
                      className={`relative rounded-full px-3 py-1 text-[11.5px] font-bold transition-colors cursor-pointer ${
                        stepTab === st.key
                          ? 'text-[var(--brand-ink)]'
                          : 'text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {stepTab === st.key && (
                        <motion.span
                          layoutId="showcase-step-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[var(--brand)]"
                        />
                      )}
                      <span className="relative z-10">{st.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid flex-1 grid-cols-2 border-y border-[var(--border-soft)]">
                {steps.map((s, idx) => {
                  const isEven = idx % 2 === 1;
                  const isBottom = idx >= 2;
                  return (
                    <div
                      key={`${stepTab}-${s.n}`}
                      className={`flex flex-col py-4 sm:py-5 ${
                        isEven
                          ? 'border-l border-[var(--border-soft)] pl-3.5 sm:pl-6'
                          : 'pr-3.5 sm:pr-5'
                      } ${isBottom ? 'border-t border-[var(--border-soft)]' : ''}`}
                    >
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="font-display text-[13px] font-extrabold tracking-[0.04em] text-[var(--brand-text)] tabular-nums">
                          {stepIndex(s.n)}
                        </span>
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-text)] sm:h-8 sm:w-8">
                          {s.icon}
                        </span>
                      </div>
                      <h3 className="text-[12.5px] font-bold leading-snug text-[var(--ink)] sm:text-[14.5px]">
                        {s.t}
                      </h3>
                      <p className="mt-1 text-[11px] leading-[1.45] text-[var(--muted)] sm:text-[12.5px] sm:leading-[1.5]">
                        {s.d}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-4 text-[11px] font-semibold text-[var(--muted)] sm:text-[12px]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-[7px] w-[7px] rounded-full bg-[var(--brand)]" />
                  {t('simpleFootNote')}
                </span>
                <span className="hidden text-[var(--border)] sm:inline">&middot;</span>
                <span>{t('simpleFootMeta')}</span>
              </div>
            </div>

            {/* RIGHT PANEL: DEEP FOREST LEDGER + V8 AI DOCK WITH ROUNDED-SQUARE THUMBNAIL */}
            <div className="panel-forest flex flex-col px-5 pb-5 pt-6 text-[#EEF5F2] sm:px-[34px] sm:pb-7 sm:pt-9">
              <div>
                <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#F2B142]/30 bg-[#F2B142]/12 px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#F6CA70] sm:px-3 sm:py-1 sm:text-[10px]">
                  <span className="h-[6px] w-[6px] rounded-full bg-[#F2B142]" />
                  {t('whyKicker')}
                </div>
                <h3 className="font-display mb-4 text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-white sm:mb-[18px] sm:text-[25px]">
                  {lang === 'bn' ? (
                    t('whyTitle')
                  ) : (
                    <>
                      Built for trust, not{' '}
                      <span className="font-serif font-semibold italic text-[#5CE0C1]">
                        guesswork.
                      </span>
                    </>
                  )}
                </h3>
              </div>

              <div className="flex flex-1 flex-col border-t border-white/10">
                {whyItems.map((w) => (
                  <div
                    key={w.t}
                    className="flex items-center gap-3.5 border-b border-white/10 py-3"
                  >
                    <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] border border-[#32C2A2]/25 bg-[#32C2A2]/14 text-[#5CE0C1]">
                      {w.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-bold leading-snug text-white">{w.t}</div>
                      <div className="text-[12px] leading-snug text-[#A9C4BC]">{w.d}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* V8 AI Shopping Assistant Dock WITH Rounded-Square Product Thumbnail */}
              <div className="mt-4 rounded-[18px] border border-white/13 bg-white/[0.06] p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.07em] text-[#F6CA70]">
                    <Sparkles className="h-3 w-3" />
                    {t('aiDockLabel')}
                  </span>
                  <span className="truncate rounded-full border border-white/10 bg-white/[0.07] px-2 py-0.5 text-[10.5px] font-medium text-[#A9C4BC]">
                    {t('aiDockQuery')}
                  </span>
                </div>

                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                  <Link href={aiMatch.href} className="group flex min-w-0 flex-1 items-center gap-3">
                    <img
                      src={aiMatch.image}
                      alt={aiMatch.title}
                      className="h-11 w-11 shrink-0 rounded-[11px] border-[1.5px] border-white/22 bg-[#14312A] object-cover shadow-md transition-transform group-hover:scale-105"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-bold leading-snug text-white group-hover:text-[#5CE0C1]">
                        {aiMatch.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-[#A9C4BC]">
                        <span className="font-price font-bold text-[#5CE0C1]">
                          {formatBDTLocale(aiMatch.price, lang)}
                        </span>
                        <span>&middot;</span>
                        <span className="truncate">{translateLocation(aiMatch.location, lang)}</span>
                        <span className="hidden sm:inline">&middot;</span>
                        <span className="hidden sm:inline">{t('aiDockLive')}</span>
                      </div>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={openAiDrawer}
                    className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-[#F2B142] px-4 text-[12px] font-extrabold text-[#2B1C03] transition-all hover:brightness-95 cursor-pointer"
                  >
                    {t('aiDockBtn')} &rarr;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIALS */}
      <section className="site-aura-surface bg-[var(--bg)] py-10 sm:py-12">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <CommunityReviews
            reviews={testimonials}
            totalCount={testimonialsMeta.total}
            avgRating={testimonialsMeta.avgRating}
          />
        </div>
      </section>

      {/* 5.5 SAFE TRADE ESSENTIALS & FAQ ACCORDION */}
      <SafeTradeFaqSection />

      {/* 6. SELLER CTA */}
      <section className="site-aura-surface bg-[var(--bg)] py-10 sm:py-12">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          {/* Seller CTA Bar — signature diagonal forest texture + orbital radar arcs */}
          <div className="relative overflow-hidden rounded-[26px] border border-[#32C2A2]/25 bg-[repeating-linear-gradient(-45deg,transparent_0_12px,rgba(255,255,255,0.022)_12px_13px),linear-gradient(155deg,#103A30_0%,#061F19_100%)] px-6 py-8 text-white shadow-[0_24px_50px_-22px_rgba(13,75,63,0.52)] sm:px-10 sm:py-10">
            <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#32C2A2]/18 blur-3xl" />
            <svg
              aria-hidden="true"
              viewBox="0 0 220 220"
              className="pointer-events-none absolute -bottom-16 -right-8 h-56 w-56 opacity-20"
              fill="none"
            >
              <circle cx="110" cy="110" r="54" stroke="#5CE0C1" strokeDasharray="4 5" />
              <circle cx="110" cy="110" r="88" stroke="#F2B142" strokeOpacity="0.7" />
            </svg>
            <div className="relative z-10 flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#F2B142]/30 bg-[#F2B142]/12 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.11em] text-[#F6CA70]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                  {lang === 'bn' ? 'সেলার হিসেবে শুরু করুন' : 'Start Selling Safely'}
                </div>
                <h2 className="font-display text-[22px] font-extrabold tracking-[-0.025em] text-white sm:text-[30px]">
                  {lang === 'bn' ? (
                    t('ctaTitle')
                  ) : (
                    <>
                      Ready to give your items a{' '}
                      <span className="font-serif font-semibold italic text-[#5CE0C1]">
                        second home?
                      </span>
                    </>
                  )}
                </h2>
                <p className="mt-1.5 text-[13.5px] text-[#A6C2BA] sm:text-[14.5px]">{t('ctaSub')}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link href="/become-seller" className="shrink-0">
                  <Button variant="honey" size="lg">
                    {t('heroStartSelling')} <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/listings" className="shrink-0">
                  <Button
                    variant="secondary"
                    size="lg"
                    className="border-white/25 bg-white/10 text-white hover:bg-white/20"
                  >
                    {t('heroExplore')}
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
