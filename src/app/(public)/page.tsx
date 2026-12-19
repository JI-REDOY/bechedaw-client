'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  CreditCard,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatBDTLocale, formatNumberLocale, translateCategory, translateLocation } from '@/lib/i18n';
import { apiFetch } from '@/lib/api';
import type { Category, Listing, Review } from '@/types';

const FALLBACK_HERO = [
  {
    id: '',
    title: 'iPhone 13 (128GB)',
    location: 'Dhanmondi, Dhaka',
    price: 29000,
    image: 'https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=800&q=85',
    href: '/listings?search=iPhone',
  },
  {
    id: '',
    title: 'Sony A6400 Kit',
    location: 'Banani',
    price: 58500,
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&q=85',
    href: '/listings?category=electronics',
  },
  {
    id: '',
    title: 'Teak Study Desk',
    location: 'Uttara',
    price: 14500,
    image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&q=85',
    href: '/listings?category=furniture',
  },
];

const FALLBACK_CAT_IMG: Record<string, string> = {
  electronics: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=900&q=80',
  furniture: 'https://images.unsplash.com/photo-1503602642458-232111445657?w=500&q=80',
  vehicles: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=500&q=80',
  books: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&q=80',
  fashion: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500&q=80',
  'home-appliances': 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=900&q=80',
};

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

type FeedTab = 'featured' | 'drops' | 'newest';
type StepTab = 'buyers' | 'sellers';

