'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  Bot,
  ChevronLeft,
  ChevronRight,
  Lock,
  Star,
} from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LanguageToggle } from '@/components/shared/LanguageToggle';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import {
  formatBDTLocale,
  formatNumberLocale,
  toBanglaDigits,
  translateCondition,
  translateLocation,
} from '@/lib/i18n';
import type { Listing } from '@/types';

interface AuthShellProps {
  mode: 'login' | 'register';
  children: React.ReactNode;
}

interface AuthTile {
  id: string;
  title: string;
  location: string;
  price: number;
  image: string;
  condition: string;
  href: string;
  sellerShop?: string;
  sellerRating?: number | null;
  sellerReviewCount?: number;
}

const SWAP_INTERVAL_MS = 5000;

const FALLBACK_TILES: AuthTile[] = [
  {
    id: 'auth-fallback-iphone',
    title: 'iPhone 13 (128GB)',
    location: 'Dhanmondi, Dhaka',
    price: 29000,
    image: 'https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=800&q=85',
    condition: 'like-new',
    href: '/listings?search=iPhone',
  },
  {
    id: 'auth-fallback-sony',
    title: 'Sony A6400 Kit',
    location: 'Banani',
    price: 58500,
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&q=85',
    condition: 'like-new',
    href: '/listings?category=electronics',
  },
  {
    id: 'auth-fallback-desk',
    title: 'Teak Study Desk',
    location: 'Uttara',
    price: 14500,
    image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&q=85',
    condition: 'like-new',
    href: '/listings?category=furniture',
  },
];

