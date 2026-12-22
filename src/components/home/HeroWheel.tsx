'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Flame,
  MapPin,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatBDTLocale, formatNumberLocale, toBanglaDigits, translateLocation } from '@/lib/i18n';
import type { Listing } from '@/types';
import { FALLBACK_HERO } from './HeroMosaic';

const AVATARS = [
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&q=80',
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&q=80',
];

const QUICK_CHIPS = ['iPhone 13', 'MacBook Air', 'Teak Desk', 'Sony Camera', 'Books'];
const AUTO_SLIDE_MS = 2200;
const SLIDE_DURATION_S = 0.46;
const VISIBLE_OFFSETS = [-3, -2, -1, 0, 1, 2, 3];

// Exact normalized coordinates of the 4 golden beacon dots in /images/hero-v2-globe.png (2000×1125)
const GLOBE_BEACONS = [
  { en: 'Chattogram', bn: 'চট্টগ্রাম', x: 13.95, y: 85.74, pos: '-translate-x-1/2 translate-y-1.5' },
  { en: 'Banani', bn: 'বনানী', x: 32.25, y: 88.84, pos: '-translate-x-1/2 -translate-y-[calc(100%+7px)]' },
  { en: 'Gulshan', bn: 'গুলশান', x: 67.53, y: 88.8, pos: '-translate-x-1/2 -translate-y-[calc(100%+7px)]' },
  { en: 'Dhaka', bn: 'ঢাকা', x: 86.1, y: 85.78, pos: '-translate-x-1/2 translate-y-2' },
];

interface HeroCardItem {
  id: string;
  title: string;
  location: string;
  price: number;
  rating?: number | null;
  reviewCount: number;
  sellerName: string;
  verified: boolean;
  image: string;
  href: string;
}

interface HeroWheelProps {
  listings: Listing[];
  trustScore: number;
  reviewCount: number;
  aiMatch: {
    title: string;
    price: number;
    location: string;
    image: string;
    href: string;
  };
  heroQuery: string;
  setHeroQuery: (v: string) => void;
  heroCity: string;
  setHeroCity: (v: string) => void;
  cities: Array<{ val: string; bn: string }>;
  trendingChips: Array<{ val: string; en: string; bn: string }>;
  onSearch: (e: React.FormEvent) => void;
  onOpenAi: () => void;
}

