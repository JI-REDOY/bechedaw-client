'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Filter, RotateCcw, Search, SlidersHorizontal, Sparkles, Star, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/ui/Skeleton';
import { apiFetch, readPublicSnapshot } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits, translateCategory, translateCondition, translateLocation } from '@/lib/i18n';
import type { Category, Listing, PaginatedResponse } from '@/types';

const CONDITIONS = [
  { value: 'new', en: 'New', bn: 'নতুন' },
  { value: 'like-new', en: 'Like New', bn: 'নতুনের মতো' },
  { value: 'used', en: 'Used', bn: 'ব্যবহৃত' },
  { value: 'refurbished', en: 'Refurbished', bn: 'রিফার্বিশড' },
];

const SORT_OPTIONS = [
  { value: 'newest', en: 'Newest First', bn: 'নতুনগুলো আগে' },
  { value: 'price_asc', en: 'Price: Low to High', bn: 'দাম: কম থেকে বেশি' },
  { value: 'price_desc', en: 'Price: High to Low', bn: 'দাম: বেশি থেকে কম' },
  { value: 'popular', en: 'Most Popular (Views)', bn: 'সবচেয়ে জনপ্রিয়' },
];

const BUDGET_PRESETS = [
  { en: '<5k', bn: '<৫হাজার', min: '', max: '5000' },
  { en: '5–20k', bn: '৫–২০হাজার', min: '5000', max: '20000' },
  { en: '20–50k', bn: '২০–৫০হাজার', min: '20000', max: '50000' },
  { en: '50k+', bn: '৫০হাজার+', min: '50000', max: '' },
];

const QUICK_CITIES = [
  { en: 'Dhaka', bn: 'ঢাকা', value: 'Dhaka' },
  { en: 'Ctg', bn: 'চট্টগ্রাম', value: 'Chattogram' },
  { en: 'Sylhet', bn: 'সিলেট', value: 'Sylhet' },
  { en: 'Rajshahi', bn: 'রাজশাহী', value: 'Rajshahi' },
];

const QUICK_TAGS = [
  { val: 'iPhone', en: 'iPhone', bn: 'আইফোন' },
  { val: 'MacBook', en: 'MacBook', bn: 'ম্যাকবুক' },
  { val: 'Desk', en: 'Desk', bn: 'টেবিল' },
  { val: 'Camera', en: 'Camera', bn: 'ক্যামেরা' },
  { val: 'Cycle', en: 'Cycle', bn: 'বাইসাইকেল' },
  { val: 'Books', en: 'Books', bn: 'বই' },
];

function BrowseListingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang, tr } = useLanguage();
  const num = (v: number | string) => (lang === 'bn' ? toBanglaDigits(v) : String(v));

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [selectedConditions, setSelectedConditions] = useState<string[]>(
    searchParams.get('condition') ? searchParams.get('condition')!.split(',') : [],
  );
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [featuredOnly, setFeaturedOnly] = useState(searchParams.get('featured') === 'true');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 6, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [showAllCats, setShowAllCats] = useState(false);

  useEffect(() => {
    const snapCats = readPublicSnapshot<{ success: boolean; data: Category[] }>('/categories');
    const snapLocs = readPublicSnapshot<{ success: boolean; data: string[] }>('/listings/locations');
    if (snapCats?.data?.length) setCategories(snapCats.data);
    if (snapLocs?.data?.length) setLocations(snapLocs.data);

    Promise.all([
      apiFetch<{ success: boolean; data: Category[] }>('/categories').catch(() => ({ data: [] })),
      apiFetch<{ success: boolean; data: string[] }>('/listings/locations').catch(() => ({
        data: [],
      })),
    ]).then(([c, l]) => {
      setCategories(c.data || []);
      setLocations(l.data || []);
    });
  }, []);

  const fetchListings = useCallback(async () => {
    const qs = new URLSearchParams();
    if (search.trim()) qs.set('search', search.trim());
    if (category) qs.set('category', category);
    if (minPrice) qs.set('minPrice', minPrice);
    if (maxPrice) qs.set('maxPrice', maxPrice);
    if (selectedConditions.length > 0) qs.set('condition', selectedConditions.join(','));
    if (location.trim()) qs.set('location', location.trim());
    if (featuredOnly) qs.set('featured', 'true');
    if (sort) qs.set('sort', sort);
    qs.set('page', String(page));
    qs.set('limit', '6');

    const path = `/listings?${qs.toString()}`;
    const snap = readPublicSnapshot<PaginatedResponse<Listing>>(path);
    if (snap?.data) {
      setListings(snap.data);
      setMeta(snap.meta || { total: 0, page: 1, limit: 6, totalPages: 1 });
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const res = await apiFetch<PaginatedResponse<Listing>>(path);
      setListings(res.data || []);
      setMeta(res.meta || { total: 0, page: 1, limit: 6, totalPages: 1 });
    } catch {
      if (!snap) setListings([]);
    } finally {
      setLoading(false);
    }
  }, [search, category, minPrice, maxPrice, selectedConditions, location, featuredOnly, sort, page]);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

  useEffect(() => {
    if (!mobileFilters) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFilters(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileFilters]);

  const toggleCondition = (val: string) => {
    setPage(1);
    setSelectedConditions((prev) =>
      prev.includes(val) ? prev.filter((c) => c !== val) : [...prev, val],
    );
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('');
    setMinPrice('');
    setMaxPrice('');
    setSelectedConditions([]);
    setLocation('');
    setFeaturedOnly(false);
    setSort('newest');
    setPage(1);
    router.replace('/listings');
  };

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    (category ? 1 : 0) +
    (minPrice || maxPrice ? 1 : 0) +
    selectedConditions.length +
    (location.trim() ? 1 : 0) +
    (featuredOnly ? 1 : 0);

  const openAiDrawer = () => {
    window.dispatchEvent(new CustomEvent('bechedaw:open-ai'));
  };

  const FilterPanel = (
    <div className="flex h-full flex-col justify-between gap-1.5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-1.5">
          <div className="flex items-center gap-2 text-[13px] font-extrabold text-[var(--ink)]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--brand-text)]" />
            {tr('Filters', 'ফিল্টার')}
            {activeFilterCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand)] px-1 text-[10px] font-bold text-[var(--brand-ink)] tabular-nums">
                {num(activeFilterCount)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--brand-text)] hover:underline cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" /> {tr('Reset', 'রিসেট')}
          </button>
        </div>

        {/* Category — Auto-fit 2-col chips (shows top 6 by default + inline toggle on header = 0px overflow forever!) */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
              {tr('Category', 'ক্যাটাগরি')}
            </label>
            {categories.length > 6 && (
              <button
                type="button"
                onClick={() => setShowAllCats((v) => !v)}
                className="cursor-pointer text-[10px] font-bold text-[var(--brand-text)] hover:underline"
              >
                {showAllCats
                  ? tr('Less ▴', 'কম ▴')
                  : tr(`+${categories.length - 6} more ▾`, `+${num(categories.length - 6)}টি আরও ▾`)}
              </button>
            )}
          </div>
          <div className="mt-1 grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => {
                setPage(1);
                setCategory('');
              }}
              className={`col-span-2 flex h-[25px] w-full items-center justify-between rounded-lg px-2.5 text-left text-[11px] transition-colors cursor-pointer ${
                category === ''
                  ? 'bg-[var(--brand)] font-bold text-[var(--brand-ink)]'
                  : 'border border-[var(--border-soft)] bg-[var(--band)] text-[var(--ink)] hover:border-[var(--brand)]'
              }`}
            >
              <span>{tr('All Categories', 'সব ক্যাটাগরি')}</span>
              <span
                className={`rounded-full px-1.5 text-[10px] font-bold tabular-nums ${
                  category === '' ? 'bg-white/20 text-[var(--brand-ink)]' : 'bg-[var(--surface)] text-[var(--muted)]'
                }`}
              >
                {num(meta.total)}
              </span>
            </button>
            {(() => {
              if (showAllCats || categories.length <= 6) return categories;
              const base = categories.slice(0, 6);
              const activeExtra = categories.find(
                (c, i) => i >= 6 && (category === c.slug || category === c._id),
              );
              return activeExtra ? [...base.slice(0, 5), activeExtra] : base;
            })().map((cat) => {
              const isActive = category === cat.slug || category === cat._id;
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setCategory(isActive ? '' : cat.slug);
                  }}
                  className={`flex h-[24px] w-full items-center justify-between gap-1 rounded-lg px-2 text-left text-[10.5px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[var(--brand)] font-bold text-[var(--brand-ink)]'
                      : 'border border-[var(--border-soft)] bg-[var(--band)] text-[var(--ink)] hover:border-[var(--brand)]'
                  }`}
                >
                  <span className="truncate">{translateCategory(cat.name, lang)}</span>
                  <span
                    className={`shrink-0 rounded-full px-1 text-[9.5px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-[var(--brand-ink)]'
                        : 'bg-[var(--surface)] text-[var(--muted)]'
                    }`}
                  >
                    {num(cat.listingCount ?? 0)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Price Range + Clean Budget Presets */}
        <div>
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
            {tr('Price Range (৳)', 'দামের সীমা (৳)')}
          </label>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            <input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => {
                setPage(1);
                setMinPrice(e.target.value);
              }}
              placeholder={tr('Min ৳', 'সর্বনিম্ন ৳')}
              className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--band)] px-2.5 text-xs text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
            />
            <input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => {
                setPage(1);
                setMaxPrice(e.target.value);
              }}
              placeholder={tr('Max ৳', 'সর্বোচ্চ ৳')}
              className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--band)] px-2.5 text-xs text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
          <div className="mt-1 grid grid-cols-4 gap-1">
            {BUDGET_PRESETS.map((bp) => {
              const active = minPrice === bp.min && maxPrice === bp.max;
              return (
                <button
                  key={bp.en}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    if (active) {
                      setMinPrice('');
                      setMaxPrice('');
                    } else {
                      setMinPrice(bp.min);
                      setMaxPrice(bp.max);
                    }
                  }}
                  className={`rounded-md border py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                      : 'border-[var(--border-soft)] bg-[var(--band)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'bn' ? bp.bn : bp.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Condition — Neat 2x2 Grid */}
        <div>
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
            {tr('Condition', 'অবস্থা')}
          </label>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            {CONDITIONS.map((c) => {
              const active = selectedConditions.includes(c.value);
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => toggleCondition(c.value)}
                  className={`rounded-lg border py-1 text-[10.5px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)]'
                      : 'border-[var(--border-soft)] bg-[var(--band)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--ink)]'
                  }`}
                >
                  {translateCondition(c.value, lang)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Location + Quick Cities */}
        <div>
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
            {tr('Location', 'অবস্থান')}
          </label>
          <input
            type="text"
            list="bechedaw-locations"
            value={location}
            onChange={(e) => {
              setPage(1);
              setLocation(e.target.value);
            }}
            placeholder={tr('e.g., Dhaka, Chattogram...', 'যেমন: ঢাকা, চট্টগ্রাম...')}
            className="mt-1 h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--band)] px-2.5 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
          />
          <datalist id="bechedaw-locations">
            {locations.map((loc) => (
              <option key={loc} value={loc} label={translateLocation(loc, lang)} />
            ))}
          </datalist>
          <div className="mt-1.5 grid grid-cols-4 gap-1">
            {QUICK_CITIES.map((city) => {
              const active = location.toLowerCase() === city.value.toLowerCase();
              return (
                <button
                  key={city.value}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setLocation(active ? '' : city.value);
                  }}
                  className={`rounded-md border py-0.5 text-[9.5px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                      : 'border-[var(--border-soft)] bg-[var(--band)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'bn' ? city.bn : city.en}
                </button>
              );
            })}
          </div>
        </div>
        {/* Quick Search Tags — ALWAYS visible to fill gap cleanly without overflowing */}
        <div className="pt-0.5">
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
            {tr('Popular Tags', 'জনপ্রিয় ট্যাগ')}
          </label>
          <div className="mt-1 grid grid-cols-3 gap-1">
            {QUICK_TAGS.map((tag) => {
              const active = search.toLowerCase() === tag.val.toLowerCase();
              return (
                <button
                  key={tag.val}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setSearch(active ? '' : tag.val);
                  }}
                  className={`rounded-md border py-[3px] text-[10px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)]'
                      : 'border-[var(--border-soft)] bg-[var(--band)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'bn' ? tag.bn : tag.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Sort Chips — fills tall laptop/desktop height cleanly with real API sorting */}
        <div className="hidden [@media(min-height:890px)]:block">
          <label className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
            {tr('Quick Sort', 'দ্রুত সাজান')}
          </label>
          <div className="mt-1 grid grid-cols-2 gap-1">
            {[
              { val: 'newest', en: 'Newest', bn: 'নতুন' },
              { val: 'price_asc', en: 'Lowest ৳', bn: 'কম দাম' },
              { val: 'price_desc', en: 'Highest ৳', bn: 'বেশি দাম' },
              { val: 'popular', en: 'Most Viewed', bn: 'জনপ্রিয়' },
            ].map((s) => {
              const active = sort === s.val;
              return (
                <button
                  key={s.val}
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setSort(s.val);
                  }}
                  className={`rounded-md border py-[3px] text-[10px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                      : 'border-[var(--border-soft)] bg-[var(--band)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'bn' ? s.bn : s.en}
                </button>
              );
            })}
          </div>
        </div>
      </div>

        {/* Bottom Group: Featured Toggle + AI Dock */}
      <div className="space-y-1.5 pt-1">
        <button
          type="button"
          onClick={() => {
            setPage(1);
            setFeaturedOnly((v) => !v);
          }}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-1.5 text-left transition-colors cursor-pointer ${
            featuredOnly
              ? 'border-[var(--honey)]/60 bg-[var(--honey-soft)]'
              : 'border-[var(--border-soft)] bg-[var(--band)] hover:border-[var(--brand)]/40'
          }`}
        >
          <span className="flex items-center gap-1.5 text-[11.5px] font-bold text-[var(--ink)]">
            <Star
              className={`h-3.5 w-3.5 shrink-0 ${
                featuredOnly
                  ? 'fill-[#B47710] text-[#B47710] dark:fill-[var(--honey)] dark:text-[var(--honey)]'
                  : 'text-[var(--muted)]'
              }`}
            />
            {tr('Featured only', 'শুধু ফিচার্ড')}
          </span>
          <span
            className={`relative h-4 w-8 shrink-0 rounded-full transition-colors ${
              featuredOnly ? 'bg-[var(--brand)]' : 'bg-[var(--border)]'
            }`}
          >
            <span
              className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
                featuredOnly ? 'left-[18px]' : 'left-0.5'
              }`}
            />
          </span>
        </button>

        <div className="panel-forest flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-white">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#F6CA70]">
              <Sparkles className="h-3 w-3" />
              Bechedaw AI
            </div>
            <div className="truncate text-[10.5px] text-[#A9C4BC]">
              {tr('Ask by budget & city', 'বাজেট ও শহর লিখে খুঁজুন')}
            </div>
          </div>
          <button
            type="button"
            onClick={openAiDrawer}
            className="h-7 shrink-0 rounded-full bg-[#F2B142] px-3 text-[10.5px] font-extrabold text-[#2B1C03] transition-all hover:brightness-95 cursor-pointer"
          >
            {tr('Ask →', 'জানুন →')}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1260px] overflow-x-hidden px-4 py-5 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:flex-col lg:overflow-hidden lg:px-8 lg:py-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] pb-2.5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="font-display text-xl font-extrabold tracking-tight text-[var(--ink)] sm:text-[24px]">
            {tr('Browse Verified Listings', 'ভেরিফায়েড লিস্টিং খুঁজুন')}
          </h1>
          <span className="text-xs font-semibold text-[var(--muted)] tabular-nums">
            {tr(
              `Showing ${listings.length} of ${meta.total} approved items`,
              `${num(meta.total)}টির মধ্যে ${num(listings.length)}টি অনুমোদিত পণ্য দেখানো হচ্ছে`,
            )}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Moved Keyword Search to Top Bar so Sidebar NEVER scrolls! */}
          <div className="relative hidden sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder={tr('Search title, desc...', 'পণ্য বা বিবরণ খুঁজুন...')}
              className="h-9 w-48 rounded-full border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs font-medium text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--brand)] focus:outline-none md:w-56"
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileFilters(true)}
          >
            <Filter className="h-4 w-4" /> {tr('Filters', 'ফিল্টার')}
            {activeFilterCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand)] px-1 text-[10px] font-bold text-[var(--brand-ink)] tabular-nums">
                {num(activeFilterCount)}
              </span>
            )}
          </Button>
          <select
            value={sort}
            onChange={(e) => {
              setPage(1);
              setSort(e.target.value);
            }}
            aria-label={tr('Sort listings', 'সাজান')}
            className="h-9 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-bold text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none cursor-pointer"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value} className="bg-[var(--surface)] text-[var(--ink)]">
                {tr('Sort', 'সাজান')}: {lang === 'bn' ? o.bn : o.en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Quick Search + Category Strip (thumb-friendly 1-tap filtering, hidden on PC) */}
      <div className="mt-2.5 w-full min-w-0 space-y-2 lg:hidden">
        <div className="relative sm:hidden">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder={tr('Search phones, desks, bikes...', 'পণ্য, টেবিল, বাইক খুঁজুন...')}
            className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs font-medium text-[var(--ink)] placeholder:text-[var(--subtle)] focus:border-[var(--brand)] focus:outline-none"
          />
        </div>
        <div className="flex w-full max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setCategory('');
            }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-colors cursor-pointer ${
              category === ''
                ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
            }`}
          >
            {tr('All', 'সব')}
          </button>
          {categories.map((cat) => {
            const active = category === cat.slug || category === cat._id;
            return (
              <button
                key={cat._id}
                type="button"
                onClick={() => {
                  setPage(1);
                  setCategory(active ? '' : cat.slug);
                }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                    : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)]'
                }`}
              >
                {translateCategory(cat.name, lang)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[264px_1fr]">
        {/* Desktop Sidebar — ZERO scroll across 720p, 820p, 900p, 1080p */}
        <aside className="hidden lg:block lg:h-full lg:min-h-0">
          <div className="thin-scroll flex h-full flex-col overflow-y-auto rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] px-3.5 py-2.5 shadow-[var(--shadow-card)]">
            {FilterPanel}
          </div>
        </aside>

        {/* Mobile Flexible Bottom-Sheet Filter Drawer */}
        <AnimatePresence>
          {mobileFilters && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileFilters(false)}
              className="fixed inset-0 z-50 flex items-end bg-[#06110E]/60 backdrop-blur-[2px] lg:hidden"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={tr('Filters', 'ফিল্টার')}
                className="flex max-h-[84vh] w-full max-w-[100vw] flex-col overflow-hidden rounded-t-[26px] border-t border-[var(--border)] bg-[var(--surface)] shadow-2xl"
              >
                {/* Drag Handle + Header */}
                <div className="shrink-0 border-b border-[var(--border-soft)] px-5 pb-3 pt-2.5">
                  <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[var(--border)]" />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-base font-extrabold text-[var(--ink)]">
                      <SlidersHorizontal className="h-4 w-4 text-[var(--brand-text)]" />
                      {tr('Filter Listings', 'ফিল্টার করুন')}
                      {activeFilterCount > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--brand)] px-1.5 text-[11px] font-bold text-[var(--brand-ink)] tabular-nums">
                          {num(activeFilterCount)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileFilters(false)}
                      aria-label={tr('Close filters', 'বন্ধ করুন')}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] text-[var(--muted)] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Scrollable Body (thumb-friendly controls) */}
                <div className="thin-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4">
                  {/* Category — All Visible Chips */}
                  <div>
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                      {tr('Category', 'ক্যাটাগরি')}
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPage(1);
                          setCategory('');
                        }}
                        className={`rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                          category === ''
                            ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                            : 'border border-[var(--border)] bg-[var(--band)] text-[var(--ink)]'
                        }`}
                      >
                        {tr('All Categories', 'সব ক্যাটাগরি')}
                      </button>
                      {categories.map((cat) => {
                        const isActive = category === cat.slug || category === cat._id;
                        return (
                          <button
                            key={cat._id}
                            type="button"
                            onClick={() => {
                              setPage(1);
                              setCategory(isActive ? '' : cat.slug);
                            }}
                            className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                                : 'border border-[var(--border)] bg-[var(--band)] text-[var(--ink)]'
                            }`}
                          >
                            {translateCategory(cat.name, lang)}{' '}
                            <span className="opacity-70">({num(cat.listingCount ?? 0)})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Price Range */}
                  <div>
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                      {tr('Price Range (৳)', 'দামের সীমা (৳)')}
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2.5">
                      <input
                        type="number"
                        min={0}
                        value={minPrice}
                        onChange={(e) => {
                          setPage(1);
                          setMinPrice(e.target.value);
                        }}
                        placeholder={tr('Min ৳', 'সর্বনিম্ন ৳')}
                        className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        value={maxPrice}
                        onChange={(e) => {
                          setPage(1);
                          setMaxPrice(e.target.value);
                        }}
                        placeholder={tr('Max ৳', 'সর্বোচ্চ ৳')}
                        className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] tabular-nums focus:border-[var(--brand)] focus:outline-none"
                      />
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                      {BUDGET_PRESETS.map((bp) => {
                        const active = minPrice === bp.min && maxPrice === bp.max;
                        return (
                          <button
                            key={bp.en}
                            type="button"
                            onClick={() => {
                              setPage(1);
                              if (active) {
                                setMinPrice('');
                                setMaxPrice('');
                              } else {
                                setMinPrice(bp.min);
                                setMaxPrice(bp.max);
                              }
                            }}
                            className={`rounded-xl border py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                                : 'border-[var(--border)] bg-[var(--band)] text-[var(--muted)]'
                            }`}
                          >
                            {lang === 'bn' ? bp.bn : bp.en}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Condition */}
                  <div>
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                      {tr('Condition', 'অবস্থা')}
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {CONDITIONS.map((c) => {
                        const active = selectedConditions.includes(c.value);
                        return (
                          <button
                            key={c.value}
                            type="button"
                            onClick={() => toggleCondition(c.value)}
                            className={`h-10 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                              active
                                ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)]'
                                : 'border-[var(--border)] bg-[var(--band)] text-[var(--ink)]'
                            }`}
                          >
                            {translateCondition(c.value, lang)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Location */}
                  <div>
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                      {tr('Location', 'অবস্থান')}
                    </label>
                    <input
                      type="text"
                      list="bechedaw-locations"
                      value={location}
                      onChange={(e) => {
                        setPage(1);
                        setLocation(e.target.value);
                      }}
                      placeholder={tr('e.g., Dhaka, Chattogram...', 'যেমন: ঢাকা, চট্টগ্রাম...')}
                      className="mt-2 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                    />
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                      {QUICK_CITIES.map((city) => {
                        const active = location.toLowerCase() === city.value.toLowerCase();
                        return (
                          <button
                            key={city.value}
                            type="button"
                            onClick={() => {
                              setPage(1);
                              setLocation(active ? '' : city.value);
                            }}
                            className={`rounded-xl border py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                              active
                                ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                                : 'border-[var(--border)] bg-[var(--band)] text-[var(--muted)]'
                            }`}
                          >
                            {lang === 'bn' ? city.bn : city.en}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Featured Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      setPage(1);
                      setFeaturedOnly((v) => !v);
                    }}
                    className={`flex h-11 w-full items-center justify-between rounded-xl border px-3.5 text-left transition-colors cursor-pointer ${
                      featuredOnly
                        ? 'border-[var(--honey)]/60 bg-[var(--honey-soft)]'
                        : 'border-[var(--border)] bg-[var(--band)]'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
                      <Star
                        className={`h-4 w-4 ${
                          featuredOnly
                            ? 'fill-[#B47710] text-[#B47710] dark:fill-[var(--honey)] dark:text-[var(--honey)]'
                            : 'text-[var(--muted)]'
                        }`}
                      />
                      {tr('Featured listings only', 'শুধু ফিচার্ড লিস্টিং')}
                    </span>
                    <span
                      className={`relative h-5 w-9 rounded-full transition-colors ${
                        featuredOnly ? 'bg-[var(--brand)]' : 'bg-[var(--border)]'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                          featuredOnly ? 'left-[18px]' : 'left-0.5'
                        }`}
                      />
                    </span>
                  </button>
                </div>

                {/* Sticky Bottom Action Bar */}
                <div className="flex shrink-0 items-center gap-2.5 border-t border-[var(--border-soft)] bg-[var(--surface)] px-5 py-3.5">
                  <Button
                    variant="secondary"
                    onClick={resetFilters}
                    className="shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> {tr('Reset', 'রিসেট')}
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => setMobileFilters(false)}
                  >
                    {tr(`Show ${meta.total} Results`, `${num(meta.total)}টি ফলাফল দেখুন`)}
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Right Column: ALL 6 cards fill full viewport height evenly (2×3), pagination pinned */}
        <div className="flex min-w-0 flex-col lg:h-full lg:min-h-0">
          <div className="thin-scroll lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            {loading ? (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:h-full lg:grid-rows-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <ListingCardSkeleton key={i} />
                ))}
              </div>
            ) : listings.length === 0 ? (
              <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-14 text-center shadow-[var(--shadow-card)]">
                <p className="text-lg font-extrabold text-[var(--ink)]">
                  {tr('No listings match your filters', 'ফিল্টারের সাথে কোনো লিস্টিং মেলেনি')}
                </p>
                <p className="mt-1.5 text-sm text-[var(--muted)]">
                  {tr(
                    'Try broadening your price range, clearing condition pills, or asking Bechedaw AI.',
                    'দামের সীমা বাড়িয়ে দেখুন, ফিল্টার ক্লিয়ার করুন অথবা Bechedaw AI-কে জিজ্ঞাসা করুন।',
                  )}
                </p>
                <Button className="mt-5" onClick={resetFilters}>
                  {tr('Reset All Filters', 'সব ফিল্টার রিসেট করুন')}
                </Button>
              </div>
            ) : (
              <motion.div
                key={`${page}-${sort}-${category}-${featuredOnly}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
                className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:h-full lg:grid-rows-2 lg:gap-3 lg:pb-2 xl:grid-cols-3"
              >
                {listings.map((item) => (
                  <ListingCard key={item._id} listing={item} compact />
                ))}
              </motion.div>
            )}
          </div>

          {/* Pinned Pagination Bar */}
          {meta.totalPages > 1 && (
            <div className="mt-2 flex shrink-0 items-center justify-between gap-2 border-t border-[var(--border-soft)] bg-[var(--bg)] pb-1 pt-3 tabular-nums lg:pr-[156px]">
              <span className="hidden text-xs font-semibold text-[var(--muted)] sm:inline">
                {tr(`Page ${page} of ${meta.totalPages}`, `পৃষ্ঠা ${num(page)} / ${num(meta.totalPages)}`)}
              </span>
              <div className="mx-auto flex w-full items-center justify-between gap-1.5 sm:mx-0 sm:w-auto sm:justify-start">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {tr('Previous', 'পূর্ববর্তী')}
                </Button>
                <span className="text-xs font-bold text-[var(--muted)] sm:hidden">
                  {tr(`Page ${page} / ${meta.totalPages}`, `পৃষ্ঠা ${num(page)} / ${num(meta.totalPages)}`)}
                </span>
                <div className="hidden items-center gap-1.5 sm:flex">
                  {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold transition-all cursor-pointer ${
                        p === page
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)] shadow-xs'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {num(p)}
                    </button>
                  ))}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                >
                  {tr('Next', 'পরবর্তী')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BrowseListingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1260px] px-4 py-12">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <ListingCardSkeleton key={i} />
            ))}
          </div>
        </div>
      }
    >
      <BrowseListingsContent />
    </Suspense>
  );
}
