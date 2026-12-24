'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Search, Sparkles, X } from 'lucide-react';
import { apiFetch, readPublicSnapshot } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits, translateCategory } from '@/lib/i18n';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Category } from '@/types';

const FALLBACK_CAT_IMG: Record<string, string> = {
  electronics: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=1100&q=85',
  furniture: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1100&q=85',
  fashion: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1100&q=85',
  'musical-instruments': 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800&q=85',
  'home-appliances': 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=800&q=85',
  'gaming-consoles': 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=800&q=85',
  books: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&q=85',
  vehicles: 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=800&q=85',
  'sports-fitness': 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=85',
  'baby-kids': 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=800&q=85',
};

const SHORT_DESC: Record<string, { en: string; bn: string }> = {
  electronics: {
    en: 'Phones, laptops, cameras & audio',
    bn: 'ফোন, ল্যাপটপ, ক্যামেরা ও অডিও',
  },
  furniture: {
    en: 'Desks, sofas & solid wood',
    bn: 'ডেস্ক, সোফা ও কাঠের আসবাব',
  },
  fashion: {
    en: 'Watches, bags & sneakers',
    bn: 'ঘড়ি, ব্যাগ ও স্নিকার্স',
  },
  'musical-instruments': {
    en: 'Acoustic, electric & studio gear',
    bn: 'অ্যাকোস্টিক, ইলেকট্রিক ও স্টুডিও গিয়ার',
  },
  'home-appliances': {
    en: 'Espresso, kitchen & home essentials',
    bn: 'এসপ্রেসো, কিচেন ও ঘরের প্রয়োজনীয় পণ্য',
  },
  'gaming-consoles': {
    en: 'Consoles, handhelds & accessories',
    bn: 'কনসোল, হ্যান্ডহেল্ড ও অ্যাক্সেসরিজ',
  },
  books: {
    en: 'Art, architecture, fiction & design',
    bn: 'পাঠ্যবই, টেক, গল্প ও ডিজাইন',
  },
  vehicles: {
    en: 'Bicycles, e-mobility & urban transit',
    bn: 'সাইকেল, বাইক ও কমিউটার গিয়ার',
  },
  'sports-fitness': {
    en: 'Training, outdoor gear & wellness',
    bn: 'ট্রেনিং, আউটডোর ও ফিটনেস গিয়ার',
  },
  'baby-kids': {
    en: 'Wooden toys, apparel & nursery',
    bn: 'খেলনা, পোশাক ও শিশু সামগ্রী',
  },
};

