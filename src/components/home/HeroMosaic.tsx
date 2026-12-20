'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import {
  formatBDTLocale,
  formatNumberLocale,
  translateCondition,
  translateLocation,
} from '@/lib/i18n';
import type { Listing } from '@/types';

const SWAP_INTERVAL_MS = 5000;

export interface HeroTileData {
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

export const FALLBACK_HERO: HeroTileData[] = [
  {
    id: 'fallback-iphone',
    title: 'iPhone 13 (128GB)',
    location: 'Dhanmondi, Dhaka',
    price: 29000,
    image: 'https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=800&q=85',
    condition: 'like-new',
    href: '/listings?search=iPhone',
  },
  {
    id: 'fallback-sony',
    title: 'Sony A6400 Kit',
    location: 'Banani',
    price: 58500,
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&q=85',
    condition: 'like-new',
    href: '/listings?category=electronics',
  },
  {
    id: 'fallback-desk',
    title: 'Teak Study Desk',
    location: 'Uttara',
    price: 14500,
    image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&q=85',
    condition: 'like-new',
    href: '/listings?category=furniture',
  },
];

function cleanHeroTitle(raw: string): string {
  const withoutDash = raw.split(/\s[—–-]\s/)[0]?.trim() || raw.trim();
  const withoutParen = withoutDash.split(/\s*\(/)[0]?.trim();
  // Keep concise title and let CSS `truncate` handle ellipsis cleanly per viewport width
  if (withoutParen && withoutParen.length >= 6 && withoutDash.length > 26) {
    return withoutParen;
  }
  return withoutDash;
}

function shortLocation(raw: string): string {
  return raw.split(',')[0]?.trim() || raw;
}

function toTile(item: Listing, idxFallback: number): HeroTileData {
  const seller = item.sellerId && typeof item.sellerId === 'object' ? item.sellerId : null;
  return {
    id: item._id,
    title: cleanHeroTitle(item.title),
    location: shortLocation(item.location),
    price: item.price,
    image: item.images?.[0] || FALLBACK_HERO[idxFallback % FALLBACK_HERO.length].image,
    condition: item.condition || 'used',
    href: `/listings/${item._id}`,
    sellerShop: seller?.businessName || seller?.name || undefined,
    sellerRating: typeof item.sellerRating === 'number' ? item.sellerRating : item.sellerRating === null ? null : undefined,
    sellerReviewCount: typeof item.sellerReviewCount === 'number' ? item.sellerReviewCount : undefined,
  };
}

function HeroImage({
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
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
    />
  );
}

interface HeroMosaicProps {
  listings: Listing[];
  trustScore?: number;
}

export function HeroMosaic({ listings, trustScore }: HeroMosaicProps) {
  const { lang, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const preloadedRef = useRef<Set<string>>(new Set());

  // Build non-overlapping triplets covering ALL approved listings.
  // Slide 0 stays anchored to the curated 3 hero visuals (wired to real listing hrefs)
  // so page refresh has ZERO 1-second flicker, then smoothly rotates across the rest every 5s.
  const slides = useMemo<HeroTileData[][]>(() => {
    const matchers = [/iphone\s*13/i, /sony|a6400|camera/i, /teak|desk/i];
    const matchedIds = new Set<string>();

    const initialSlide: HeroTileData[] = FALLBACK_HERO.map((tile, idx) => {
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
        sellerRating: typeof match?.sellerRating === 'number' ? match.sellerRating : match?.sellerRating === null ? null : undefined,
        sellerReviewCount: typeof match?.sellerReviewCount === 'number' ? match.sellerReviewCount : undefined,
      };
    });

    // Deduplicate all remaining listings with valid images
    const seenIds = new Set<string>(matchedIds);
    const rest: Listing[] = [];
    for (const item of listings) {
      if (!item?._id || seenIds.has(item._id)) continue;
      if (!Array.isArray(item.images) || !item.images[0]) continue;
      seenIds.add(item._id);
      rest.push(item);
    }

    const result: HeroTileData[][] = [initialSlide];
    if (rest.length === 0) return result;

    // Interleave slightly across categories so each 3-photo slide feels varied
    const byCategory = new Map<string, Listing[]>();
    for (const item of rest) {
      const catKey =
        typeof item.categoryId === 'object' && item.categoryId?.slug
          ? item.categoryId.slug
          : typeof item.categoryId === 'string'
            ? item.categoryId
            : 'other';
      const bucket = byCategory.get(catKey) || [];
      bucket.push(item);
      byCategory.set(catKey, bucket);
    }

    const buckets = Array.from(byCategory.values());
    const interleaved: Listing[] = [];
    let added = true;
    let round = 0;
    while (added) {
      added = false;
      for (const bucket of buckets) {
        if (round < bucket.length) {
          interleaved.push(bucket[round]);
          added = true;
        }
      }
      round += 1;
    }

    // Group into triplets of 3 (pad final partial slide with distinct earlier listings from `rest`)
    for (let i = 0; i < interleaved.length; i += 3) {
      const chunk = interleaved.slice(i, i + 3);
      if (chunk.length < 3) {
        const chunkIds = new Set(chunk.map((c) => c._id));
        for (const candidate of interleaved) {
          if (chunk.length >= 3) break;
          if (!chunkIds.has(candidate._id)) {
            chunk.push(candidate);
            chunkIds.add(candidate._id);
          }
        }
      }
      if (chunk.length === 3) {
        result.push(chunk.map((item, j) => toTile(item, j)));
      }
    }

    return result;
  }, [listings]);

  const totalSlides = slides.length;
  const activeIndex = slideIdx % totalSlides;
  const currentTiles = slides[activeIndex] || FALLBACK_HERO;

  // Pause auto-rotation when browser tab is hidden
  useEffect(() => {
    const onVisibility = () => {
      setTabVisible(document.visibilityState === 'visible');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Preload the next slide's 3 images so every 5s swap is seamless
  useEffect(() => {
    if (totalSlides <= 1) return;
    const nextSlide = slides[(activeIndex + 1) % totalSlides];
    for (const tile of nextSlide) {
      if (!tile.image || preloadedRef.current.has(tile.image)) continue;
      preloadedRef.current.add(tile.image);
      const img = new window.Image();
      img.src = tile.image;
    }
  }, [activeIndex, slides, totalSlides]);

  // Reset slide pointer safely if listings pool shrinks
  useEffect(() => {
    if (slideIdx >= totalSlides) setSlideIdx(0);
  }, [slideIdx, totalSlides]);

  // Auto-swap every 5 seconds
  useEffect(() => {
    if (totalSlides <= 1 || paused || !tabVisible || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % totalSlides);
    }, SWAP_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [totalSlides, paused, tabVisible, prefersReducedMotion]);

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

  const mainTile = currentTiles[0];
  const sideTiles = currentTiles.slice(1, 3);
  const badgeText =
    activeIndex === 0
      ? t('heroBadge')
      : `${lang === 'bn' ? 'ভেরিফায়েড' : 'Verified'} · ${translateCondition(mainTile.condition, lang)}`;

  const mainReviewCount = mainTile.sellerReviewCount;
  const mainSellerRating = mainTile.sellerRating;
  const mainShopName = mainTile.sellerShop;

  const hasShopReviews =
    typeof mainReviewCount === 'number' && mainReviewCount > 0 && typeof mainSellerRating === 'number';
  const explicitZeroReviews = mainReviewCount === 0 && Boolean(mainShopName);

  const effectiveStars = hasShopReviews
    ? mainSellerRating
    : explicitZeroReviews
      ? 0
      : trustScore && trustScore > 0
        ? trustScore
        : 4.9;

  const formattedScoreTitle = hasShopReviews
    ? lang === 'bn'
      ? `${formatNumberLocale(Number(mainSellerRating.toFixed(1)), lang)} / ৫`
      : `${mainSellerRating.toFixed(1)} / 5`
    : explicitZeroReviews
      ? lang === 'bn'
        ? 'নতুন ভেরিফায়েড শপ'
        : 'New Verified Shop'
      : trustScore && trustScore > 0
        ? lang === 'bn'
          ? `${formatNumberLocale(Number(trustScore.toFixed(1)), lang)} / ৫`
          : `${trustScore.toFixed(1)} / 5`
        : t('heroScoreTitle');

  const formattedScoreSub = hasShopReviews
    ? lang === 'bn'
      ? `${formatNumberLocale(mainReviewCount, lang)} টি রিভিউ${mainShopName ? ` · ${mainShopName}` : ''}`
      : `${mainReviewCount} ${mainReviewCount === 1 ? 'review' : 'reviews'}${mainShopName ? ` · ${mainShopName}` : ''}`
    : explicitZeroReviews
      ? lang === 'bn'
        ? `এখনো রিভিউ নেই · ${mainShopName}`
        : `No reviews yet · ${mainShopName}`
      : t('heroScoreSub');

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative grid grid-cols-2 grid-rows-[195px_138px] gap-2.5 sm:grid-rows-[210px_170px] lg:h-[438px] lg:grid-cols-[1.15fr_0.85fr] lg:grid-rows-2 lg:gap-4"
    >
      {/* Main Tall Tile */}
      <div className="group relative col-span-2 overflow-hidden rounded-[18px] bg-[var(--surface-tint)] shadow-[var(--shadow-card)] lg:col-span-1 lg:row-span-2 lg:rounded-[26px]">
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={`main-${activeIndex}-${mainTile.id}`}
            initial={{ opacity: 0, scale: prefersReducedMotion ? 1 : 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.99 }}
            transition={{ duration: prefersReducedMotion ? 0.15 : 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            <Link href={mainTile.href} className="relative block h-full w-full">
              <HeroImage
                src={mainTile.image}
                alt={mainTile.title}
                fallbackSrc={FALLBACK_HERO[0].image}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A1C18]/85 via-[#0A1C18]/20 to-transparent" />
              <div className="absolute bottom-3 left-3 right-3 flex flex-col items-start justify-between gap-1.5 text-white sm:bottom-4 sm:left-4 sm:right-4 sm:flex-row sm:items-end sm:gap-2">
                <div className="min-w-0 w-full sm:w-auto sm:flex-1">
                  <div className="truncate text-[13px] font-bold leading-tight sm:text-[14.5px]">
                    {mainTile.title}
                  </div>
                  <div className="truncate text-[11px] text-white/85">
                    {translateLocation(mainTile.location, lang)}
                  </div>
                </div>
                <span className="font-price shrink-0 rounded-full border border-white/25 bg-[#0A1C18]/75 px-2.5 py-0.5 text-[11.5px] font-bold backdrop-blur-md sm:text-[13px]">
                  {formatBDTLocale(mainTile.price, lang)}
                </span>
              </div>
            </Link>
          </motion.div>
        </AnimatePresence>

        {/* Top-left dynamic Verified + Condition badge */}
        <span className="pointer-events-none absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-[var(--glass)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] backdrop-blur-md">
          <span className="h-[7px] w-[7px] rounded-full bg-[var(--honey)]" />
          {badgeText}
        </span>

        {/* Top-right compact rotation counter + prev/next controls */}
        {totalSlides > 1 && (
          <div className="absolute right-3 top-3 z-10 inline-flex items-center gap-0.5 rounded-full border border-white/20 bg-[#0A1C18]/60 p-0.5 text-white backdrop-blur-md">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={lang === 'bn' ? 'আগের পণ্য' : 'Previous featured items'}
              className="flex h-5 w-5 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-1 text-[10px] font-bold tabular-nums tracking-tight text-white/95">
              {formatNumberLocale(activeIndex + 1, lang)}/{formatNumberLocale(totalSlides, lang)}
            </span>
            <button
              type="button"
              onClick={handleNext}
              aria-label={lang === 'bn' ? 'পরের পণ্য' : 'Next featured items'}
              className="flex h-5 w-5 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/20 hover:text-white cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

      </div>

      {/* Two Stacked Side Tiles (staggered crossfade) */}
      {sideTiles.map((tile, sideIdx) => (
        <div
          key={`slot-${sideIdx}`}
          className="group relative overflow-hidden rounded-[18px] bg-[var(--surface-tint)] shadow-[var(--shadow-card)] lg:rounded-[26px]"
        >
          <AnimatePresence mode="sync" initial={false}>
            <motion.div
              key={`side-${sideIdx}-${activeIndex}-${tile.id}`}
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
                <HeroImage
                  src={tile.image}
                  alt={tile.title}
                  fallbackSrc={FALLBACK_HERO[sideIdx + 1].image}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1C18]/85 via-[#0A1C18]/20 to-transparent" />
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-col items-start justify-between gap-1 text-white sm:bottom-3.5 sm:left-3.5 sm:right-3.5 lg:flex-row lg:items-end lg:gap-2">
                  <div className="min-w-0 w-full lg:w-auto lg:flex-1">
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
            </motion.div>
          </AnimatePresence>
        </div>
      ))}

      {/* Floating Per-Seller Shop Trust Score Badge (Desktop) */}
      <div className="pointer-events-none absolute -left-7 bottom-[74px] z-20 hidden max-w-[292px] items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[var(--shadow-float)] lg:flex">
        <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[var(--honey-soft)] text-[15px] font-extrabold text-[#B47710]">
          ★
        </div>
        <motion.div
          key={`score-${activeIndex}-${mainTile.id}-${mainSellerRating ?? 'new'}`}
          initial={{ opacity: prefersReducedMotion ? 1 : 0.35, y: prefersReducedMotion ? 0 : 2 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="min-w-0"
        >
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[12.5px] font-extrabold text-[var(--ink)] tabular-nums">
              {formattedScoreTitle}
            </span>
            {effectiveStars > 0 && (
              <span className="inline-flex shrink-0 items-center gap-[1px]" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-3 w-3 ${
                      n <= Math.round(effectiveStars)
                        ? 'fill-[#F2B142] text-[#D99315]'
                        : 'fill-transparent text-[var(--border)]'
                    }`}
                  />
                ))}
              </span>
            )}
          </div>
          <div className="truncate text-[11px] text-[var(--muted)]">{formattedScoreSub}</div>
        </motion.div>
      </div>
    </motion.div>
  );
}
