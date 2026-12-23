'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatNumberLocale, toBanglaDigits, translateCategory } from '@/lib/i18n';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Category } from '@/types';

const FALLBACK_CAT_IMG: Record<string, string> = {
  electronics: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=900&q=85',
  furniture: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=85',
  vehicles: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=900&q=85',
  books: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=900&q=85',
  fashion: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=85',
  'home-appliances': 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=900&q=85',
  'gaming-consoles': 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=900&q=85',
  'sports-fitness': 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=900&q=85',
  'musical-instruments': 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=900&q=85',
  'baby-kids': 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=900&q=85',
};

const CAT_META: Record<
  string,
  { shortEn: string; shortBn: string; compactEn?: string; compactBn?: string }
> = {
  electronics: { shortEn: 'Phones, laptops, cameras & audio', shortBn: 'ফোন, ল্যাপটপ, ক্যামেরা ও অডিও' },
  furniture: { shortEn: 'Desks, sofas & solid wood', shortBn: 'ডেস্ক, সোফা ও কাঠের আসবাব' },
  fashion: { shortEn: 'Watches, bags & sneakers', shortBn: 'ঘড়ি, ব্যাগ ও স্নিকার্স' },
  'musical-instruments': {
    shortEn: 'Guitars, keyboards & studio gear',
    shortBn: 'গিটার, কিবোর্ড ও স্টুডিও গিয়ার',
    compactEn: 'Music',
    compactBn: 'মিউজিক',
  },
  books: { shortEn: 'Textbooks, tech & fiction', shortBn: 'পাঠ্যবই, টেক ও গল্প' },
  'gaming-consoles': {
    shortEn: 'Consoles, handhelds & controllers',
    shortBn: 'কনসোল ও কন্ট্রোলার',
    compactEn: 'Gaming',
    compactBn: 'গেমিং',
  },
  'home-appliances': {
    shortEn: 'Espresso, kitchen & essentials',
    shortBn: 'এসপ্রেসো, কিচেন ও হোম',
    compactEn: 'Appliances',
    compactBn: 'অ্যাপ্লায়েন্স',
  },
  vehicles: { shortEn: 'Bikes, cycles & commuter gear', shortBn: 'বাইক, সাইকেল ও গিয়ার' },
  'sports-fitness': {
    shortEn: 'Training, outdoor & wellness',
    shortBn: 'জিম, ক্রিকেট ও আউটডোর',
    compactEn: 'Sports',
    compactBn: 'স্পোর্টস',
  },
  'baby-kids': { shortEn: 'Wooden toys, apparel & nursery', shortBn: 'খেলনা ও শিশু সামগ্রী' },
};

function padTwo(n: number) {
  return String(n).padStart(2, '0');
}