export default function HomePage() {
  const router = useRouter();
  const { lang, t } = useLanguage();

  const [featured, setFeatured] = useState<Listing[]>([]);
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [testimonials, setTestimonials] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  const [heroQuery, setHeroQuery] = useState('');
  const [heroCity, setHeroCity] = useState('Dhaka');
  const [feedTab, setFeedTab] = useState<FeedTab>('featured');
  const [stepTab, setStepTab] = useState<StepTab>('buyers');

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ success: boolean; data: Listing[] }>('/listings/featured').catch(() => ({
        success: false,
        data: [],
      })),
      apiFetch<{ success: boolean; data: Listing[] }>('/listings?sort=newest&limit=16').catch(() => ({
        success: false,
        data: [],
      })),
      apiFetch<{ success: boolean; data: Category[] }>('/categories').catch(() => ({
        success: false,
        data: [],
      })),
      apiFetch<{ success: boolean; data: Review[] }>('/reviews/testimonials').catch(() => ({
        success: false,
        data: [],
      })),
    ]).then(([featRes, allRes, catRes, revRes]) => {
      if (!active) return;
      setFeatured(featRes.data || []);
      setAllListings(allRes.data || []);
      setCategories(catRes.data || []);
      setTestimonials(revRes.data || []);
      setLoading(false);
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
    return allListings.slice(0, 8);
  }, [feedTab, featured, allListings]);

  const heroTiles = useMemo(() => {
    const pool = [...featured, ...allListings];
    const matchers = [/iphone/i, /sony|a6400|camera/i, /teak|desk/i];
    return FALLBACK_HERO.map((tile, idx) => {
      const match = pool.find((item) => matchers[idx].test(item.title));
      return {
        ...tile,
        href: match ? `/listings/${match._id}` : tile.href,
      };
    });
  }, [featured, allListings]);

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
      {/* 1. HERO SECTION (LOCKED V7) */}
      <section className="hero-bg relative overflow-hidden py-8 sm:py-12 lg:py-[54px]">
        <div className="mx-auto grid max-w-[1260px] grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
          >
            <div className="mb-3.5 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
              <span className="h-[7px] w-[7px] rounded-full bg-[var(--honey)] shadow-[0_0_0_3px_var(--honey-soft)]" />
              {t('heroEyebrow')}
            </div>

            <h1 className="font-display mb-4 text-[34px] font-extrabold leading-[1.08] tracking-[-0.04em] text-[var(--ink)] sm:text-[46px] lg:text-[54px]">
              {t('heroTitleStart')}{' '}
              <span className="text-[var(--brand-text)] underline decoration-[var(--honey)] decoration-[5px] underline-offset-[6px]">
                {t('heroTitleHl')}
              </span>
            </h1>

            <p className="mb-6 max-w-[500px] text-[14.5px] leading-[1.65] text-[var(--muted)] sm:text-[16px]">
              {t('heroSub')}
            </p>

            {/* Pill Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mb-4 flex max-w-[520px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1.5 pl-4 shadow-[var(--shadow-float)]"
            >
              <Search className="h-4 w-4 shrink-0 text-[var(--subtle)]" />
              <input
                type="text"
                value={heroQuery}
                onChange={(e) => setHeroQuery(e.target.value)}
                placeholder={t('heroPlaceholder')}
                className="min-w-0 flex-1 bg-transparent text-[13.5px] text-[var(--ink)] placeholder:text-[var(--subtle)] focus:outline-none"
              />
              <span className="hidden h-5 w-px bg-[var(--border)] sm:block" />
              <select
                value={heroCity}
                onChange={(e) => setHeroCity(e.target.value)}
                aria-label="Select city"
                className="hidden cursor-pointer bg-transparent pr-1 text-[13px] font-semibold text-[var(--ink)] focus:outline-none sm:block"
              >
                {CITIES.map((city) => (
                  <option
                    key={city.val}
                    value={city.val}
                    className="bg-[var(--surface)] text-[var(--ink)]"
                  >
                    {lang === 'bn' ? city.bn : city.val}
                  </option>
                ))}
              </select>
              <Button type="submit" variant="primary" size="md" className="shrink-0 px-5">
                {t('heroSearchBtn')}
              </Button>
            </form>

            {/* Trending Chips */}
            <div className="mb-6 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--subtle)]">{t('heroPopular')}</span>
              {TRENDING_CHIPS.map((chip) => (
                <Link
                  key={chip.val}
                  href={`/listings?search=${encodeURIComponent(chip.val)}`}
                  className="rounded-full bg-[var(--band)] px-3 py-1 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)]"
                >
                  {lang === 'bn' ? chip.bn : chip.en}
                </Link>
              ))}
            </div>

            {/* CTAs */}
            <div className="mb-6 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center">
              <Link href="/become-seller">
                <Button variant="primary" size="lg" className="w-full sm:w-auto">
                  {t('heroStartSelling')} <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/listings">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  {t('heroExplore')}
                </Button>
              </Link>
            </div>

            {/* Trust Row */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[12.5px] text-[var(--muted)]">
              <div className="flex items-center gap-2.5">
                <div className="flex -space-x-2">
                  <img
                    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80"
                    alt=""
                    className="h-7 w-7 rounded-full border-2 border-[var(--bg)] object-cover"
                  />
                  <img
                    src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&q=80"
                    alt=""
                    className="h-7 w-7 rounded-full border-2 border-[var(--bg)] object-cover"
                  />
                  <img
                    src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80"
                    alt=""
                    className="h-7 w-7 rounded-full border-2 border-[var(--bg)] object-cover"
                  />
                </div>
                <span>
                  <strong className="text-[var(--ink)]">{t('heroTrustVerified')}</strong>{' '}
                  {t('heroTrustSellers')}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[var(--brand-soft)] text-xs font-extrabold text-[var(--brand-text)]">
                  ✓
                </span>
                <span>
                  <strong className="text-[var(--ink)]">{t('heroTrustProtected')}</strong>{' '}
                  {t('heroTrustPayments')}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Organic 3-Photo Mosaic + Floating Trust Badge */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
            className="relative grid grid-cols-2 grid-rows-[195px_138px] gap-2.5 sm:grid-rows-[210px_170px] lg:h-[438px] lg:grid-cols-[1.15fr_0.85fr] lg:grid-rows-2 lg:gap-4"
          >
            {/* Main Tall Tile */}
            <Link
              href={heroTiles[0].href}
              className="group relative col-span-2 overflow-hidden rounded-[18px] bg-[var(--surface-tint)] shadow-[var(--shadow-card)] lg:col-span-1 lg:row-span-2 lg:rounded-[26px]"
            >
              <img
                src={heroTiles[0].image}
                alt={heroTiles[0].title}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A1C18]/85 via-[#0A1C18]/20 to-transparent" />
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--glass)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] backdrop-blur-md">
                <span className="h-[7px] w-[7px] rounded-full bg-[var(--honey)]" />
                {t('heroBadge')}
              </span>
              <div className="absolute bottom-3 left-3 right-3 flex flex-col items-start justify-between gap-1 text-white sm:bottom-4 sm:left-4 sm:right-4 sm:flex-row sm:items-end">
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-bold leading-tight sm:text-[14.5px]">
                    {heroTiles[0].title}
                  </div>
                  <div className="truncate text-[11px] text-white/85">{translateLocation(heroTiles[0].location, lang)}</div>
                </div>
                <span className="font-price shrink-0 rounded-full border border-white/25 bg-[#0A1C18]/75 px-2.5 py-0.5 text-[11.5px] font-bold backdrop-blur-md sm:text-[13px]">
                  {formatBDTLocale(heroTiles[0].price, lang)}
                </span>
              </div>
            </Link>

            {/* Two Stacked Side Tiles */}
            {heroTiles.slice(1, 3).map((tile) => (
              <Link
                key={tile.title}
                href={tile.href}
                className="group relative overflow-hidden rounded-[18px] bg-[var(--surface-tint)] shadow-[var(--shadow-card)] lg:rounded-[26px]"
              >
                <img
                  src={tile.image}
                  alt={tile.title}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1C18]/85 via-[#0A1C18]/20 to-transparent" />
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-col items-start justify-between gap-1 text-white sm:bottom-3.5 sm:left-3.5 sm:right-3.5 lg:flex-row lg:items-end">
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-bold leading-tight sm:text-[14px]">
                      {tile.title}
                    </div>
                    <div className="truncate text-[10.5px] text-white/85 sm:text-[11px]">
                      {translateLocation(tile.location, lang)}
                    </div>
                  </div>
                  <span className="font-price shrink-0 rounded-full border border-white/25 bg-[#0A1C18]/75 px-2 py-0.5 text-[10.5px] font-bold backdrop-blur-md sm:text-[12px]">
                    {formatBDTLocale(tile.price, lang)}
                  </span>
                </div>
              </Link>
            ))}

            {/* Floating Trust Score Badge (Desktop) */}
            <div className="absolute -left-7 bottom-[74px] hidden items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[var(--shadow-float)] lg:flex">
              <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[var(--honey-soft)] text-[15px] font-extrabold text-[#B47710]">
                ★
              </div>
              <div>
                <div className="text-[12.5px] font-extrabold text-[var(--ink)]">
                  {t('heroScoreTitle')}
                </div>
                <div className="text-[11px] text-[var(--muted)]">{t('heroScoreSub')}</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. ORIGINAL 4×2 BENTO PHOTO MOSAIC CATEGORIES */}
      <section className="bg-[var(--band)] py-10 sm:py-14">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
                {t('catKicker')}
              </div>
              <h2 className="font-display text-[23px] font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-[30px]">
                {t('catTitle')}
              </h2>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[var(--brand-text)] hover:underline"
            >
              {t('catAll')} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className={`h-[130px] rounded-[18px] sm:h-[184px] sm:rounded-[22px] ${
                    i === 0 || i === 5 ? 'col-span-2' : ''
                  }`}
                />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
              {t('catEmpty')}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4 lg:grid-rows-[184px_184px]">
              {categories.slice(0, 6).map((cat, idx) => {
                const isWide = idx === 0 || idx === 5;
                const img = cat.image || FALLBACK_CAT_IMG[cat.slug] || FALLBACK_CAT_IMG.electronics;
                return (
                  <Link
                    key={cat._id}
                    href={`/categories/${cat.slug}`}
                    className={`group relative block overflow-hidden rounded-[16px] border border-[var(--border-soft)] bg-[var(--surface-tint)] shadow-[var(--shadow-card)] sm:rounded-[22px] ${
                      isWide ? 'col-span-2 h-[142px] lg:h-auto' : 'h-[126px] lg:h-auto'
                    }`}
                  >
                    <img
                      src={img}
                      alt={translateCategory(cat.name, lang)}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#091513]/90 via-[#091513]/26 to-[#091513]/12" />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0A1C18]/65 px-2.5 py-0.5 text-[10px] font-bold text-[#5CE0C1] backdrop-blur-md tabular-nums sm:left-4 sm:top-4">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                      {formatNumberLocale(cat.listingCount ?? 0, lang)}{' '}
                      {lang === 'bn'
                        ? t('catListingsUnit')
                        : (cat.listingCount ?? 0) === 1
                          ? 'listing'
                          : 'listings'}
                    </span>
                    <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white sm:bottom-4 sm:left-[18px] sm:right-[18px]">
                      <div className="min-w-0">
                        <div className="font-display truncate text-[15.5px] font-extrabold leading-tight sm:text-[19px]">
                          {translateCategory(cat.name, lang)}
                        </div>
                        <div className="mt-0.5 hidden truncate text-[11px] text-white/80 sm:block">
                          {lang === 'bn'
                            ? `${translateCategory(cat.name, lang)} বিভাগের ভেরিফায়েড পণ্য`
                            : cat.description || `Explore ${cat.name.toLowerCase()}`}
                        </div>
                      </div>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/18 text-white backdrop-blur-md transition-all duration-200 group-hover:scale-105 group-hover:border-[#F2B142] group-hover:bg-[#F2B142] group-hover:text-[#2B1C03] sm:h-9 sm:w-9">
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-4 sm:w-4" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 3. FEATURED LISTINGS (2-COL MOBILE + FRAMER MOTION TABS) */}
      <section className="bg-[var(--bg)] py-10 sm:py-[60px]">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
            <div>
              <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
                {t('featKicker')}
              </div>
              <h2 className="font-display text-[23px] font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-[30px]">
                {t('featTitle')}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] p-1">
                {(
                  [
                    { key: 'featured', label: t('featTabFeatured') },
                    { key: 'drops', label: t('featTabDrops') },
                    { key: 'newest', label: t('featTabNewest') },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFeedTab(tab.key)}
                    className={`relative rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                      feedTab === tab.key
                        ? 'text-[var(--brand-ink)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {feedTab === tab.key && (
                      <motion.span
                        layoutId="home-feed-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[var(--brand)]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                ))}
              </div>
              <Link
                href="/listings"
                className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[var(--brand-text)] hover:underline"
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
            <div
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
            </div>
          )}
        </div>
      </section>

      {/* 4. V8 UNIFIED ARCHITECTURAL SPLIT SHOWCASE (SIMPLE AS THAT + WHY BECHEDAW.COM + AI THUMBNAIL) */}
      <section className="bg-[var(--band)] py-10 sm:py-14">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-frame)] lg:grid-cols-[1.12fr_0.88fr] lg:rounded-[28px]">
            {/* LEFT PANEL: SIMPLE AS THAT (4 Exact Steps — 2×2 Hairline Matrix) */}
            <div className="flex flex-col bg-[var(--surface)] px-5 pb-5 pt-6 sm:px-[38px] sm:pb-7 sm:pt-9">
              <div className="mb-5 flex flex-col items-start justify-between gap-3 sm:mb-6 sm:flex-row">
                <div>
                  <div className="mb-1.5 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
                    <span className="h-[7px] w-[7px] rounded-full bg-[var(--honey)] shadow-[0_0_0_3px_var(--honey-soft)]" />
                    {t('simpleKicker')}
                  </div>
                  <h2 className="font-display text-[21px] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)] sm:text-[27px]">
                    {t('simpleTitle')}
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
                <div className="mb-1.5 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#F5C76A]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#F2B142]" />
                  {t('whyKicker')}
                </div>
                <h3 className="font-display mb-4 text-[20px] font-extrabold leading-tight tracking-[-0.02em] text-white sm:mb-[18px] sm:text-[24px]">
                  {t('whyTitle')}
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

      {/* 5. TESTIMONIALS + SELLER CTA */}
      <section className="bg-[var(--bg)] py-10 sm:py-14">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          {testimonials.length > 0 && (
            <div className="mb-10">
              <div className="mb-6">
                <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
                  {t('commKicker')}
                </div>
                <h2 className="font-display text-[23px] font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-[30px]">
                  {t('commTitle')}
                </h2>
              </div>

              <div
                className={`grid grid-cols-1 gap-4 ${
                  testimonials.slice(0, 3).length === 2
                    ? 'md:grid-cols-2'
                    : testimonials.slice(0, 3).length === 1
                      ? 'max-w-2xl'
                      : 'md:grid-cols-3'
                }`}
              >
                {testimonials.slice(0, 3).map((rev) => (
                  <div
                    key={rev._id}
                    className="flex flex-col justify-between gap-3 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--brand)]/35 hover:shadow-[var(--shadow-float)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5 text-[var(--honey)]">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </div>
                        <span className="font-price rounded-full bg-[var(--honey-soft)] px-2 py-0.5 text-[10.5px] font-extrabold text-[var(--honey-ink)]">
                          {lang === 'bn' ? `${formatNumberLocale(rev.rating, lang)}.০ / ৫` : `${rev.rating}.0 / 5`}
                        </span>
                      </div>
                      <p className="mt-3 text-[13.5px] leading-[1.65] text-[var(--ink)]">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2.5 border-t border-[var(--border-soft)] pt-3.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-xs font-extrabold text-[var(--brand-text)]">
                          {(rev.reviewerId?.name || 'B').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-bold text-[var(--ink)]">
                            {rev.reviewerId?.name || 'Verified Buyer'}
                          </div>
                          <div className="truncate text-[11px] font-semibold text-[var(--brand-text)]">
                            ✓ {t('verifiedPurchase')}
                          </div>
                        </div>
                      </div>
                      {rev.listingId?.title && (
                        <span className="hidden max-w-[160px] truncate rounded-full bg-[var(--band)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--muted)] sm:inline-block">
                          {rev.listingId.title}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Seller CTA Bar */}
          <div className="panel-forest relative overflow-hidden rounded-[24px] px-6 py-8 text-white shadow-[var(--shadow-frame)] sm:px-10 sm:py-9">
            <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-[#32C2A2]/18 blur-3xl" />
            <div className="relative z-10 flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <div className="mb-1.5 inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#F6CA70]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                  {lang === 'bn' ? 'সেলার হিসেবে শুরু করুন' : 'Start Selling Safely'}
                </div>
                <h2 className="font-display text-[22px] font-extrabold tracking-[-0.025em] text-white sm:text-[28px]">
                  {t('ctaTitle')}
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