function cleanShortTitle(raw: string): string {
  const withoutDash = raw.split(/\s[—–-]\s/)[0]?.trim() || raw.trim();
  const withoutParen = withoutDash.split(/\s*\(/)[0]?.trim();
  if (withoutParen && withoutParen.length >= 6 && withoutDash.length > 26) {
    return withoutParen;
  }
  return withoutDash;
}

export function HeroWheel({
  listings,
  aiMatch,
  heroQuery,
  setHeroQuery,
  heroCity,
  setHeroCity,
  cities,
  trendingChips,
  onSearch,
  onOpenAi,
}: HeroWheelProps) {
  const { lang, tr } = useLanguage();
  const prefersReducedMotion = useReducedMotion();

  const [paused, setPaused] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [isShortDesktop, setIsShortDesktop] = useState(false);
  const preloadedRef = useRef<Set<string>>(new Set());
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const mqMobile = window.matchMedia('(max-width: 639px)');
    const mqShort = window.matchMedia('(max-height: 819px)');
    const sync = () => {
      setIsMobile(mqMobile.matches);
      setIsShortDesktop(!mqMobile.matches && mqShort.matches);
    };
    sync();
    mqMobile.addEventListener('change', sync);
    mqShort.addEventListener('change', sync);
    return () => {
      mqMobile.removeEventListener('change', sync);
      mqShort.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const items = useMemo<HeroCardItem[]>(() => {
    const seen = new Set<string>();
    const real: HeroCardItem[] = [];
    for (const item of listings) {
      if (!item?._id || seen.has(item._id) || !item.images?.[0]) continue;
      seen.add(item._id);
      const seller = item.sellerId && typeof item.sellerId === 'object' ? item.sellerId : null;
      const ratingNum =
        typeof item.sellerRating === 'number' && (item.sellerReviewCount || 0) > 0
          ? item.sellerRating
          : null;
      const sellerName =
        (seller?.businessName && seller.businessName.trim()) ||
        (seller?.name && seller.name.trim()) ||
        tr('Bechedaw Seller', 'বেচেদাও সেলার');
      real.push({
        id: item._id,
        title: cleanShortTitle(item.title),
        location: translateLocation(item.location.split(',')[0]?.trim() || item.location, lang),
        price: item.price,
        rating: ratingNum,
        reviewCount: typeof item.sellerReviewCount === 'number' ? item.sellerReviewCount : 0,
        sellerName,
        verified: Boolean(seller?.isIdentityVerified),
        image: item.images[0],
        href: `/listings/${item._id}`,
      });
    }

    if (real.length >= 5) return real;

    const fallback: HeroCardItem[] = [
      ...FALLBACK_HERO.map((f) => ({
        id: f.id,
        title: f.title,
        location: f.location.split(',')[0],
        price: f.price,
        rating: 4.8,
        reviewCount: 4,
        sellerName: 'Verified Shop',
        verified: true,
        image: f.image,
        href: f.href,
      })),
      {
        id: 'fallback-watch',
        title: 'Seiko Automatic Watch',
        location: 'Zindabazar',
        price: 11500,
        rating: 4.8,
        reviewCount: 3,
        sellerName: 'Sylhet Time',
        verified: false,
        image: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=700&q=80',
        href: '/listings?category=fashion',
      },
      {
        id: 'fallback-books',
        title: 'Design & Coding Books',
        location: 'Nilkhet',
        price: 1850,
        rating: 4.9,
        reviewCount: 5,
        sellerName: 'Nilkhet Shelf',
        verified: false,
        image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=700&q=80',
        href: '/listings?category=books',
      },
    ];

    if (real.length === 0) return fallback;
    const merged = [...real];
    let i = 0;
    while (merged.length < 5) {
      merged.push(fallback[i % fallback.length]);
      i += 1;
    }
    return merged;
  }, [listings, lang, tr]);

  const total = items.length;
  const [step, setStep] = useState(2);
  const activeIndex = ((step % total) + total) % total;

  // Real DB Price Drop deals sorted by highest discount % (falls back cleanly to top real item)
  const priceDropDeals = useMemo(() => {
    const withDrops = listings
      .filter(
        (item) =>
          Boolean(item?._id && item.images?.[0] && item.previousPrice && item.previousPrice > item.price),
      )
      .map((item) => {
        const prev = item.previousPrice as number;
        const savings = prev - item.price;
        const pct = Math.max(1, Math.min(99, Math.round((savings / prev) * 100)));
        return {
          id: item._id,
          title: cleanShortTitle(item.title),
          location: translateLocation(item.location.split(',')[0]?.trim() || item.location, lang),
          price: item.price,
          previousPrice: prev,
          savings,
          pct,
          image: item.images[0],
          href: `/listings/${item._id}`,
        };
      })
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 6);

    if (withDrops.length > 0) return withDrops;

    const fallbackItem = listings.find((i) => i?._id && i.images?.[0]);
    if (fallbackItem) {
      return [
        {
          id: fallbackItem._id,
          title: cleanShortTitle(fallbackItem.title),
          location: translateLocation(
            fallbackItem.location.split(',')[0]?.trim() || fallbackItem.location,
            lang,
          ),
          price: fallbackItem.price,
          previousPrice: 0,
          savings: 0,
          pct: 0,
          image: fallbackItem.images[0],
          href: `/listings/${fallbackItem._id}`,
        },
      ];
    }

    return [
      {
        id: 'fallback-deal',
        title: cleanShortTitle(aiMatch.title),
        location: translateLocation(aiMatch.location, lang),
        price: aiMatch.price,
        previousPrice: 0,
        savings: 0,
        pct: 0,
        image: aiMatch.image,
        href: aiMatch.href,
      },
    ];
  }, [listings, aiMatch, lang]);

  const [dealIdx, setDealIdx] = useState(0);
  useEffect(() => {
    if (priceDropDeals.length <= 1 || prefersReducedMotion || !tabVisible) return;
    const t = window.setInterval(() => {
      setDealIdx((i) => (i + 1) % priceDropDeals.length);
    }, 4500);
    return () => window.clearInterval(t);
  }, [priceDropDeals.length, prefersReducedMotion, tabVisible]);

  const activeDeal = priceDropDeals[dealIdx % priceDropDeals.length] || priceDropDeals[0];

  // Preload upcoming listing photos for seamless gliding
  useEffect(() => {
    if (total <= 1) return;
    for (const offset of [1, 2, 3, -1]) {
      const idx = (((activeIndex + offset) % total) + total) % total;
      const src = items[idx]?.image;
      if (!src || preloadedRef.current.has(src)) continue;
      preloadedRef.current.add(src);
      const img = new window.Image();
      img.src = src;
    }
  }, [activeIndex, items, total]);

  // Smooth auto-scroll every 2.2s (keeps running under mouse hover; pauses only during touch swipe & tab hidden)
  useEffect(() => {
    if (total <= 1 || paused || !tabVisible || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setStep((s) => s + 1);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [total, paused, tabVisible, prefersReducedMotion]);

  const wheelSlots = VISIBLE_OFFSETS.map((offset) => {
    const virtualIndex = step + offset;
    const poolIdx = ((virtualIndex % total) + total) % total;
    return {
      slotKey: `hero-v2-${virtualIndex}`,
      offset,
      item: items[poolIdx],
    };
  });

  // Matches exact CARD_TILTS (-8°, -3.5°, 0°, +3.5°, +8°) on PC; miniature 5-card fan (~60% smaller area) on mobile
  const getCardPose = (offset: number) => {
    const abs = Math.abs(offset);
    const dir = offset < 0 ? -1 : offset > 0 ? 1 : 0;
    const x1 = isMobile ? 115 : isShortDesktop ? 216 : 236;
    const x2 = isMobile ? 214 : isShortDesktop ? 426 : 464;
    const x3 = isMobile ? 310 : isShortDesktop ? 640 : 695;
    if (abs === 0)
      return { x: 0, y: isMobile ? -8 : -22, rotate: 0, scale: isMobile ? 1.04 : 1.06, opacity: 1, zIndex: 30 };
    if (abs === 1)
      return {
        x: dir * x1,
        y: isMobile ? 3 : -4,
        rotate: dir * (isMobile ? 4.5 : 3.5),
        scale: isMobile ? 0.92 : 0.97,
        opacity: isMobile ? 0.96 : 1,
        zIndex: 20,
      };
    if (abs === 2)
      return {
        x: dir * x2,
        y: isMobile ? 16 : 16,
        rotate: dir * (isMobile ? 9 : 8),
        scale: isMobile ? 0.84 : 0.94,
        opacity: isMobile ? 0.82 : 1,
        zIndex: 10,
      };
    return { x: dir * x3, y: isMobile ? 30 : 44, rotate: dir * 12, scale: isMobile ? 0.78 : 0.86, opacity: 0, zIndex: 5 };
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    if (startX !== null && endX !== null) {
      const dx = endX - startX;
      if (dx < -32) setStep((s) => s + 1);
      else if (dx > 32) setStep((s) => s - 1);
    }
    window.setTimeout(() => setPaused(false), 1100);
  };

  const chips = trendingChips?.length
    ? trendingChips.map((c) => ({ val: c.val, label: lang === 'bn' ? c.bn : c.en }))
    : QUICK_CHIPS.map((c) => ({ val: c, label: c }));

  const activeItem = items[activeIndex] || items[0];
  const activeRatingVal =
    activeItem && typeof activeItem.rating === 'number' && activeItem.reviewCount > 0
      ? activeItem.rating
      : null;

  return (
    <section
      className="site-aura-surface isolate relative flex w-full flex-col justify-between overflow-hidden bg-[#F7FAF8] pt-4 dark:bg-[var(--bg)] sm:pt-5 lg:h-[calc(100dvh-120px)] lg:min-h-[600px] lg:pt-3 [@media(min-height:820px)]:lg:pt-10"
    >
      {/* Layer 1: Exact transparent Topographic Lines & Dashed Orbit PNG (visible in light & night themes!) */}
      <img
        src="/images/hero-v2-topo-orbit.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full select-none object-cover object-center opacity-85 dark:opacity-35 dark:invert-[0.85] dark:brightness-110"
      />

      {/* Left Floating Card — seated DEAD-CENTER on the left dashed orbit (~14.2%) showing LIVE Active Seller Rating */}
      {activeItem && (
        <div className="absolute left-[14.2%] top-[24%] z-30 hidden w-[216px] -translate-x-1/2 -rotate-2 rounded-[20px] border border-[#0D4B3F]/12 bg-white/62 p-3.5 text-left shadow-[0_12px_30px_rgba(13,75,63,0.08)] dark:border-white/16 dark:bg-[#14201D]/62 lg:block xl:w-[228px] xl:p-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeItem.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
            >
              <div className="flex items-center justify-between gap-2">
                {activeRatingVal !== null ? (
                  <>
                    <span className="font-price text-[16px] font-extrabold text-[#102521] tabular-nums dark:text-[var(--ink)]">
                      {lang === 'bn'
                        ? `${toBanglaDigits(activeRatingVal.toFixed(1))} / ৫`
                        : `${activeRatingVal.toFixed(1)} / 5`}
                    </span>
                    <div className="flex items-center gap-0.5 text-[#F2B142]">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-3.5 w-3.5 ${
                            i < Math.round(activeRatingVal) ? 'fill-current' : 'opacity-25'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3F0]/75 px-2 py-0.5 text-[11px] font-bold text-[#4F655D] dark:bg-[var(--surface-soft)]/75 dark:text-[var(--muted)]">
                    <Star className="h-3 w-3 text-[#F2B142]" />
                    {tr('New Seller', 'নতুন সেলার')}
                  </span>
                )}
              </div>

              <div className="mt-1.5 truncate text-[12px] font-bold text-[#102521] dark:text-[var(--ink)]">
                {activeItem.sellerName}
              </div>
              <p className="mt-0.5 text-[11px] font-medium text-[#5F756C] dark:text-[var(--muted)]">
                {activeRatingVal !== null
                  ? lang === 'bn'
                    ? `${formatNumberLocale(activeItem.reviewCount, lang)}টি ভেরিফায়েড রিভিউ`
                    : `Based on ${activeItem.reviewCount} seller ${activeItem.reviewCount === 1 ? 'review' : 'reviews'}`
                  : tr('No reviews yet · Listed in', 'এখনো রিভিউ নেই · ') + ' ' + activeItem.location}
              </p>

              <div className="mt-2.5 flex items-center gap-1.5">
                {activeItem.verified ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F2EE]/80 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0D4B3F] dark:bg-[var(--brand-soft)]/80 dark:text-[var(--brand-text)]">
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                    {tr('NID-Approved Seller', 'NID-অনুমোদিত সেলার')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3F0]/75 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#4F655D] dark:bg-[var(--surface-soft)]/75 dark:text-[var(--muted)]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    {tr('Moderated Listing', 'মডারেটেড লিস্টিং')}
                  </span>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* Right Floating Card — seated DEAD-CENTER on the right dashed orbit (~85.8%) showing Live Price Drop Deal */}
      {activeDeal && (
        <div className="absolute right-[14.2%] top-[24%] z-30 hidden w-[224px] translate-x-1/2 rotate-2 rounded-[20px] border border-[#0D4B3F]/12 bg-white/62 p-3.5 text-left shadow-[0_12px_30px_rgba(13,75,63,0.08)] dark:border-white/16 dark:bg-[#14201D]/62 lg:block xl:w-[238px] xl:p-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeDeal.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#102521] dark:text-[var(--ink)]">
                  <Flame className="h-3.5 w-3.5 shrink-0 text-[#EA580C] dark:text-[#FB923C]" />
                  {activeDeal.pct > 0
                    ? tr('Live Price Drop', 'লাইভ দাম কমেছে')
                    : tr('Featured Deal', 'সেরা ডিল')}
                </span>
                {activeDeal.pct > 0 && (
                  <span className="shrink-0 rounded-full bg-[#F2B142] px-2 py-0.5 text-[10px] font-extrabold leading-none text-[#352203] tabular-nums">
                    -{lang === 'bn' ? toBanglaDigits(activeDeal.pct) : activeDeal.pct}%
                  </span>
                )}
              </div>

              <Link
                href={activeDeal.href}
                className="group mt-2.5 flex items-center gap-2.5 rounded-xl border border-[#0D4B3F]/10 bg-white/55 p-2 transition hover:border-[#136656]/35 hover:bg-white/75 dark:border-white/12 dark:bg-[var(--surface-soft)]/55"
              >
                <img
                  src={activeDeal.image}
                  alt={activeDeal.title}
                  className="h-10 w-10 shrink-0 rounded-lg bg-[#EEF3F0] object-cover dark:bg-[var(--surface-soft)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px] font-bold text-[#102521] group-hover:text-[#136656] dark:text-[var(--ink)] dark:group-hover:text-[#46D2B2]">
                    {activeDeal.title}
                  </div>
                  <div className="font-price mt-0.5 flex items-baseline gap-1.5 truncate">
                    <span className="text-[11.5px] font-extrabold text-[#0D4B3F] dark:text-[#46D2B2]">
                      {formatBDTLocale(activeDeal.price, lang)}
                    </span>
                    {activeDeal.previousPrice > activeDeal.price && (
                      <span className="text-[10px] text-[#6E827A] line-through">
                        {formatBDTLocale(activeDeal.previousPrice, lang)}
                      </span>
                    )}
                  </div>
                </div>
              </Link>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#0D4B3F]/10 pt-2 text-[10.5px] font-medium text-[#3B554B] dark:border-white/12 dark:text-[var(--muted)]">
                <span className="inline-flex min-w-0 items-center gap-1 truncate">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0D4B3F] dark:text-[var(--brand-text)]" />
                  <span className="truncate">
                    {activeDeal.savings > 0
                      ? tr(
                          `60s lock · Save ${formatBDTLocale(activeDeal.savings, lang)}`,
                          `৬০ সে. লক · সাশ্রয় ${formatBDTLocale(activeDeal.savings, lang)}`,
                        )
                      : tr(`60s lock · ${activeDeal.location}`, `৬০ সে. লক · ${activeDeal.location}`)}
                  </span>
                </span>
                <Link
                  href={activeDeal.href}
                  className="shrink-0 font-bold text-[#0D4B3F] hover:underline dark:text-[#46D2B2]"
                >
                  {tr('View →', 'দেখুন →')}
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* Centered Hero Content */}
      <div className="relative z-20 mx-auto w-full max-w-[1220px] px-4 text-center sm:px-6">

        {/* Eyebrow Badge */}
        <div className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#D4E6DE] bg-[#E6F2EE] px-3 py-1 text-[9.5px] font-semibold uppercase tracking-[0.07em] text-[#0D4B3F] dark:border-[var(--brand)]/25 dark:bg-[var(--brand-soft)] dark:text-[var(--brand-text)] sm:gap-2 sm:px-3.5 sm:text-[11px] sm:tracking-[0.08em]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#2AAD80] sm:h-2 sm:w-2" />
          <span className="truncate">{tr('Verified Local Marketplace · Bangladesh', 'ভেরিফায়েড লোকাল মার্কেটপ্লেস · বাংলাদেশ')}</span>
        </div>

        {/* Headline */}
        <h1 className="mx-auto mt-2 max-w-2xl text-[27px] font-bold leading-[1.08] tracking-[-0.03em] text-[#102521] dark:text-[var(--ink)] min-[390px]:text-[32px] sm:mt-2.5 sm:text-[46px] sm:leading-[1.07] sm:tracking-[-0.025em] lg:text-[48px] [@media(min-height:820px)]:lg:mt-4 [@media(min-height:820px)]:lg:text-[60px]">
          {tr('Great things deserve a', 'ভালো জিনিসেরও প্রাপ্য')}
          <span className="relative mt-0.5 block font-serif font-medium italic text-[#136656] dark:text-[var(--brand-text)] [@media(min-height:820px)]:lg:mt-1">
            {tr('second life.', 'নতুন জীবন।')}
            <svg
              className="mx-auto mt-0.5 h-2.5 w-44 sm:h-3 sm:w-[280px]"
              viewBox="0 0 320 14"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 10C96 2.5 224 2.5 316 8.5"
                stroke="#F2B142"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
            </svg>
          </span>
        </h1>

        <p className="mx-auto mt-1.5 max-w-[336px] text-[12.5px] leading-[1.44] text-[#4C625A] dark:text-[var(--muted)] sm:mt-2 sm:max-w-[470px] sm:text-[14.5px] sm:leading-[1.48] [@media(min-height:820px)]:lg:mt-3 [@media(min-height:820px)]:lg:text-[15.5px]">
          {tr(
            'Buy and sell pre-owned goods with real, verified neighbors. Admin-reviewed sellers & protected SSLCommerz checkout.',
            'যাচাইকৃত প্রতিবেশীদের সাথে নিরাপদে পুরনো পণ্য কেনাবেচা করুন। অ্যাডমিন-অনুমোদিত সেলার ও সুরক্ষিত SSLCommerz পেমেন্ট।',
          )}
        </p>

        {/* AI Search Bar — clean magnifying glass, spacious borderless city select, deep emerald pill button */}
        <form
          onSubmit={onSearch}
          className="mx-auto mt-3 flex w-full max-w-[540px] items-center rounded-full border border-[#DCE6E2] bg-white p-1.5 pl-4 shadow-[0_10px_28px_rgba(11,76,58,0.06)] dark:border-[var(--border)] dark:bg-[var(--surface)] sm:mt-3.5 sm:max-w-[560px] sm:pl-5 [@media(min-height:820px)]:lg:mt-5"
        >
          <Search className="h-[17px] w-[17px] shrink-0 text-[#6F807A] dark:text-[var(--subtle)]" />
          <input
            type="text"
            value={heroQuery}
            onChange={(e) => setHeroQuery(e.target.value)}
            placeholder={tr(
              "Ask Bechedaw AI: 'iPhone under 30k'...",
              "Bechedaw AI: '৩০ হাজারে আইফোন'...",
            )}
            className="min-w-0 flex-1 bg-transparent px-2.5 text-[13px] text-[#102521] placeholder:text-[#667871] focus:outline-none dark:text-[var(--ink)] dark:placeholder:text-[var(--subtle)] sm:px-3 sm:text-[14px]"
          />
          <div className="relative hidden shrink-0 items-center border-l border-[#DCE5E2] pl-4 pr-2 dark:border-[var(--border)] sm:flex">
            <select
              value={heroCity}
              onChange={(e) => setHeroCity(e.target.value)}
              aria-label={tr('Select city', 'শহর নির্বাচন করুন')}
              className="min-w-[96px] cursor-pointer appearance-none bg-transparent pr-6 text-[13.5px] font-medium text-[#102521] focus:outline-none dark:text-[var(--ink)]"
            >
              {cities.map((c) => (
                <option key={c.val} value={c.val} className="bg-[var(--surface)] text-[var(--ink)]">
                  {lang === 'bn' ? c.bn : c.val}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#3F534C] dark:text-[var(--muted)]" />
          </div>
          <button
            type="submit"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D4B3F] px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-[#136656] dark:bg-[var(--brand)] dark:text-[var(--brand-ink)] sm:px-5 sm:py-2.5 sm:text-[13.5px]"
          >
            {tr('Search', 'খুঁজুন')}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        {/* Quick Category Chips — clean single-row swipe on mobile, centered wrap on sm+ */}
        <div className="-mx-4 mt-2 flex flex-nowrap items-center justify-start gap-1.5 overflow-x-auto px-4 pb-0.5 text-[11.5px] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mt-2.5 sm:flex-wrap sm:justify-center sm:gap-2 sm:overflow-visible sm:px-0 sm:text-[12px] [@media(min-height:820px)]:lg:mt-3.5">
          {chips.map((chip) => (
            <button
              key={chip.val}
              type="button"
              onClick={() => setHeroQuery(chip.val)}
              className="shrink-0 cursor-pointer rounded-full border border-[#DDE7E2] bg-white px-3 py-1 font-medium text-[#2A4239] transition hover:border-[#0D4B3F] hover:text-[#0D4B3F] dark:border-[var(--border)] dark:bg-[var(--surface)] dark:text-[var(--ink)] dark:hover:border-[var(--brand)] sm:px-3.5"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Compact Mobile Live Active Seller Rating Pill (replaces side orbit cards below lg) */}
        {activeItem && (
          <div className="mt-2 flex justify-center sm:mt-2.5 lg:hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`mob-rate-${activeItem.id}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22 }}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#E0EBE6] bg-white/92 px-3 py-1 text-[11px] font-semibold text-[#102521] shadow-xs backdrop-blur-sm dark:border-[var(--border)] dark:bg-[var(--surface)]/92 dark:text-[var(--ink)]"
              >
                <Star className="h-3 w-3 shrink-0 fill-[#F2B142] text-[#F2B142]" />
                {activeRatingVal !== null ? (
                  <span className="font-price shrink-0 font-extrabold tabular-nums">
                    {lang === 'bn'
                      ? toBanglaDigits(activeRatingVal.toFixed(1))
                      : activeRatingVal.toFixed(1)}
                  </span>
                ) : (
                  <span className="shrink-0 text-[#4F655D] dark:text-[var(--muted)]">
                    {tr('New', 'নতুন')}
                  </span>
                )}
                <span className="text-[#B8C7C1] dark:text-white/25">·</span>
                <span className="truncate text-[#3B554B] dark:text-[var(--muted)]">
                  {activeItem.sellerName}
                </span>
                {activeItem.verified && (
                  <>
                    <span className="text-[#B8C7C1] dark:text-white/25">·</span>
                    <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#136656] dark:text-[#46D2B2]" />
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Lower Curved Dark Emerald Globe Stage + Smoothly Auto-Scrolling Frosted Cards */}
      <div
        className="relative mt-3.5 pb-3.5 pt-1.5 sm:mt-4 sm:pb-2 sm:pt-2 lg:mt-1 lg:pt-1 [@media(min-height:820px)]:lg:mt-6 [@media(min-height:820px)]:lg:pb-5 [@media(min-height:820px)]:lg:pt-2"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Exact User Transparent Dark Globe PNG + location labels pinned to its 4 golden beacon dots */}
        <div className="pointer-events-none absolute bottom-[-64px] left-1/2 z-0 w-[285%] max-w-none -translate-x-1/2 select-none sm:bottom-[-48px] sm:w-[155%] lg:bottom-[-62px] lg:w-[106%] lg:min-w-[1440px]">
          <img
            src="/images/hero-v2-globe.png"
            alt=""
            aria-hidden="true"
            className="block h-auto w-full dark:brightness-[0.88] dark:contrast-[1.06]"
          />
          {GLOBE_BEACONS.map((beacon) => (
            <span
              key={beacon.en}
              style={{ left: `${beacon.x}%`, top: `${beacon.y}%` }}
              className={`absolute hidden whitespace-nowrap text-[10.5px] font-semibold tracking-[0.03em] text-[#F6CA70]/92 drop-shadow-[0_1px_5px_rgba(0,0,0,0.75)] lg:block xl:text-[11px] ${beacon.pos}`}
            >
              {lang === 'bn' ? beacon.bn : beacon.en}
            </span>
          ))}
        </div>

        {/* 5 Tilted Frosted-Translucent Cards */}
        <div className="relative z-10 mx-auto max-w-[1280px] px-4">
          <div className="relative h-[160px] w-full overflow-visible sm:h-[228px] lg:h-[214px] [@media(min-height:820px)]:lg:h-[268px]">
            {wheelSlots.map(({ slotKey, offset, item }) => {
              const isCenter = offset === 0;
              const isVisible = Math.abs(offset) <= 2;
              const pose = getCardPose(offset);

              return (
                <motion.article
                  key={slotKey}
                  initial={false}
                  animate={{
                    x: pose.x,
                    y: pose.y,
                    rotate: pose.rotate,
                    scale: pose.scale,
                    opacity: pose.opacity,
                  }}
                  transition={{
                    duration: prefersReducedMotion ? 0.01 : SLIDE_DURATION_S,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{
                    zIndex: pose.zIndex,
                    pointerEvents: isVisible ? 'auto' : 'none',
                    willChange: 'transform, opacity',
                  }}
                  onClick={() => {
                    if (!isCenter) setStep((s) => s + offset);
                  }}
                  className={`group absolute left-1/2 top-[12px] w-[112px] -ml-[56px] shrink-0 cursor-pointer rounded-[12px] p-1.5 backdrop-blur-md transition-shadow duration-300 sm:top-[16px] sm:w-[206px] sm:-ml-[103px] sm:rounded-[18px] sm:p-2 lg:top-[8px] lg:w-[196px] lg:-ml-[98px] [@media(min-height:820px)]:lg:top-[16px] [@media(min-height:820px)]:lg:w-[222px] [@media(min-height:820px)]:lg:-ml-[111px] [@media(min-height:820px)]:lg:p-2.5 ${
                    isCenter
                      ? 'bg-white/85 ring-[1.5px] ring-[#F2B142] shadow-[0_14px_34px_rgba(0,0,0,0.34)] dark:bg-[#132620]/85 sm:ring-2 sm:shadow-[0_22px_50px_rgba(0,0,0,0.38)]'
                      : 'bg-white/75 ring-1 ring-white/65 shadow-[0_10px_22px_rgba(0,0,0,0.24)] hover:bg-white/88 dark:bg-[#132620]/72 dark:ring-white/15 dark:hover:bg-[#132620]/85 sm:shadow-[0_14px_30px_rgba(0,0,0,0.28)]'
                  }`}
                >
                  {/* Product Photo */}
                  <Link
                    href={item.href}
                    onClick={(e) => {
                      if (!isCenter) e.preventDefault();
                    }}
                    className="relative block aspect-[1/0.86] overflow-hidden rounded-[8px] bg-[#F1F5F3] dark:bg-[var(--surface-soft)] sm:rounded-[12px]"
                  >
                    <img
                      src={item.image}
                      alt={item.title}
                      draggable={false}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Center Rating Badge */}
                    {isCenter && (item.rating !== null && item.rating !== undefined || item.verified) && (
                      <div className="absolute right-1.5 top-1.5 rounded-lg bg-white/90 px-1.5 py-0.5 text-center shadow-sm backdrop-blur-sm dark:bg-[#0D1A16]/88 sm:right-2 sm:top-2 sm:rounded-xl sm:px-2.5 sm:py-1">
                        {typeof item.rating === 'number' && item.reviewCount > 0 && (
                          <div className="flex items-center justify-center gap-0.5 text-[8.5px] font-bold text-[#102521] dark:text-white sm:text-[11.5px]">
                            <Star className="h-2.5 w-2.5 fill-[#F2B142] text-[#F2B142] sm:h-3 sm:w-3" />
                            {lang === 'bn'
                              ? toBanglaDigits(item.rating.toFixed(1))
                              : item.rating.toFixed(1)}
                          </div>
                        )}
                        {item.verified && (
                          <div className="text-[7px] font-semibold leading-tight text-[#136656] dark:text-[#46D2B2] sm:text-[9.5px]">
                            {tr('Verified', 'ভেরিফায়েড')}
                          </div>
                        )}
                      </div>
                    )}
                  </Link>

                  {/* Clean Frosted Card Text */}
                  <Link
                    href={item.href}
                    onClick={(e) => {
                      if (!isCenter) e.preventDefault();
                    }}
                    className="block px-0.5 pb-0.5 pt-1.5 text-left sm:pt-2.5"
                  >
                    <h3 className="truncate text-[9.5px] font-bold leading-tight text-[#102521] dark:text-white sm:text-[13px]">
                      {item.title}
                    </h3>
                    <div className="mt-0.5 flex items-center justify-between gap-1 text-[8px] sm:mt-1 sm:gap-2 sm:text-[12px]">
                      <span className="inline-flex min-w-0 items-center gap-0.5 truncate text-[#3E554C] dark:text-[#B8D0C7] sm:gap-1">
                        <MapPin className="h-2.5 w-2.5 shrink-0 text-[#136656] dark:text-[#46D2B2] sm:h-3 sm:w-3" />
                        <span className="truncate">{item.location}</span>
                      </span>
                      <span className="shrink-0 font-bold text-[#0D4B3F] dark:text-[#5CE0C1]">
                        ৳{Number(item.price).toLocaleString('en-US')}
                      </span>
                    </div>
                  </Link>
                </motion.article>
              );
            })}
          </div>

          {/* Centered Bottom Buttons + Trust Line */}
          <div className="mt-1.5 flex flex-col items-center justify-center gap-2 sm:mt-1 sm:gap-1.5 [@media(min-height:820px)]:lg:mt-3 [@media(min-height:820px)]:lg:gap-3">
            <div className="flex w-auto flex-wrap items-center justify-center gap-2 sm:gap-3">
              <Link
                href="/become-seller"
                className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full bg-[#F2B142] px-3.5 py-1.5 text-[11px] font-bold text-[#352203] shadow-sm transition hover:brightness-105 sm:gap-1.5 sm:px-6 sm:py-2 sm:text-[13.5px] [@media(min-height:820px)]:lg:py-2.5"
              >
                {tr('Start Selling', 'বিক্রি শুরু করুন')}
                <ArrowRight className="h-3 w-3 shrink-0 sm:h-4 sm:w-4" />
              </Link>
              <Link
                href="/listings"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-white/40 bg-white/[0.06] px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/15 sm:bg-transparent sm:px-6 sm:py-2 sm:text-[13.5px] [@media(min-height:820px)]:lg:py-2.5"
              >
                {tr('Explore Listings', 'পণ্য দেখুন')}
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5 text-[9.5px] text-white/85 sm:gap-2 sm:text-[12px]">
              <div className="flex -space-x-1.5">
                {AVATARS.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt=""
                    className="h-4 w-4 rounded-full border border-[#08362B] bg-[#DCEAE4] object-cover sm:h-5 sm:w-5"
                  />
                ))}
              </div>
              <span className="font-medium text-white">{tr('Verified', 'ভেরিফায়েড')}</span>
              <span className="text-white/65">{tr('local sellers ·', 'লোকাল সেলার ·')}</span>
              <CheckCircle2 className="h-3 w-3 text-[#32C2A2] sm:h-3.5 sm:w-3.5" />
              <span className="font-medium text-white">{tr('Protected', 'সুরক্ষিত')}</span>
              <span className="text-white/65">{tr('online payments', 'অনলাইন পেমেন্ট')}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