export function CategoryShowcase({
  categories,
  loading,
}: {
  categories: Category[];
  loading: boolean;
}) {
  const { lang, t, tr } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const { rankedCats, totalCount, totalListings, maxCatCount } = useMemo(() => {
    const sorted = [...categories].sort((a, b) => {
      const diff = (b.listingCount ?? 0) - (a.listingCount ?? 0);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
    const top6 = sorted.slice(0, 6);
    const maxCount = Math.max(1, ...top6.map((c) => c.listingCount || 0));
    return {
      rankedCats: top6,
      totalCount: sorted.length,
      totalListings: sorted.reduce((sum, c) => sum + (c.listingCount || 0), 0),
      maxCatCount: maxCount,
    };
  }, [categories]);

  useEffect(() => {
    if (prefersReducedMotion || paused || rankedCats.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % rankedCats.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, paused, rankedCats.length]);

  const safeActiveIdx = rankedCats.length > 0 ? Math.min(activeIdx, rankedCats.length - 1) : 0;
  const activeCat = rankedCats[safeActiveIdx];
  const activeMeta = activeCat ? CAT_META[activeCat.slug] : undefined;
  const activeTitle = activeCat ? translateCategory(activeCat.name, lang) : '';
  const activeSub = activeMeta
    ? lang === 'bn'
      ? activeMeta.shortBn
      : activeMeta.shortEn
    : activeCat?.description || tr('Verified pre-owned goods', 'ভেরিফায়েড পণ্য');
  const activeImg = activeCat
    ? activeCat.image || FALLBACK_CAT_IMG[activeCat.slug] || FALLBACK_CAT_IMG.electronics
    : FALLBACK_CAT_IMG.electronics;
  const activeCount = activeCat?.listingCount ?? 0;
  const activeSharePct =
    totalListings > 0 ? Math.max(1, Math.round((activeCount / totalListings) * 100)) : 0;
  const activeNumLabel =
    lang === 'bn' ? toBanglaDigits(padTwo(safeActiveIdx + 1)) : padTwo(safeActiveIdx + 1);
  const totalShownLabel =
    lang === 'bn' ? toBanglaDigits(padTwo(rankedCats.length)) : padTwo(rankedCats.length);

  return (
    <section
      className="site-aura-surface relative bg-[#FAFDFB] py-8 dark:bg-[var(--band)] sm:py-12"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
        {/* Editorial Header */}
        <div className="mb-4 flex items-end justify-between gap-3 sm:mb-6">
          <div className="min-w-0">
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#C6D9D1] bg-[#E6F2EE] px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.11em] text-[#0D4B3F] dark:border-[var(--brand)]/25 dark:bg-[var(--brand-soft)] dark:text-[var(--brand-text)] sm:mb-2 sm:px-3 sm:py-1 sm:text-[10.5px]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
              {t('catKicker')}
            </div>
            <h2 className="font-display text-[21px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#102521] dark:text-[var(--ink)] sm:text-[31px]">
              {lang === 'bn' ? (
                t('catTitle')
              ) : (
                <>
                  Curated pre-owned{' '}
                  <span className="font-serif font-semibold italic text-[#136656] dark:text-[var(--brand-text)]">
                    categories
                  </span>
                </>
              )}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {totalListings > 0 && (
              <span className="hidden items-center gap-1.5 rounded-full border-[1.5px] border-[#B9CFC5] bg-white px-3.5 py-2 text-[11.5px] font-bold text-[#0D4B3F] shadow-[0_2px_8px_rgba(13,75,63,0.05)] tabular-nums dark:border-[#2C5349] dark:bg-[var(--surface)] dark:text-[var(--brand-text)] sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2AAD80]" />
                {formatNumberLocale(totalListings, lang)}{' '}
                {tr('Active Listings', 'সক্রিয় পণ্য')}
              </span>
            )}
            <Link
              href="/categories"
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-[1.5px] border-[#0D4B3F] bg-[#0D4B3F] px-3.5 text-[11.5px] font-bold text-white shadow-[0_4px_12px_rgba(13,75,63,0.18)] transition-all hover:bg-[#136656] dark:border-[#32C2A2] dark:bg-[#32C2A2] dark:text-[#06211B] dark:hover:bg-[#46D2B2] sm:h-10 sm:gap-1.5 sm:px-4 sm:text-[12.5px]"
            >
              <span className="sm:hidden">{tr('All', 'সব')}</span>
              <span className="hidden sm:inline">{t('catAll')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[0.92fr_1.28fr]">
            <Skeleton className="hidden h-[304px] rounded-[24px] lg:block" />
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[68px] rounded-[16px] sm:h-[92px] sm:rounded-[18px]" />
              ))}
            </div>
          </div>
        ) : rankedCats.length === 0 ? (
          <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            {t('catEmpty')}
          </div>
        ) : (
          <>
            {/* Editorial Asymmetric Spotlight (Desktop) + Clean 2×3 Department Dock */}
            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[0.92fr_1.28fr] lg:items-stretch">
              {/* LEFT: Full-Bleed Live Spotlight Card (Desktop lg+) */}
              {activeCat && (
                <Link
                  href={`/categories/${activeCat.slug}`}
                  className="group relative hidden min-h-[304px] overflow-hidden rounded-[24px] border-[1.5px] border-[#0D4B3F] bg-[#0B332A] shadow-[0_22px_44px_-18px_rgba(13,75,63,0.48)] transition-all duration-300 hover:shadow-[0_26px_50px_-18px_rgba(13,75,63,0.58)] dark:border-[#46D2B2]/45 lg:flex lg:flex-col lg:justify-between"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={activeCat._id}
                      src={activeImg}
                      alt={activeTitle}
                      initial={prefersReducedMotion ? false : { opacity: 0.82, scale: 1.05 }}
                      animate={{ opacity: 1, scale: 1.01 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0.75, scale: 1.03 }}
                      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-108"
                    />
                  </AnimatePresence>

                  {/* Deep forest editorial vignette for razor-sharp contrast even on bright studio photos */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041913]/96 via-[#07261E]/68 to-[#07261E]/28"
                  />

                  {/* Top Badges & Floating Honey Action Button */}
                  <div className="relative z-10 flex items-center justify-between gap-2 p-4">
                    <div className="flex items-center gap-2">
                      <span className="font-price rounded-full bg-[#F2B142] px-2.5 py-1 text-[10.5px] font-extrabold tracking-wide text-[#352203] shadow-sm tabular-nums">
                        {activeNumLabel} / {totalShownLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/28 bg-white/18 px-3 py-1 text-[10.5px] font-bold text-white backdrop-blur-md tabular-nums">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#32C2A2]" />
                        {formatNumberLocale(activeCount, lang)}{' '}
                        {tr(activeCount === 1 ? 'live item' : 'live items', 'টি সক্রিয় পণ্য')}
                      </span>
                    </div>

                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F2B142] text-[#352203] shadow-[0_8px_20px_rgba(242,177,66,0.45)] transition-transform duration-200 group-hover:scale-110">
                      <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]" />
                    </span>
                  </div>

                  {/* Bottom Editorial Caption + Share Progress + Explore Pill */}
                  <div className="relative z-10 p-5 pt-0 text-white">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={activeCat._id}
                        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                        transition={{ duration: 0.28, ease: 'easeOut' }}
                      >
                        <div className="text-[9.5px] font-extrabold uppercase tracking-[0.14em] text-[#5CE0C1]">
                          {tr('Featured Department', 'নির্বাচিত বিভাগ')}
                        </div>
                        <h3 className="mt-1 font-serif text-[32px] font-semibold italic leading-[1.06] tracking-[-0.02em] text-white">
                          {activeTitle}
                        </h3>
                        <p className="mt-1.5 line-clamp-1 text-[13px] font-medium text-[#D1F0E7]">
                          {activeSub}
                        </p>

                        <div className="mt-4 flex items-center justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="mb-1.5 text-[10px] font-semibold text-white/75 tabular-nums">
                              {activeSharePct > 0
                                ? tr(
                                    `${activeSharePct}% of all marketplace items`,
                                    `মোট পণ্যের ${formatNumberLocale(activeSharePct, lang)}% এই বিভাগে`,
                                  )
                                : tr('Explore verified items', 'ভেরিফায়েড পণ্য দেখুন')}
                            </div>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.max(8, activeSharePct)}%` }}
                                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                                className="h-full rounded-full bg-gradient-to-r from-[#32C2A2] to-[#F2B142]"
                              />
                            </div>
                          </div>

                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-4 py-2 text-[11.5px] font-extrabold text-[#0D4B3F] shadow-sm transition group-hover:bg-[#F2B142] group-hover:text-[#352203]">
                            {tr('Explore', 'দেখুন')}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </Link>
              )}

              {/* RIGHT: Sleek 2×3 Department Selector Grid (Full Width on Mobile/Tablet) */}
              <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-rows-3 lg:gap-3">
                {rankedCats.map((cat, idx) => {
                  const meta = CAT_META[cat.slug];
                  const fullTitle = translateCategory(cat.name, lang);
                  const mobileTitle = meta
                    ? (lang === 'bn' ? meta.compactBn : meta.compactEn) || fullTitle
                    : fullTitle;
                  const subtitle = meta
                    ? lang === 'bn'
                      ? meta.shortBn
                      : meta.shortEn
                    : tr('Verified pre-owned goods', 'ভেরিফায়েড পণ্য');
                  const imgSrc =
                    cat.image || FALLBACK_CAT_IMG[cat.slug] || FALLBACK_CAT_IMG.electronics;
                  const count = cat.listingCount ?? 0;
                  const barPct = Math.max(10, Math.round((count / maxCatCount) * 100));
                  const numLabel =
                    lang === 'bn' ? toBanglaDigits(padTwo(idx + 1)) : padTwo(idx + 1);
                  const isActive = idx === safeActiveIdx;

                  return (
                    <Link
                      key={cat._id}
                      href={`/categories/${cat.slug}`}
                      aria-label={`${fullTitle} (${count})`}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onFocus={() => setActiveIdx(idx)}
                      className={`group relative flex items-center gap-2 overflow-hidden rounded-[14px] border-[1.5px] p-2 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B142] active:scale-[0.99] sm:gap-3 sm:rounded-[18px] sm:p-2.5 sm:pr-3 ${
                        isActive
                          ? 'border-[#0D4B3F] bg-gradient-to-r from-[#E6F5EE] to-white shadow-[0_12px_24px_-14px_rgba(13,75,63,0.34),inset_3px_0_0_#0D4B3F] dark:border-[#32C2A2] dark:from-[#15372E] dark:to-[#12211D] dark:shadow-[0_12px_24px_-14px_rgba(0,0,0,0.48),inset_3px_0_0_#F2B142]'
                          : 'border-[#C8DAD2] bg-white shadow-[0_4px_14px_-10px_rgba(13,75,63,0.16)] hover:border-[#0D4B3F]/45 dark:border-[#24453C] dark:bg-[var(--surface)]'
                      }`}
                    >
                      {/* Clean Studio Thumbnail */}
                      <div
                        className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-[10px] bg-[#EEF3F0] ring-1 transition-all duration-200 dark:bg-[var(--surface-soft)] sm:h-[52px] sm:w-[52px] sm:rounded-[13px] ${
                          isActive
                            ? 'ring-[#0D4B3F]/20 dark:ring-[#32C2A2]/35'
                            : 'ring-black/[0.06] dark:ring-white/12'
                        }`}
                      >
                        <img
                          src={imgSrc}
                          alt={fullTitle}
                          loading={idx < 6 ? 'eager' : 'lazy'}
                          className={`h-full w-full object-cover object-center transition-transform duration-500 ${
                            isActive ? 'scale-108' : ''
                          }`}
                        />
                      </div>

                      {/* Title, Subtitle & Proportional Share Bar */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-price hidden text-[10px] font-extrabold tabular-nums sm:inline ${
                              isActive
                                ? 'text-[#0D4B3F] dark:text-[#F2B142]'
                                : 'text-[#7C938A] dark:text-[#6F9186]'
                            }`}
                          >
                            {numLabel}
                          </span>
                          <h3 className="font-display truncate text-[11.5px] font-extrabold leading-tight tracking-[-0.02em] text-[#102521] dark:text-[var(--ink)] sm:text-[14px]">
                            <span className="sm:hidden">{mobileTitle}</span>
                            <span className="hidden sm:inline">{fullTitle}</span>
                          </h3>
                        </div>
                        <p className="mt-0.5 hidden truncate text-[11px] font-medium text-[#5A7168] dark:text-[var(--muted)] sm:block">
                          {subtitle}
                        </p>
                        <div className="mt-1 flex items-center gap-1.5 sm:mt-1.5 sm:gap-2">
                          <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-[#E3ECE8] dark:bg-white/10 sm:h-[3.5px]">
                            <div
                              style={{ width: `${barPct}%` }}
                              className={`h-full rounded-full transition-all duration-300 ${
                                isActive
                                  ? 'bg-gradient-to-r from-[#0D4B3F] to-[#F2B142] dark:from-[#32C2A2] dark:to-[#F2B142]'
                                  : 'bg-[#2AAD80]'
                              }`}
                            />
                          </div>
                          <span className="font-price shrink-0 text-[9.5px] font-extrabold text-[#0D4B3F] tabular-nums dark:text-[#5CE0C1] sm:text-[10.5px]">
                            {formatNumberLocale(count, lang)}
                          </span>
                        </div>
                      </div>

                      {/* Arrow Circle (Desktop/Tablet) */}
                      <span
                        className={`hidden h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-all duration-200 sm:flex ${
                          isActive
                            ? 'scale-105 border-[#F2B142] bg-[#F2B142] text-[#352203] shadow-[0_6px_14px_rgba(242,177,66,0.38)]'
                            : 'border-[#C2D6CE] bg-[#F7FBF9] text-[#102521] dark:border-[#356357] dark:bg-[#19302A] dark:text-[#5CE0C1]'
                        }`}
                      >
                        <ArrowUpRight
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isActive ? 'translate-x-[1px] -translate-y-[1px]' : ''
                          }`}
                        />
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Mobile-only clean CTA to see all categories */}
            {totalCount > 6 && (
              <div className="mt-3 flex justify-center sm:hidden">
                <Link
                  href="/categories"
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#B5CCC2] bg-white px-4 text-[12px] font-bold text-[#0D4B3F] shadow-xs transition active:scale-[0.99] dark:border-[#2C5349] dark:bg-[var(--surface)] dark:text-[#5CE0C1]"
                >
                  {tr(
                    `Explore all ${totalCount} categories`,
                    `সব ${formatNumberLocale(totalCount, lang)}টি ক্যাটাগরি দেখুন`,
                  )}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
