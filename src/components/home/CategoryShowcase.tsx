'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatNumberLocale, toBanglaDigits, translateCategory } from '@/lib/i18n';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Category } from '@/types';

const FALLBACK_CAT_IMG: Record<string, string> = {
  electronics: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&q=85',
  furniture: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&q=85',
  vehicles: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=400&q=85',
  books: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&q=85',
  fashion: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=85',
  'home-appliances': 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=400&q=85',
  'gaming-consoles': 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=400&q=85',
  'sports-fitness': 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&q=85',
  'musical-instruments': 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=400&q=85',
  'baby-kids': 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400&q=85',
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
  const [activeIdx, setActiveIdx] = useState(0);

  const { rankedCats, totalCount, totalListings } = useMemo(() => {
    const sorted = [...categories].sort((a, b) => {
      const diff = (b.listingCount ?? 0) - (a.listingCount ?? 0);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
    return {
      rankedCats: sorted.slice(0, 6),
      totalCount: sorted.length,
      totalListings: sorted.reduce((sum, c) => sum + (c.listingCount || 0), 0),
    };
  }, [categories]);

  return (
    <section className="site-aura-surface relative bg-[#FAFDFB] py-8 dark:bg-[var(--band)] sm:py-11">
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
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-[1.5px] border-[#B5CCC2] bg-white px-3 text-[11.5px] font-bold text-[#102521] shadow-[0_2px_8px_rgba(13,75,63,0.06)] transition-all hover:border-[#0D4B3F] hover:bg-[#0D4B3F] hover:text-white dark:border-[#2C5349] dark:bg-[var(--surface)] dark:text-[var(--ink)] dark:hover:border-[#F2B142] dark:hover:bg-[#F2B142] dark:hover:text-[#352203] sm:h-10 sm:gap-1.5 sm:px-4 sm:text-[12.5px]"
            >
              <span className="sm:hidden">{tr('All', 'সব')}</span>
              <span className="hidden sm:inline">{t('catAll')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Distinct Horizontal Studio Index Capsules — zero repetition with vertical ListingCards! */}
        {loading ? (
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5 lg:gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-[14px] border border-[#DCE6E2] bg-white p-2 dark:border-[var(--border)] dark:bg-[var(--surface)] sm:rounded-[18px] sm:p-2.5"
              >
                <Skeleton className="h-9 w-9 shrink-0 rounded-[10px] sm:h-12 sm:w-12 sm:rounded-[13px]" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-2/3 rounded-full" />
                  <Skeleton className="hidden h-2.5 w-1/2 rounded-full sm:block" />
                </div>
                <Skeleton className="hidden h-8 w-8 shrink-0 rounded-full sm:block" />
              </div>
            ))}
          </div>
        ) : rankedCats.length === 0 ? (
          <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            {t('catEmpty')}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:gap-2.5 md:grid-cols-2 lg:gap-3">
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
                const numLabel =
                  lang === 'bn' ? toBanglaDigits(padTwo(idx + 1)) : padTwo(idx + 1);
                const isActive = idx === Math.min(activeIdx, rankedCats.length - 1);

                return (
                  <Link
                    key={cat._id}
                    href={`/categories/${cat.slug}`}
                    aria-label={`${fullTitle} (${count})`}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onFocus={() => setActiveIdx(idx)}
                    className={`group relative flex items-center gap-1.5 overflow-hidden rounded-[13px] border-[1.5px] p-1.5 pr-1.5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B142] active:scale-[0.99] sm:gap-3.5 sm:rounded-[18px] sm:p-2 sm:pr-3.5 ${
                      isActive
                        ? '-translate-y-0.5 border-[#0D4B3F] bg-gradient-to-r from-[#0D4B3F] to-[#136656] shadow-[0_14px_28px_-12px_rgba(13,75,63,0.38)] dark:border-[#46D2B2]/60 dark:from-[#0D4B3F] dark:to-[#136656]'
                        : 'border-[#C4D6CE] bg-white shadow-[0_4px_14px_-10px_rgba(13,75,63,0.18)] dark:border-[#2C5349] dark:bg-[var(--surface)]'
                    }`}
                  >
                    {/* Tiny Editorial Index Number (Desktop) */}
                    <span
                      className={`font-price hidden w-6 shrink-0 pl-1 text-center text-[11px] font-bold tabular-nums transition-colors duration-200 lg:inline-block ${
                        isActive ? 'text-[#F2B142]' : 'text-[#7C938A] dark:text-[#6F9186]'
                      }`}
                    >
                      {numLabel}
                    </span>

                    {/* Clean Un-darkened Rounded Square Studio Thumbnail */}
                    <div
                      className={`relative h-8 w-8 shrink-0 overflow-hidden rounded-[9px] bg-[#EEF3F0] ring-1 transition-all duration-200 dark:bg-[var(--surface-soft)] sm:h-12 sm:w-12 sm:rounded-[13px] ${
                        isActive ? 'ring-white/30' : 'ring-black/[0.07] dark:ring-white/15'
                      }`}
                    >
                      <img
                        src={imgSrc}
                        alt={fullTitle}
                        loading={idx < 6 ? 'eager' : 'lazy'}
                        className={`h-full w-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive ? 'scale-110' : ''
                        }`}
                      />
                    </div>

                    {/* Title + Description */}
                    <div className="min-w-0 flex-1">
                      <h3
                        className={`font-display truncate text-[11px] font-extrabold leading-tight tracking-[-0.02em] transition-colors duration-200 sm:text-[15px] ${
                          isActive ? 'text-white' : 'text-[#102521] dark:text-[var(--ink)]'
                        }`}
                      >
                        <span className="sm:hidden">{mobileTitle}</span>
                        <span className="hidden sm:inline">{fullTitle}</span>
                      </h3>
                      <p
                        className={`mt-0.5 hidden truncate text-[12px] font-medium transition-colors duration-200 sm:block ${
                          isActive ? 'text-[#D1F0E7]' : 'text-[#5A7168] dark:text-[var(--muted)]'
                        }`}
                      >
                        {subtitle}
                      </p>
                    </div>

                    {/* Right Count Pill + Arrow Circle */}
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9.5px] font-extrabold tabular-nums transition-colors duration-200 sm:px-2.5 sm:py-1 sm:text-[11px] ${
                          isActive
                            ? 'border-white/25 bg-white/15 text-white'
                            : 'border-[#C6DBD2] bg-[#E6F2EE] text-[#0D4B3F] dark:border-[#2E594E] dark:bg-[var(--brand-soft)] dark:text-[var(--brand-text)]'
                        }`}
                      >
                        <span
                          className={`hidden h-1.5 w-1.5 rounded-full transition-colors sm:inline-block ${
                            isActive ? 'bg-[#F2B142]' : 'bg-[#2AAD80]'
                          }`}
                        />
                        <span>
                          {formatNumberLocale(count, lang)}
                          <span className="hidden sm:inline">
                            {' '}
                            {lang === 'bn' ? 'টি' : count === 1 ? 'item' : 'items'}
                          </span>
                        </span>
                      </span>

                      <span
                        className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-all duration-200 sm:flex ${
                          isActive
                            ? 'scale-105 border-[#FFF0BA]/70 bg-[#F2B142] text-[#352203] shadow-[0_6px_16px_rgba(242,177,66,0.45)]'
                            : 'border-[#B9CEC5] bg-white text-[#102521] dark:border-[#356357] dark:bg-[var(--surface-soft)] dark:text-[#5CE0C1]'
                        }`}
                      >
                        <ArrowUpRight
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isActive ? 'translate-x-[1px] -translate-y-[1px]' : ''
                          }`}
                        />
                      </span>
                    </div>
                  </Link>
                );
              })}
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