function cleanTileTitle(raw: string): string {
  const withoutDash = raw.split(/\s[—–-]\s/)[0]?.trim() || raw.trim();
  const withoutParen = withoutDash.split(/\s*\(/)[0]?.trim();
  if (withoutParen && withoutParen.length >= 6 && withoutDash.length > 26) return withoutParen;
  return withoutDash;
}

function shortLoc(raw: string): string {
  return raw.split(',')[0]?.trim() || raw;
}

function listingToTile(item: Listing, idxFallback: number): AuthTile {
  const seller = item.sellerId && typeof item.sellerId === 'object' ? item.sellerId : null;
  return {
    id: item._id,
    title: cleanTileTitle(item.title),
    location: shortLoc(item.location),
    price: item.price,
    image: item.images?.[0] || FALLBACK_TILES[idxFallback % FALLBACK_TILES.length].image,
    condition: item.condition || 'used',
    href: `/listings/${item._id}`,
    sellerShop: seller?.businessName || seller?.name || undefined,
    sellerRating:
      typeof item.sellerRating === 'number'
        ? item.sellerRating
        : item.sellerRating === null
          ? null
          : undefined,
    sellerReviewCount:
      typeof item.sellerReviewCount === 'number' ? item.sellerReviewCount : undefined,
  };
}

function AuthTileImg({
  src,
  alt,
  fallbackSrc,
}: {
  src: string;
  alt: string;
  fallbackSrc: string;
}) {
  const [imgSrc, setImgSrc] = useState(src);
  useEffect(() => {
    setImgSrc(src);
  }, [src]);
  return (
    <img
      src={imgSrc}
      alt={alt}
      onError={() => {
        if (imgSrc !== fallbackSrc) setImgSrc(fallbackSrc);
      }}
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
    />
  );
}

export function AuthShell({ mode, children }: AuthShellProps) {
  const { lang, tr } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const isLogin = mode === 'login';

  const [listings, setListings] = useState<Listing[]>([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const preloadedRef = useRef<Set<string>>(new Set());

  // Fetch ALL live approved listings so the auth showcase rotates just like the Home Hero
  useEffect(() => {
    let active = true;
    apiFetch<{ success: boolean; data: Listing[]; meta?: { totalPages?: number } }>(
      '/listings?sort=newest&limit=48',
    )
      .then((res) => {
        if (!active) return;
        const firstPage = res.data || [];
        setListings(firstPage);
        const totalPages = Math.min(res.meta?.totalPages || 1, 5);
        if (totalPages > 1) {
          Promise.all(
            Array.from({ length: totalPages - 1 }, (_, i) =>
              apiFetch<{ success: boolean; data: Listing[] }>(
                `/listings?sort=newest&limit=48&page=${i + 2}`,
              ).catch(() => ({ success: false, data: [] })),
            ),
          ).then((extra) => {
            if (!active) return;
            const more = extra.flatMap((p) => p.data || []);
            if (more.length > 0) {
              setListings((prev) => {
                const seen = new Set(prev.map((x) => x._id));
                return [...prev, ...more.filter((x) => !seen.has(x._id))];
              });
            }
          });
        }
      })
      .catch(() => {
        if (active) setListings([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const slides = useMemo<AuthTile[][]>(() => {
    const matchers = [/iphone\s*13/i, /sony|a6400|camera/i, /teak|desk/i];
    const matchedIds = new Set<string>();

    const initialSlide: AuthTile[] = FALLBACK_TILES.map((tile, idx) => {
      const match = listings.find(
        (item) => !matchedIds.has(item._id) && matchers[idx].test(item.title),
      );
      if (match) matchedIds.add(match._id);
      const seller = match?.sellerId && typeof match.sellerId === 'object' ? match.sellerId : null;
      return {
        ...tile,
        href: match ? `/listings/${match._id}` : tile.href,
        condition: match?.condition || tile.condition,
        sellerShop: seller?.businessName || seller?.name || undefined,
        sellerRating:
          typeof match?.sellerRating === 'number'
            ? match.sellerRating
            : match?.sellerRating === null
              ? null
              : undefined,
        sellerReviewCount:
          typeof match?.sellerReviewCount === 'number' ? match.sellerReviewCount : undefined,
      };
    });

    const seen = new Set<string>(matchedIds);
    const rest: Listing[] = [];
    for (const item of listings) {
      if (!item?._id || seen.has(item._id)) continue;
      if (!Array.isArray(item.images) || !item.images[0]) continue;
      seen.add(item._id);
      rest.push(item);
    }

    const result: AuthTile[][] = [initialSlide];
    if (rest.length === 0) return result;

    // Interleave across categories for balanced variety
    const byCat = new Map<string, Listing[]>();
    for (const item of rest) {
      const k =
        typeof item.categoryId === 'object' && item.categoryId?.slug
          ? item.categoryId.slug
          : typeof item.categoryId === 'string'
            ? item.categoryId
            : 'other';
      const arr = byCat.get(k) || [];
      arr.push(item);
      byCat.set(k, arr);
    }
    const buckets = Array.from(byCat.values());
    const interleaved: Listing[] = [];
    let round = 0;
    let added = true;
    while (added) {
      added = false;
      for (const b of buckets) {
        if (round < b.length) {
          interleaved.push(b[round]);
          added = true;
        }
      }
      round += 1;
    }

    for (let i = 0; i < interleaved.length; i += 3) {
      const chunk = interleaved.slice(i, i + 3);
      if (chunk.length < 3) {
        const ids = new Set(chunk.map((c) => c._id));
        for (const cand of interleaved) {
          if (chunk.length >= 3) break;
          if (!ids.has(cand._id)) {
            chunk.push(cand);
            ids.add(cand._id);
          }
        }
      }
      if (chunk.length === 3) result.push(chunk.map((item, j) => listingToTile(item, j)));
    }
    return result;
  }, [listings]);

  const totalSlides = slides.length;
  const activeIndex = slideIdx % totalSlides;
  const current = slides[activeIndex] || FALLBACK_TILES;
  const mainTile = current[0];
  const sideTiles = current.slice(1, 3);

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (totalSlides <= 1) return;
    const next = slides[(activeIndex + 1) % totalSlides];
    for (const t of next) {
      if (!t.image || preloadedRef.current.has(t.image)) continue;
      preloadedRef.current.add(t.image);
      const img = new window.Image();
      img.src = t.image;
    }
  }, [activeIndex, slides, totalSlides]);

  useEffect(() => {
    if (slideIdx >= totalSlides) setSlideIdx(0);
  }, [slideIdx, totalSlides]);

  useEffect(() => {
    if (totalSlides <= 1 || paused || !tabVisible || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % totalSlides);
    }, SWAP_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [totalSlides, paused, tabVisible, prefersReducedMotion]);

  const hasShopReviews =
    typeof mainTile.sellerReviewCount === 'number' &&
    mainTile.sellerReviewCount > 0 &&
    typeof mainTile.sellerRating === 'number';
  const explicitZero = mainTile.sellerReviewCount === 0 && Boolean(mainTile.sellerShop);

  const scoreValue = hasShopReviews
    ? (mainTile.sellerRating as number)
    : explicitZero
      ? 0
      : 4.8;

  const scoreTitle = hasShopReviews
    ? lang === 'bn'
      ? `${toBanglaDigits((mainTile.sellerRating as number).toFixed(1))} / ৫`
      : `${(mainTile.sellerRating as number).toFixed(1)} / 5`
    : explicitZero
      ? tr('New Verified Shop', 'নতুন ভেরিফায়েড শপ')
      : tr('4.8 / 5 Trust Score', '৪.৮ / ৫ ট্রাস্ট স্কোর');

  const scoreSub = hasShopReviews
    ? lang === 'bn'
      ? `${formatNumberLocale(mainTile.sellerReviewCount as number, lang)} টি রিভিউ${mainTile.sellerShop ? ` · ${mainTile.sellerShop}` : ''}`
      : `${mainTile.sellerReviewCount} ${mainTile.sellerReviewCount === 1 ? 'review' : 'reviews'}${mainTile.sellerShop ? ` · ${mainTile.sellerShop}` : ''}`
    : explicitZero
      ? tr(`No reviews yet · ${mainTile.sellerShop}`, `এখনো রিভিউ নেই · ${mainTile.sellerShop}`)
      : tr('Delivered order reviews only', 'ডেলিভার্ড অর্ডার রিভিউ ভিত্তিক');

  const badgeText =
    activeIndex === 0
      ? tr('Verified · Like New', 'ভেরিফায়েড · প্রায় নতুন')
      : `${lang === 'bn' ? 'ভেরিফায়েড' : 'Verified'} · ${translateCondition(mainTile.condition, lang)}`;

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSlideIdx((prev) => (prev - 1 + totalSlides) % totalSlides);
  };
  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSlideIdx((prev) => (prev + 1) % totalSlides);
  };

  return (
    <div className="site-aura-surface relative min-h-screen w-full bg-[#F5F9F7] p-2.5 dark:bg-[var(--bg)] sm:p-4 lg:h-screen lg:overflow-hidden lg:p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto grid h-full w-full max-w-[1320px] grid-cols-1 overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] shadow-[0_28px_72px_-30px_rgba(13,75,63,0.28)] dark:shadow-[0_28px_80px_-24px_rgba(0,0,0,0.65)] sm:rounded-[30px] lg:grid-cols-12"
      >
        {/* Left Editorial Forest Panel (with live rotating Hero-matched bento!) */}
        <div className="panel-forest relative hidden flex-col justify-between overflow-hidden p-7 text-white lg:col-span-6 lg:flex xl:p-9">
          {/* Subtle architectural concentric orbital arcs echoing Hero */}
          <svg
            aria-hidden="true"
            viewBox="0 0 640 760"
            fill="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.16]"
          >
            <circle cx="580" cy="80" r="210" stroke="#5CE0C1" strokeWidth="1" />
            <circle cx="580" cy="80" r="300" stroke="#5CE0C1" strokeWidth="1" strokeDasharray="5 6" />
            <circle cx="40" cy="700" r="240" stroke="#F2B142" strokeWidth="1" />
            <circle cx="40" cy="700" r="330" stroke="#5CE0C1" strokeWidth="1" strokeDasharray="4 7" />
          </svg>
          {/* Subtle decorative glows */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#32C2A2]/18 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#F2B142]/12 blur-3xl" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between">
            <BrandLogo variant="dark" size="md" href="/" />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-[#D5E6E1] transition hover:bg-white/15 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {tr('Back to Home', 'হোমে ফিরুন')}
            </Link>
          </div>

          {/* Center Editorial Copy + Live Rotating Photo Bento */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center gap-4 py-3">
            <div className="shrink-0">
              <div className="inline-flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#F6CA70]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                {isLogin
                  ? tr('Verified Local Marketplace · Bangladesh', 'ভেরিফায়েড লোকাল মার্কেটপ্লেস · বাংলাদেশ')
                  : tr('Trusted Pre-Owned Community', 'বিশ্বস্ত পুরোনো পণ্যের কমিউনিটি')}
              </div>

              <h2 className="font-display mt-2 text-[clamp(26px,2.5vw,38px)] font-extrabold leading-[1.08] tracking-[-0.03em] text-white">
                {isLogin ? (
                  <>
                    {tr('Welcome back to', 'স্বাগতম আপনার বিশ্বস্ত')}{' '}
                    <span className="relative inline-block font-serif font-medium italic text-[#5CE0C1]">
                      {tr('trusted trade.', 'মার্কেটপ্লেসে।')}
                      <svg
                        viewBox="0 0 220 12"
                        fill="none"
                        aria-hidden="true"
                        className="absolute -bottom-1 left-0 h-2.5 w-full"
                      >
                        <path
                          d="M3 8.5C68 2 152 2 217 7"
                          stroke="#F2B142"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </>
                ) : (
                  <>
                    {tr('Buy smart. Sell with', 'নিরাপদে কিনুন, নিশ্চিন্তে')}{' '}
                    <span className="relative inline-block font-serif font-medium italic text-[#5CE0C1]">
                      {tr('confidence.', 'বিক্রি করুন।')}
                      <svg
                        viewBox="0 0 220 12"
                        fill="none"
                        aria-hidden="true"
                        className="absolute -bottom-1 left-0 h-2.5 w-full"
                      >
                        <path
                          d="M3 8.5C68 2 152 2 217 7"
                          stroke="#F2B142"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </>
                )}
              </h2>

              <p className="mt-2 max-w-[460px] text-[13px] leading-relaxed text-[#A9C4BC]">
                {isLogin
                  ? tr(
                      'Track protected orders, reply to verified buyers & sellers, and manage your listings from one clean dashboard.',
                      'সুরক্ষিত অর্ডার ট্র্যাক করুন, ভেরিফায়েড ক্রেতা-বিক্রেতার সাথে চ্যাট করুন এবং এক জায়গায় সব লিস্টিং সামলান।',
                    )
                  : tr(
                      'Every seller is admin-reviewed, listings are moderated, and online payments are verified server-side.',
                      'প্রতিটি সেলার অ্যাডমিন দ্বারা যাচাইকৃত, লিস্টিং মডারেটেড এবং অনলাইন পেমেন্ট সার্ভার-সাইডে সুরক্ষিত।',
                    )}
              </p>
            </div>

            {/* Dynamic 5s Rotating Bento Collage (identical craft to Home Hero!) */}
            <div
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
              className="relative h-[clamp(240px,37vh,340px)] w-full shrink-0"
            >
              <div className="grid h-full w-full grid-cols-12 gap-3">
                {/* Main Tall Dynamic Card */}
                <div className="group relative col-span-7 h-full min-h-0 overflow-hidden rounded-[22px] border border-white/15 bg-[#0A1F1B] shadow-[0_14px_34px_-12px_rgba(0,0,0,0.45)]">
                  <AnimatePresence mode="sync" initial={false}>
                    <motion.div
                      key={`auth-main-${activeIndex}-${mainTile.id}`}
                      initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.04 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.99 }}
                      transition={{
                        duration: prefersReducedMotion ? 0.15 : 0.65,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="absolute inset-0"
                    >
                      <Link href={mainTile.href} className="relative block h-full w-full">
                        <AuthTileImg
                          src={mainTile.image}
                          alt={mainTile.title}
                          fallbackSrc={FALLBACK_TILES[0].image}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#061612]/88 via-[#061612]/16 to-transparent" />
                        <div className="absolute inset-x-3.5 bottom-3 flex items-end justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13.5px] font-extrabold text-white">
                              {mainTile.title}
                            </div>
                            <div className="truncate text-[11px] text-white/80">
                              {translateLocation(mainTile.location, lang)}
                            </div>
                          </div>
                          <span className="font-price shrink-0 rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
                            {formatBDTLocale(mainTile.price, lang)}
                          </span>
                        </div>
                      </Link>
                    </motion.div>
                  </AnimatePresence>

                  {/* Top-left dynamic condition pill */}
                  <span className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-[#102521] shadow-sm backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                    {badgeText}
                  </span>

                  {/* Top-right compact counter + arrows */}
                  {totalSlides > 1 && (
                    <div className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-0.5 rounded-full border border-white/20 bg-[#0A1C18]/65 p-0.5 text-white backdrop-blur-md">
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Previous showcase listings"
                        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-white/85 transition hover:bg-white/20 hover:text-white"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-1 text-[9.5px] font-bold tabular-nums text-white/95">
                        {formatNumberLocale(activeIndex + 1, lang)}/
                        {formatNumberLocale(totalSlides, lang)}
                      </span>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Next showcase listings"
                        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-white/85 transition hover:bg-white/20 hover:text-white"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Right 2 Stacked Dynamic Cards */}
                <div className="col-span-5 grid h-full min-h-0 grid-rows-2 gap-3">
                  {sideTiles.map((tile, sideIdx) => (
                    <div
                      key={`auth-slot-${sideIdx}`}
                      className="group relative h-full min-h-0 overflow-hidden rounded-[18px] border border-white/15 bg-[#0A1F1B] shadow-[0_10px_24px_-12px_rgba(0,0,0,0.4)]"
                    >
                      <AnimatePresence mode="sync" initial={false}>
                        <motion.div
                          key={`auth-side-${sideIdx}-${activeIndex}-${tile.id}`}
                          initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.05 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.99 }}
                          transition={{
                            duration: prefersReducedMotion ? 0.15 : 0.65,
                            delay: prefersReducedMotion ? 0 : 0.09 * (sideIdx + 1),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute inset-0"
                        >
                          <Link href={tile.href} className="relative block h-full w-full">
                            <AuthTileImg
                              src={tile.image}
                              alt={tile.title}
                              fallbackSrc={FALLBACK_TILES[sideIdx + 1].image}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#061612]/88 via-transparent to-transparent" />
                            <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-1.5">
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-[11.5px] font-bold text-white">
                                  {tile.title}
                                </div>
                                <div className="truncate text-[9.5px] text-white/75">
                                  {translateLocation(tile.location, lang)}
                                </div>
                              </div>
                              <span className="font-price shrink-0 rounded-full border border-white/18 bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                                {formatBDTLocale(tile.price, lang)}
                              </span>
                            </div>
                          </Link>
                        </motion.div>
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic Per-Seller Shop Trust Score Badge (5 Golden Stars!) */}
              <div className="pointer-events-none absolute bottom-14 left-3 z-20 flex max-w-[270px] items-center gap-2 rounded-2xl border border-[#DFEAE5]/80 bg-white px-3 py-1.5 text-[#102521] shadow-[0_14px_34px_rgba(0,0,0,0.3)]">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FFF5E0] text-[#D89216]">
                  <Star className="h-3.5 w-3.5 fill-[#F2B142] text-[#F2B142]" />
                </div>
                <motion.div
                  key={`auth-score-${activeIndex}-${mainTile.id}`}
                  initial={{ opacity: prefersReducedMotion ? 1 : 0.4, y: prefersReducedMotion ? 0 : 2 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="min-w-0 leading-tight"
                >
                  <div className="flex items-center gap-1">
                    <span className="font-price truncate text-[11.5px] font-extrabold">
                      {scoreTitle}
                    </span>
                    {scoreValue > 0 && (
                      <span className="inline-flex shrink-0 items-center gap-[1px]" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-2.5 w-2.5 ${
                              n <= Math.round(scoreValue)
                                ? 'fill-[#F2B142] text-[#D99315]'
                                : 'fill-transparent text-[#D6E1DC]'
                            }`}
                          />
                        ))}
                      </span>
                    )}
                  </div>
                  <div className="truncate text-[9.5px] font-medium text-[#5A6D67]">{scoreSub}</div>
                </motion.div>
              </div>
            </div>
          </div>

          {/* Bottom Trust Pills */}
          <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-2 pt-1">
            {[
              { icon: BadgeCheck, en: 'NID-Verified Seal', bn: 'NID ভেরিফায়েড সিল' },
              { icon: Lock, en: 'Stripe & SSLCommerz', bn: 'Stripe ও SSLCommerz' },
              { icon: Bot, en: 'AI Shopping Copilot', bn: 'AI শপিং অ্যাসিস্ট্যান্ট' },
            ].map(({ icon: Icon, en, bn }) => (
              <span
                key={en}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-3 py-1.5 text-[11px] font-semibold text-[#D5E6E1]"
              >
                <Icon className="h-3.5 w-3.5 text-[#5CE0C1]" />
                {tr(en, bn)}
              </span>
            ))}
          </div>
        </div>

        {/* Right Clean Form Panel */}
        <div
          className="thin-scroll relative flex min-h-0 flex-col bg-[var(--surface)] px-5 py-4 sm:px-8 sm:py-5 lg:col-span-6 lg:overflow-y-auto lg:px-10 lg:py-5"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 68% 40% at 50% 0%, rgba(42, 173, 128, 0.075), transparent 72%)',
          }}
        >
          {/* Top Utility Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 lg:justify-end">
            <div className="flex items-center gap-2.5 lg:hidden">
              <BrandLogo size="sm" href="/" />
            </div>
            <div className="flex items-center gap-2">
              <LanguageToggle compact />
              <ThemeToggle className="h-8 w-8" />
            </div>
          </div>

          {/* Center Form Area */}
          <div className="mx-auto my-auto flex w-full max-w-[436px] flex-col py-3 lg:py-2">
            {/* Animated Segmented Sign In / Sign Up Switch */}
            <div className="mx-auto mb-4 grid w-full max-w-[300px] grid-cols-2 rounded-full border border-[var(--border)] bg-[var(--band)]/90 p-1 shadow-[inset_0_1px_2px_rgba(16,37,33,0.06)]">
              <Link
                href="/login"
                className={`relative rounded-full py-1.5 text-center text-xs font-bold transition ${
                  isLogin ? 'text-white dark:text-[#06211B]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {isLogin && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#0D4B3F] to-[#136656] shadow-[0_6px_14px_-6px_rgba(13,75,63,0.5)] dark:from-[#32C2A2] dark:to-[#28A98C]"
                  />
                )}
                <span className="relative z-10">{tr('Sign In', 'সাইন ইন')}</span>
              </Link>
              <Link
                href="/register"
                className={`relative rounded-full py-1.5 text-center text-xs font-bold transition ${
                  !isLogin ? 'text-white dark:text-[#06211B]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {!isLogin && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#0D4B3F] to-[#136656] shadow-[0_6px_14px_-6px_rgba(13,75,63,0.5)] dark:from-[#32C2A2] dark:to-[#28A98C]"
                  />
                )}
                <span className="relative z-10">{tr('Create Account', 'অ্যাকাউন্ট খুলুন')}</span>
              </Link>
            </div>

            {children}

            {/* Mobile-only compact trust strip */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold text-[var(--muted)] lg:hidden">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--band)] px-2.5 py-1">
                <BadgeCheck className="h-3 w-3 text-[#2AAD80]" />
                {tr('NID Verified', 'NID ভেরিফায়েড')}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--band)] px-2.5 py-1">
                <Lock className="h-3 w-3 text-[var(--brand-text)]" />
                {tr('Protected Checkout', 'সুরক্ষিত পেমেন্ট')}
              </span>
            </div>
          </div>

          {/* Subtle Legal Footer Strip */}
          <div className="shrink-0 pt-1 text-center text-[11px] text-[var(--subtle)]">
            {tr('By continuing, you agree to Bechedaw.com', 'এগিয়ে যাওয়ার মাধ্যমে আপনি Bechedaw.com-এর')}{' '}
            <Link
              href="/terms"
              className="font-semibold text-[var(--muted)] underline hover:text-[var(--brand-text)]"
            >
              {tr('Terms & Privacy', 'শর্তাবলী ও গোপনীয়তা')}
            </Link>
            {lang === 'bn' ? ' মেনে নিচ্ছেন।' : '.'}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
