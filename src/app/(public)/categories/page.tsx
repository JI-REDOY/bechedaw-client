'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Search, Sparkles } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits, translateCategory } from '@/lib/i18n';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Category } from '@/types';

type BentoSlot = {
  spanClass: string;
  mobileSpan?: string;
  variant: 'tall' | 'wide' | 'compact';
};

const BENTO_6_SPANS = [
  'lg:col-span-5',
  'lg:col-span-4',
  'lg:col-span-3',
  'lg:col-span-3',
  'lg:col-span-4',
  'lg:col-span-5',
];

// 5×3 staggered editorial bento for 10 categories (15/15 cells filled, 0 holes, 0 scroll)
// Largest departments (sorted by live count desc) automatically claim tall & wide focal slots:
//   R1: [0 tall] [  2 wide  ] [1 sm] [3 tall]
//   R2: [0 tall] [6 sm] [  5 wide  ] [3 tall]
//   R3: [4 sm  ] [  8 wide  ] [7 sm] [9 sm  ]
const BENTO_10_SLOTS: BentoSlot[] = [
  {
    spanClass: 'lg:col-start-1 lg:col-span-1 lg:row-start-1 lg:row-span-2',
    mobileSpan: 'col-span-2',
    variant: 'tall',
  },
  {
    spanClass: 'lg:col-start-4 lg:col-span-1 lg:row-start-1 lg:row-span-1',
    variant: 'compact',
  },
  {
    spanClass: 'lg:col-start-2 lg:col-span-2 lg:row-start-1 lg:row-span-1',
    variant: 'wide',
  },
  {
    spanClass: 'lg:col-start-5 lg:col-span-1 lg:row-start-1 lg:row-span-2',
    variant: 'tall',
  },
  {
    spanClass: 'lg:col-start-1 lg:col-span-1 lg:row-start-3 lg:row-span-1',
    variant: 'compact',
  },
  {
    spanClass: 'lg:col-start-3 lg:col-span-2 lg:row-start-2 lg:row-span-1',
    mobileSpan: 'col-span-2',
    variant: 'wide',
  },
  {
    spanClass: 'lg:col-start-2 lg:col-span-1 lg:row-start-2 lg:row-span-1',
    variant: 'compact',
  },
  {
    spanClass: 'lg:col-start-4 lg:col-span-1 lg:row-start-3 lg:row-span-1',
    variant: 'compact',
  },
  {
    spanClass: 'lg:col-start-2 lg:col-span-2 lg:row-start-3 lg:row-span-1',
    variant: 'wide',
  },
  {
    spanClass: 'lg:col-start-5 lg:col-span-1 lg:row-start-3 lg:row-span-1',
    variant: 'compact',
  },
];

function getAutoGridClass(count: number, useBento6: boolean, useBento10: boolean): string {
  if (useBento10) return 'lg:grid-cols-5 lg:grid-rows-3';
  if (useBento6) return 'lg:grid-cols-12 lg:grid-rows-2';
  if (count <= 2) return 'lg:grid-cols-2 lg:grid-rows-1';
  if (count <= 4) return 'lg:grid-cols-2 lg:grid-rows-2';
  if (count <= 8) return 'lg:grid-cols-4 lg:grid-rows-2';
  if (count <= 10) return 'lg:grid-cols-5 lg:grid-rows-2';
  if (count <= 12) return 'lg:grid-cols-4 lg:grid-rows-3';
  if (count <= 15) return 'lg:grid-cols-5 lg:grid-rows-3';
  return 'lg:grid-cols-5 lg:auto-rows-[165px]';
}