export default function CategoriesPage() {
  const { lang, tr } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));

  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTopIdx, setActiveTopIdx] = useState(0);
  const [activeMoreIdx, setActiveMoreIdx] = useState(0);
  const [morePage, setMorePage] = useState(0);

  const MORE_PER_PAGE = 7;

  useEffect(() => {
    const snap = readPublicSnapshot<{ success: boolean; data: Category[] }>('/categories');
    if (snap?.data?.length) {
      setCategories(snap.data);
      setLoading(false);
    }
    apiFetch<{ success: boolean; data: Category[] }>('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => {
        if (!snap?.data?.length) setCategories([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalItems = useMemo(
    () => categories.reduce((sum, c) => sum + (c.listingCount ?? 0), 0),
    [categories],
  );

  const ranked = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? categories.filter((c) => {
          const en = c.name.toLowerCase();
          const bn = translateCategory(c.name, 'bn').toLowerCase();
          const desc = (c.description || '').toLowerCase();
          return en.includes(q) || bn.includes(q) || desc.includes(q);
        })
      : categories;
    return [...list].sort((a, b) => {
      const diff = (b.listingCount ?? 0) - (a.listingCount ?? 0);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }, [categories, query]);

  const featuredCats = ranked.slice(0, 3);
  const allMoreCats = ranked.slice(3);
  const totalMorePages = Math.max(1, Math.ceil(allMoreCats.length / MORE_PER_PAGE));
  const safePage = Math.min(morePage, totalMorePages - 1);
  const moreOffset = safePage * MORE_PER_PAGE;
  const moreCats = allMoreCats.slice(moreOffset, moreOffset + MORE_PER_PAGE);
  const isMoreEven = moreCats.length % 2 === 0;

  useEffect(() => {
    setMorePage(0);
    setActiveMoreIdx(0);
  }, [query]);

  const getDesc = (cat: Category) => {
    const custom = SHORT_DESC[cat.slug];
    if (custom) return lang === 'bn' ? custom.bn : custom.en;
    return lang === 'bn'
      ? `${translateCategory(cat.name, lang)} বিভাগের ভেরিফায়েড ও মডারেটেড পণ্য`
      : cat.description || `Verified ${cat.name.toLowerCase()} listings`;
  };

  const getImg = (cat: Category) =>
    cat.image ||
    FALLBACK_CAT_IMG[cat.slug] ||
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&q=80';

  const openAiDrawer = () => window.dispatchEvent(new CustomEvent('bechedaw:open-ai'));

  return (
    <div className="site-aura-surface min-h-[calc(100vh-74px)] bg-[#F7FAF8] dark:bg-[var(--bg)]">
      <div className="mx-auto max-w-[1260px] px-4 py-5 sm:px-6 sm:py-5 lg:px-8">
        {/* Clean Editorial Header Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#536B63] dark:text-[var(--muted)]">
                <span className="h-[7px] w-[7px] rounded-full bg-[#F2B142]" />
                {tr('Structured Marketplace', 'সাজানো মার্কেটপ্লেস')}
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B5CCC2] bg-[#E6F2EE] px-2.5 py-0.5 text-[10.5px] font-bold text-[#0D4B3F] tabular-nums dark:border-[#2F5B4F] dark:bg-[var(--brand-soft)] dark:text-[var(--brand-text)] sm:hidden">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2AAD80]" />
                {tr(`${categories.length} · ${totalItems} live`, `${num(categories.length)} · ${num(totalItems)}টি`)}
              </span>
            </div>
            <h1 className="mt-1.5 font-serif text-[30px] font-bold leading-[1.1] tracking-[-0.025em] text-[#102521] dark:text-[var(--ink)] sm:text-[38px]">
              {tr('Browse by Category', 'ক্যাটাগরি অনুযায়ী দেখুন')}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:pb-1">
            <div className="relative w-full sm:w-auto">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5B726A] dark:text-[var(--subtle)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr('Filter departments...', 'বিভাগ খুঁজুন...')}
                className="h-10 w-full rounded-full border-[1.5px] border-[#BCCFC7] bg-white pl-10 pr-8 text-[13px] font-medium text-[#102521] shadow-[0_2px_10px_rgba(13,75,63,0.05)] placeholder:text-[#667D74] focus:border-[#0D4B3F] focus:outline-none focus:ring-2 focus:ring-[#0D4B3F]/15 dark:border-[#2F564B] dark:bg-[var(--surface)] dark:text-[var(--ink)] dark:placeholder:text-[var(--subtle)] dark:focus:border-[#46D2B2] sm:w-[230px]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={tr('Clear filter', 'সার্চ ক্লিয়ার করুন')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#6B8078] hover:text-[#102521] dark:text-[var(--subtle)] dark:hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <span className="hidden h-10 shrink-0 items-center gap-2 rounded-full border-[1.5px] border-[#B2CABF] bg-[#E6F2EE] px-4 text-[12px] font-semibold text-[#0D4B3F] tabular-nums dark:border-[#2E594E] dark:bg-[var(--brand-soft)] dark:text-[var(--brand-text)] sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2AAD80]" />
              {tr(
                `${categories.length} departments · ${totalItems} live items`,
                `${num(categories.length)}টি বিভাগ · ${num(totalItems)}টি সক্রিয় পণ্য`,
              )}
            </span>
          </div>
        </div>

        {loading ? (
          <>
            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[16/10] w-full rounded-[22px]" />
              ))}
            </div>
            <div className="mt-8 grid grid-cols-1 gap-3.5 md:grid-cols-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-[78px] w-full rounded-[18px]" />
              ))}
            </div>
          </>
        ) : ranked.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-[24px] border border-[#DCE6E2] bg-white p-12 text-center shadow-[var(--shadow-card)] dark:border-[var(--border)] dark:bg-[var(--surface)]">
            <p className="font-display text-lg font-extrabold text-[#102521] dark:text-[var(--ink)]">
              {tr('No matching category found', 'কোনো ক্যাটাগরি পাওয়া যায়নি')}
            </p>
            <p className="mt-1 text-xs text-[#5F756C] dark:text-[var(--muted)]">
              {tr('Try another keyword or clear your search.', 'অন্য শব্দ দিয়ে খুঁজুন বা সার্চ ক্লিয়ার করুন।')}
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-4 cursor-pointer rounded-full bg-[#0D4B3F] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#136656] dark:bg-[var(--brand)] dark:text-[var(--brand-ink)]"
            >
              {tr('Show all departments', 'সব বিভাগ দেখুন')}
            </button>
          </div>
        ) : (
          <>
            {/* Top 3 Featured Photo Cards — compact 3-across on mobile, spacious 16:10 on PC; active button follows mouse */}
            <div className="mt-4 grid grid-cols-3 gap-2 sm:mt-5 sm:grid-cols-3 sm:gap-4 lg:gap-5">
              {featuredCats.map((cat, idx) => {
                const isActive = idx === Math.min(activeTopIdx, featuredCats.length - 1);
                const title = translateCategory(cat.name, lang);
                const count = cat.listingCount ?? 0;

                return (
                  <motion.div
                    key={cat._id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Link
                      href={`/categories/${cat.slug}`}
                      onMouseEnter={() => setActiveTopIdx(idx)}
                      onFocus={() => setActiveTopIdx(idx)}
                      className={`group relative block aspect-[1/0.92] w-full overflow-hidden rounded-[14px] bg-[#0B2A22] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] focus-visible:outline-none sm:aspect-[16/10] sm:rounded-[22px] lg:aspect-[16/9] ${
                        isActive
                          ? '-translate-y-0.5 border-2 border-[#F2B142] shadow-[0_14px_28px_-12px_rgba(13,75,63,0.4)] ring-2 ring-[#F2B142]/35 dark:border-[#F2B142] sm:shadow-[0_22px_46px_-14px_rgba(13,75,63,0.42)] sm:ring-4 sm:ring-[#F2B142]/30'
                          : 'border-[1.5px] border-[#AFC5BB] shadow-[0_8px_20px_-12px_rgba(13,75,63,0.22)] hover:-translate-y-0.5 dark:border-[#2E564C] sm:shadow-[0_12px_28px_-14px_rgba(13,75,63,0.24)]'
                      }`}
                    >
                      <img
                        src={getImg(cat)}
                        alt={title}
                        className={`absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          isActive ? 'scale-[1.04]' : 'group-hover:scale-[1.04]'
                        }`}
                      />
                      <div
                        className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
                          isActive
                            ? 'bg-gradient-to-t from-[#06241C]/92 via-[#06241C]/30 to-black/[0.06]'
                            : 'bg-gradient-to-t from-[#072820]/88 via-[#072820]/22 to-black/[0.04]'
                        }`}
                      />

                      {/* Top Row: Live Count Pill + Active Arrow Circle */}
                      <div className="absolute inset-x-1.5 top-1.5 flex items-center justify-between gap-1 sm:inset-x-4 sm:top-4 sm:gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-[1px] text-[9px] font-bold shadow-xs backdrop-blur-md tabular-nums transition-colors duration-200 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-[11px] ${
                            isActive
                              ? 'border-[#F2B142]/60 bg-[#0A261F]/85 text-[#FCE096]'
                              : 'border-white/25 bg-[#132922]/70 text-white'
                          }`}
                        >
                          <span className="h-1 w-1 rounded-full bg-[#F2B142] sm:h-1.5 sm:w-1.5" />
                          <span>
                            {num(count)}
                            <span className="hidden sm:inline">
                              {lang === 'bn' ? 'টি পণ্য' : ' live'}
                            </span>
                          </span>
                        </span>

                        <span
                          className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-200 sm:flex ${
                            isActive
                              ? 'scale-105 border-[#FFF2C2]/70 bg-[#F2B142] text-[#352203] shadow-[0_6px_18px_rgba(242,177,66,0.45)]'
                              : 'border-white/45 bg-white/24 text-white backdrop-blur-md'
                          }`}
                        >
                          <ArrowUpRight
                            className={`h-4 w-4 transition-transform duration-200 ${
                              isActive ? 'translate-x-[1px] -translate-y-[1px]' : ''
                            }`}
                          />
                        </span>
                      </div>

                      {/* Bottom Left Title + Short Desc */}
                      <div className="absolute inset-x-2 bottom-2 sm:inset-x-5 sm:bottom-4">
                        <h2
                          className={`font-display truncate text-[11px] font-extrabold leading-tight tracking-[-0.02em] transition-colors sm:text-[20px] sm:tracking-[-0.025em] lg:text-[24px] ${
                            isActive ? 'text-[#FFF8E3]' : 'text-white'
                          }`}
                        >
                          {title}
                        </h2>
                        <p className="mt-0.5 hidden truncate text-[12px] font-medium text-white/88 sm:block lg:text-[12.5px]">
                          {getDesc(cat)}
                        </p>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>

            {/* More Departments — Emerald-Flip Studio Capsules (fits 1 screen with clean pagination + always-active card!) */}
            {(allMoreCats.length > 0 || !query.trim()) && (
              <div className="mt-5 sm:mt-6">
                <div className="mb-2.5 flex items-center justify-between gap-3 sm:mb-3">
                  <div className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#5C7269] dark:text-[var(--muted)]">
                    {allMoreCats.length > 0
                      ? tr('More Departments', 'আরও বিভাগসমূহ')
                      : tr('Need help finding an item?', 'সঠিক পণ্য খুঁজছেন?')}
                  </div>

                  {totalMorePages > 1 && (
                    <div className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-[#C4D6CE] bg-white p-0.5 shadow-[0_2px_8px_rgba(13,75,63,0.06)] dark:border-[#2C5349] dark:bg-[var(--surface)]">
                      <button
                        type="button"
                        disabled={safePage === 0}
                        onClick={() => {
                          setMorePage((p) => Math.max(0, p - 1));
                          setActiveMoreIdx(0);
                        }}
                        aria-label={tr('Previous departments page', 'আগের পাতা')}
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#102521] transition hover:bg-[#E6F2EE] hover:text-[#0D4B3F] disabled:cursor-not-allowed disabled:opacity-35 dark:text-[var(--ink)] dark:hover:bg-[var(--brand-soft)]"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      {Array.from({ length: totalMorePages }).map((_, pIdx) => {
                        const isCur = pIdx === safePage;
                        return (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => {
                              setMorePage(pIdx);
                              setActiveMoreIdx(0);
                            }}
                            className={`font-price flex h-6 min-w-6 cursor-pointer items-center justify-center rounded-full px-1.5 text-[10.5px] font-extrabold tabular-nums transition ${
                              isCur
                                ? 'bg-[#0D4B3F] text-white dark:bg-[var(--brand)] dark:text-[var(--brand-ink)]'
                                : 'text-[#5A7168] hover:bg-[#E6F2EE] hover:text-[#0D4B3F] dark:text-[var(--muted)]'
                            }`}
                          >
                            {num(pIdx + 1)}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        disabled={safePage >= totalMorePages - 1}
                        onClick={() => {
                          setMorePage((p) => Math.min(totalMorePages - 1, p + 1));
                          setActiveMoreIdx(0);
                        }}
                        aria-label={tr('Next departments page', 'পরের পাতা')}
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[#102521] transition hover:bg-[#E6F2EE] hover:text-[#0D4B3F] disabled:cursor-not-allowed disabled:opacity-35 dark:text-[var(--ink)] dark:hover:bg-[var(--brand-soft)]"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-3">
                  {moreCats.map((cat, idx) => {
                    const title = translateCategory(cat.name, lang);
                    const count = cat.listingCount ?? 0;
                    const displayNum = moreOffset + idx + 4;
                    const numLabel =
                      lang === 'bn'
                        ? toBanglaDigits(String(displayNum).padStart(2, '0'))
                        : String(displayNum).padStart(2, '0');
                    const isActive = idx === Math.min(activeMoreIdx, moreCats.length - 1);

                    return (
                      <motion.div
                        key={cat._id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22, delay: Math.min(idx, 6) * 0.025 }}
                      >
                        <Link
                          href={`/categories/${cat.slug}`}
                          onMouseEnter={() => setActiveMoreIdx(idx)}
                          onFocus={() => setActiveMoreIdx(idx)}
                          className={`group relative flex h-full items-center gap-2.5 overflow-hidden rounded-[15px] border-[1.5px] p-2 pr-2.5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B142] active:scale-[0.99] sm:gap-3.5 sm:rounded-[18px] sm:p-2 sm:pr-3.5 ${
                            isActive
                              ? '-translate-y-0.5 border-[#0D4B3F] bg-gradient-to-r from-[#0D4B3F] to-[#136656] shadow-[0_14px_28px_-12px_rgba(13,75,63,0.38)] dark:border-[#46D2B2]/60 dark:from-[#0D4B3F] dark:to-[#136656]'
                              : 'border-[#C4D6CE] bg-white shadow-[0_4px_14px_-10px_rgba(13,75,63,0.18)] dark:border-[#2C5349] dark:bg-[var(--surface)]'
                          }`}
                        >
                          <span
                            className={`font-price hidden w-6 shrink-0 pl-0.5 text-center text-[11px] font-bold tabular-nums transition-colors duration-200 lg:inline-block ${
                              isActive ? 'text-[#F2B142]' : 'text-[#7C938A] dark:text-[#6F9186]'
                            }`}
                          >
                            {numLabel}
                          </span>

                          <div
                            className={`h-[40px] w-[40px] shrink-0 overflow-hidden rounded-[11px] bg-[#EEF3F0] ring-1 transition-all duration-200 dark:bg-[var(--surface-soft)] sm:h-[46px] sm:w-[46px] sm:rounded-[12px] ${
                              isActive ? 'ring-white/30' : 'ring-black/[0.08] dark:ring-white/15'
                            }`}
                          >
                            <img
                              src={getImg(cat)}
                              alt={title}
                              loading="lazy"
                              className={`h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                isActive ? 'scale-110' : ''
                              }`}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3
                              className={`font-display truncate text-[14px] font-extrabold leading-snug transition-colors duration-200 sm:text-[14.5px] ${
                                isActive ? 'text-white' : 'text-[#102521] dark:text-[var(--ink)]'
                              }`}
                            >
                              {title}
                            </h3>
                            <p
                              className={`mt-0.5 truncate text-[11px] font-medium transition-colors duration-200 sm:text-[11.5px] ${
                                isActive ? 'text-[#D1F0E7]' : 'text-[#526961] dark:text-[var(--muted)]'
                              }`}
                            >
                              {getDesc(cat)}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-extrabold tabular-nums transition-colors duration-200 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[11px] ${
                                isActive
                                  ? 'border-white/25 bg-white/15 text-white'
                                  : 'border-[#C6DBD2] bg-[#E6F2EE] text-[#0D4B3F] dark:border-[#2E594E] dark:bg-[var(--brand-soft)] dark:text-[var(--brand-text)]'
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full transition-colors ${
                                  isActive ? 'bg-[#F2B142]' : 'bg-[#2AAD80]'
                                }`}
                              />
                              <span>
                                {num(count)}
                                <span className="hidden sm:inline">
                                  {lang === 'bn' ? 'টি' : ' live'}
                                </span>
                              </span>
                            </span>
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-all duration-200 sm:h-8 sm:w-8 ${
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
                      </motion.div>
                    );
                  })}

                  {/* Deep Emerald Ask Bechedaw AI Card — fills the exact 8th slot on Page 1 (fits 1 viewport!) */}
                  <div
                    className={`flex min-h-[64px] items-center justify-between gap-3 rounded-[15px] bg-gradient-to-r from-[#0D4B3F] via-[#136656] to-[#0A3A31] px-3.5 py-2 text-white shadow-[0_14px_30px_-14px_rgba(13,75,63,0.45)] sm:min-h-[66px] sm:gap-3.5 sm:rounded-[18px] sm:px-5 sm:py-2.5 ${
                      isMoreEven ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-white/15 bg-white/10 text-[#F2B142]">
                        <Sparkles className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-display truncate text-[15px] font-bold leading-snug text-white sm:text-[15.5px]">
                          {tr('Ask Bechedaw AI', 'Bechedaw AI-কে বলুন')}
                        </div>
                        <div className="truncate text-[12px] font-medium text-[#CBEBE2]">
                          {tr('Match by budget & city', 'বাজেট ও শহর অনুযায়ী পণ্য খুঁজুন')}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={openAiDrawer}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F2B142] px-4 text-[12.5px] font-extrabold text-[#352203] shadow-sm transition-all hover:brightness-105 active:scale-95"
                    >
                      {tr('Ask AI', 'AI খুঁজুন')}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
