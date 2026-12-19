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

const BENTO_SPANS = [
  'lg:col-span-5',
  'lg:col-span-4',
  'lg:col-span-3',
  'lg:col-span-3',
  'lg:col-span-4',
  'lg:col-span-5',
];

function getAutoGridClass(count: number, useBento: boolean): string {
  if (useBento) return 'lg:grid-cols-12 lg:grid-rows-2';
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

  const useBento = !query.trim() && filtered.length === 6;
  const isCompactGrid = !useBento && filtered.length >= 9;
  const desktopGridClass = getAutoGridClass(filtered.length, useBento);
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
        <div className="mt-3.5 grid flex-1 grid-cols-2 gap-3 lg:min-h-0 lg:grid-cols-5 lg:grid-rows-2 lg:gap-3.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-[22px] lg:h-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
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
          className={`thin-scroll mt-3.5 grid grid-cols-2 gap-3 sm:gap-3.5 lg:min-h-0 lg:flex-1 lg:overflow-hidden ${desktopGridClass} ${
            filtered.length > 15 ? 'lg:overflow-y-auto' : ''
          }`}
        >
          {filtered.map((cat, idx) => {
            const spanClass = useBento ? BENTO_SPANS[idx] : '';
            const isHeroTile = useBento && (idx === 0 || idx === 5);
            return (
              <motion.div
                key={cat._id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: Math.min(idx, 10) * 0.03, ease: 'easeOut' }}
                className={`h-[155px] sm:h-[195px] lg:h-full lg:min-h-0 ${spanClass}`}
              >
                <Link
                  href={`/categories/${cat.slug}`}
                  className={`group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-tint)] text-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--brand)]/40 hover:shadow-[var(--shadow-float)] sm:rounded-[22px] ${
                    isCompactGrid ? 'p-3 sm:p-4' : 'p-3.5 sm:p-5'
                  }`}
                >
                  <img
                    src={
                      cat.image ||
                      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80'
                    }
                    alt={translateCategory(cat.name, lang)}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071210]/94 via-[#071210]/44 to-[#071210]/15 transition-opacity group-hover:from-[#071210]/96" />

                  {/* Top Row: Live Count Glass Pill + Action Circle */}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0A1C18]/65 px-2.5 py-0.5 text-[10px] font-bold text-[#5CE0C1] backdrop-blur-md tabular-nums">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                      {lang === 'bn'
                        ? `${num(cat.listingCount ?? 0)}টি পণ্য`
                        : `${cat.listingCount ?? 0} live`}
                    </span>
                    <span
                      className={`flex shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 backdrop-blur-md transition-all duration-200 group-hover:scale-105 group-hover:border-[#F2B142] group-hover:bg-[#F2B142] group-hover:text-[#2B1C03] ${
                        isCompactGrid ? 'h-7 w-7 sm:h-8 sm:w-8' : 'h-8 w-8 sm:h-9 sm:w-9'
                      }`}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-4 sm:w-4" />
                    </span>
                  </div>

                  {/* Bottom Content */}
                  <div className="relative z-10 min-w-0">
                    <h2
                      className={`font-display font-extrabold leading-tight tracking-[-0.025em] ${
                        isHeroTile
                          ? 'truncate text-lg sm:text-[26px]'
                          : isCompactGrid
                            ? 'line-clamp-2 text-[15px] sm:text-[17.5px]'
                            : 'truncate text-base sm:text-[21px]'
                      }`}
                    >
                      {translateCategory(cat.name, lang)}
                    </h2>
                    <div className="mt-1 flex items-end justify-between gap-2">
                      <p className={`hidden text-white/85 ${isCompactGrid ? 'text-[10.5px] leading-snug sm:line-clamp-2' : 'truncate text-xs sm:block'}`}>
                        {lang === 'bn'
                          ? `${translateCategory(cat.name, lang)} বিভাগের ভেরিফায়েড ও মডারেটেড লিস্টিং।`
                          : cat.description || `Explore verified ${cat.name.toLowerCase()} listings.`}
                      </p>
                      <span className="hidden shrink-0 items-center gap-1 text-[10.5px] font-bold text-[#F6CA70] opacity-0 transition-opacity duration-200 group-hover:opacity-100 sm:inline-flex">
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