export default function CategoriesPage() {
  const { lang, tr } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));

  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Category[] }>('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false));
  }, []);

  const totalItems = useMemo(
    () => categories.reduce((sum, c) => sum + (c.listingCount ?? 0), 0),
    [categories],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => {
      const en = c.name.toLowerCase();
      const bn = translateCategory(c.name, 'bn').toLowerCase();
      const desc = (c.description || '').toLowerCase();
      return en.includes(q) || bn.includes(q) || desc.includes(q);
    });
  }, [categories, query]);

  const useBento6 = !query.trim() && filtered.length === 6;
  const useBento10 = !query.trim() && filtered.length === 10;
  const displayCategories = useMemo(() => {
    if (!useBento10) return filtered;
    return [...filtered].sort((a, b) => {
      const countDiff = (b.listingCount ?? 0) - (a.listingCount ?? 0);
      if (countDiff !== 0) return countDiff;
      return a.name.localeCompare(b.name);
    });
  }, [filtered, useBento10]);
  const isCompactGrid = !useBento6 && !useBento10 && filtered.length >= 9;
  const desktopGridClass = getAutoGridClass(filtered.length, useBento6, useBento10);
  const openAiDrawer = () => window.dispatchEvent(new CustomEvent('bechedaw:open-ai'));

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-5 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:flex-col lg:overflow-hidden lg:px-8 lg:py-3.5">
      {/* Compact Header Bar with Search + Live Count Pill */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3 border-b border-[var(--border-soft)] pb-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
            <span className="h-[7px] w-[7px] rounded-full bg-[var(--honey)] shadow-[0_0_0_3px_var(--honey-soft)]" />
            {tr('Structured Marketplace', 'সাজানো মার্কেটপ্লেস')}
          </div>
          <h1 className="font-display mt-0.5 text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-[28px]">
            {tr('Browse by Category', 'ক্যাটাগরি অনুযায়ী দেখুন')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr('Filter departments...', 'বিভাগ খুঁজুন...')}
              className="h-9 w-44 rounded-full border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs font-medium text-[var(--ink)] shadow-[var(--shadow-card)] placeholder:text-[var(--subtle)] focus:border-[var(--brand)] focus:outline-none sm:w-52"
            />
          </div>
          <span className="hidden items-center gap-1.5 rounded-full border border-[var(--brand)]/20 bg-[var(--brand-soft)] px-3 py-1.5 text-[11px] font-bold text-[var(--brand-text)] tabular-nums sm:inline-flex">
            {tr(
              `${categories.length} departments · ${totalItems} live items`,
              `${num(categories.length)}টি বিভাগ · ${num(totalItems)}টি সক্রিয় পণ্য`,
            )}
          </span>
        </div>
      </div>

      {/* Editorial Auto-Fit Photo Mosaic (zero scroll for up to 15 categories!) */}
      {loading ? (
        <div className="mt-3.5 grid flex-1 grid-cols-2 gap-3 lg:min-h-0 lg:grid-cols-5 lg:grid-rows-3 lg:gap-3">
          {BENTO_10_SLOTS.map((slot, i) => (
            <Skeleton
              key={i}
              className={`h-40 w-full rounded-[20px] sm:rounded-[22px] lg:h-full ${slot.mobileSpan ?? ''} ${slot.spanClass}`}
            />
          ))}
        </div>
      ) : displayCategories.length === 0 ? (
        <div className="mt-6 flex flex-1 flex-col items-center justify-center rounded-[24px] border border-[var(--border-soft)] bg-[var(--surface)] p-12 text-center shadow-[var(--shadow-card)]">
          <p className="font-display text-lg font-extrabold text-[var(--ink)]">
            {tr('No matching category found', 'কোনো ক্যাটাগরি পাওয়া যায়নি')}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {tr('Try another keyword or clear your search.', 'অন্য শব্দ দিয়ে খুঁজুন বা সার্চ ক্লিয়ার করুন।')}
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-4 rounded-full bg-[var(--brand)] px-4 py-2 text-xs font-bold text-[var(--brand-ink)] cursor-pointer"
          >
            {tr('Show all departments', 'সব বিভাগ দেখুন')}
          </button>
        </div>
      ) : (
        <div
          className={`thin-scroll mt-3.5 grid grid-cols-2 gap-3 lg:min-h-0 lg:flex-1 lg:gap-3 lg:overflow-hidden ${desktopGridClass} ${
            displayCategories.length > 15 ? 'lg:overflow-y-auto' : ''
          }`}
        >
          {displayCategories.map((cat, idx) => {
            const slot10 = useBento10 ? BENTO_10_SLOTS[idx] : undefined;
            const spanClass = slot10
              ? `${slot10.mobileSpan ?? ''} ${slot10.spanClass}`
              : useBento6
                ? BENTO_6_SPANS[idx]
                : '';
            const variant: 'tall' | 'wide' | 'compact' | 'default' = slot10
              ? slot10.variant
              : useBento6 && (idx === 0 || idx === 5)
                ? 'wide'
                : isCompactGrid
                  ? 'compact'
                  : 'default';
            const isTall = variant === 'tall';
            const isWide = variant === 'wide';
            const isCompact = variant === 'compact';
            return (
              <motion.div
                key={cat._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: Math.min(idx, 10) * 0.03, ease: 'easeOut' }}
                className={`${slot10?.mobileSpan ? 'h-[168px]' : 'h-[152px]'} sm:h-[188px] lg:h-full lg:min-h-0 ${spanClass}`}
              >
                <Link
                  href={`/categories/${cat.slug}`}
                  className={`group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-tint)] text-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--brand)]/40 hover:shadow-[var(--shadow-float)] sm:rounded-[22px] ${
                    isCompact
                      ? 'p-3 lg:p-3.5'
                      : isWide
                        ? 'p-3.5 lg:px-5 lg:py-4'
                        : isTall
                          ? 'p-3.5 lg:p-5'
                          : 'p-3.5 sm:p-5'
                  }`}
                >
                  <img
                    src={
                      cat.image ||
                      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80'
                    }
                    alt={translateCategory(cat.name, lang)}
                    className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071210]/94 via-[#071210]/46 to-[#071210]/14 transition-opacity group-hover:from-[#071210]/96" />

                  {/* Top Row: Live Count Glass Pill + Action Circle */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0A1C18]/68 font-bold text-[#5CE0C1] backdrop-blur-md tabular-nums ${
                        isCompact ? 'px-2 py-0.5 text-[9.5px]' : 'px-2.5 py-0.5 text-[10px]'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                      {lang === 'bn'
                        ? `${num(cat.listingCount ?? 0)}টি পণ্য`
                        : `${cat.listingCount ?? 0} live`}
                    </span>
                    <span
                      className={`flex shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 backdrop-blur-md transition-all duration-200 group-hover:scale-105 group-hover:border-[#F2B142] group-hover:bg-[#F2B142] group-hover:text-[#2B1C03] ${
                        isCompact ? 'h-7 w-7' : 'h-8 w-8 sm:h-9 sm:w-9'
                      }`}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-4 sm:w-4" />
                    </span>
                  </div>

                  {/* Bottom Content */}
                  <div className="relative z-10 min-w-0">
                    <h2
                      className={`font-display font-extrabold leading-[1.12] tracking-[-0.025em] ${
                        isTall
                          ? 'line-clamp-2 text-[16px] lg:text-[22px]'
                          : isWide
                            ? 'truncate text-[16px] lg:text-[22px]'
                            : isCompact
                              ? 'line-clamp-2 text-[14.5px] lg:text-[16.5px]'
                              : 'truncate text-base sm:text-[21px]'
                      }`}
                    >
                      {translateCategory(cat.name, lang)}
                    </h2>
                    <div className={`mt-1 flex gap-2 ${isTall ? 'flex-col items-start' : 'items-end justify-between'}`}>
                      <p
                        className={`hidden text-white/85 ${
                          isTall
                            ? 'text-[11px] leading-snug lg:line-clamp-3'
                            : isWide
                              ? 'min-w-0 flex-1 text-[11.5px] leading-snug sm:line-clamp-1'
                              : isCompact
                                ? 'min-w-0 flex-1 text-[10.5px] leading-snug lg:line-clamp-1'
                                : 'min-w-0 flex-1 truncate text-xs sm:block'
                        }`}
                      >
                        {lang === 'bn'
                          ? `${translateCategory(cat.name, lang)} বিভাগের ভেরিফায়েড ও মডারেটেড লিস্টিং।`
                          : cat.description || `Explore verified ${cat.name.toLowerCase()} listings.`}
                      </p>
                      <span
                        className={`hidden shrink-0 items-center gap-1 text-[10.5px] font-bold text-[#F6CA70] opacity-0 transition-opacity duration-200 group-hover:opacity-100 ${
                          isCompact ? '' : isTall ? 'lg:inline-flex' : 'sm:inline-flex'
                        }`}
                      >
                        {tr('Explore', 'দেখুন')} <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Slim Bottom AI & All-Listings Concierge Strip */}
      <div className="panel-forest mt-3 flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-[20px] px-4 py-2.5 text-white shadow-[var(--shadow-card)] sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#32C2A2]/18 text-[#F6CA70]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-xs font-semibold text-[#D5E6E1]">
            {tr(
              'Not sure which department fits? Describe your budget and city to Bechedaw AI.',
              'কোন ক্যাটাগরিতে খুঁজবেন বুঝতে পারছেন না? বাজেট ও শহর লিখে Bechedaw AI-কে জিজ্ঞাসা করুন।',
            )}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={openAiDrawer}
            className="h-8 rounded-full bg-[#F2B142] px-3.5 text-[11px] font-extrabold text-[#2B1C03] transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            {tr('Ask AI →', 'AI-কে বলুন →')}
          </button>
          <Link
            href="/listings"
            className="inline-flex h-8 items-center rounded-full border border-white/20 bg-white/10 px-3.5 text-[11px] font-bold text-white transition-colors hover:bg-white/20"
          >
            {tr('All Listings', 'সব লিস্টিং')}
          </Link>
        </div>
      </div>
    </div>
  );
}
