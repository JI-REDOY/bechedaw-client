'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/ui/Skeleton';
import { apiFetch } from '@/lib/api';
import type { Category, Listing, PaginatedResponse } from '@/types';

const CONDITIONS = [
  { value: 'new', label: 'New' },
  { value: 'like-new', label: 'Like New' },
  { value: 'used', label: 'Used' },
  { value: 'refurbished', label: 'Refurbished' },
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'popular', label: 'Most Popular (Views)' },
];

function BrowseListingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [selectedConditions, setSelectedConditions] = useState<string[]>(
    searchParams.get('condition') ? searchParams.get('condition')!.split(',') : [],
  );
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));

  const [categories, setCategories] = useState<Category[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 6, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);

  useEffect(() => {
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
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (category) qs.set('category', category);
      if (minPrice) qs.set('minPrice', minPrice);
      if (maxPrice) qs.set('maxPrice', maxPrice);
      if (selectedConditions.length > 0) qs.set('condition', selectedConditions.join(','));
      if (location.trim()) qs.set('location', location.trim());
      if (sort) qs.set('sort', sort);
      qs.set('page', String(page));
      qs.set('limit', '6');

      const res = await apiFetch<PaginatedResponse<Listing>>(`/listings?${qs.toString()}`);
      setListings(res.data || []);
      setMeta(res.meta || { total: 0, page: 1, limit: 6, totalPages: 1 });
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, [search, category, minPrice, maxPrice, selectedConditions, location, sort, page]);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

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
    setSort('newest');
    setPage(1);
    router.replace('/listings');
  };

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-3">
        <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--ink)]">
          <SlidersHorizontal className="h-4 w-4 text-[var(--brand-text)]" />
          Filters
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-text)] hover:underline cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      {/* Search */}
      <div>
        <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
          Keyword Search
        </label>
        <div className="relative mt-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Title or description..."
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] pl-9 pr-3 text-sm focus:border-[var(--brand)] focus:outline-none"
          />
        </div>
      </div>

      {/* Category */}
      <div>
        <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
          Category
        </label>
        <div className="mt-2 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setPage(1);
              setCategory('');
            }}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors cursor-pointer ${
              category === ''
                ? 'bg-[var(--brand-soft)] font-bold text-[var(--brand-text)]'
                : 'text-[var(--ink)] hover:bg-[var(--band)]'
            }`}
          >
            <span>All Categories</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => {
                setPage(1);
                setCategory(cat.slug);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors cursor-pointer ${
                category === cat.slug || category === cat._id
                  ? 'bg-[var(--brand-soft)] font-bold text-[var(--brand-text)]'
                  : 'text-[var(--ink)] hover:bg-[var(--band)]'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs text-[var(--muted)] tabular-nums">{cat.listingCount ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
          Price Range (BDT)
        </label>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            value={minPrice}
            onChange={(e) => {
              setPage(1);
              setMinPrice(e.target.value);
            }}
            placeholder="Min ৳"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm tabular-nums focus:border-[var(--brand)] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => {
              setPage(1);
              setMaxPrice(e.target.value);
            }}
            placeholder="Max ৳"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm tabular-nums focus:border-[var(--brand)] focus:outline-none"
          />
        </div>
      </div>

      {/* Condition */}
      <div>
        <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
          Condition
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {CONDITIONS.map((c) => {
            const active = selectedConditions.includes(c.value);
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => toggleCondition(c.value)}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                    : 'border-[var(--border)] bg-[var(--band)] text-[var(--muted)] hover:border-[var(--brand)]'
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Location */}
      <div>
        <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
          Location
        </label>
        <input
          type="text"
          list="bechedaw-locations"
          value={location}
          onChange={(e) => {
            setPage(1);
            setLocation(e.target.value);
          }}
          placeholder="e.g., Dhaka, Chattogram..."
          className="mt-2 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
        />
        <datalist id="bechedaw-locations">
          {locations.map((loc) => (
            <option key={loc} value={loc} />
          ))}
        </datalist>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--brand-text)]">
            Admin-Moderated Marketplace
          </div>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--ink)]">
            Browse Verified Listings
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)] tabular-nums">
            Showing {listings.length} of {meta.total} approved items
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileFilters(true)}
          >
            <Filter className="h-4 w-4" /> Filters
          </Button>
          <select
            value={sort}
            onChange={(e) => {
              setPage(1);
              setSort(e.target.value);
            }}
            aria-label="Sort listings"
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm font-semibold text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                Sort: {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
            {FilterPanel}
          </div>
        </aside>

        {/* Mobile Filter Modal */}
        {mobileFilters && (
          <div className="fixed inset-0 z-50 flex bg-black/40 lg:hidden">
            <div className="h-full w-80 max-w-[85vw] overflow-y-auto bg-[var(--surface)] p-5 shadow-2xl">
              <div className="mb-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setMobileFilters(false)}
                  className="rounded-lg p-1.5 hover:bg-[var(--band)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {FilterPanel}
              <Button className="mt-6 w-full" onClick={() => setMobileFilters(false)}>
                View Results ({meta.total})
              </Button>
            </div>
          </div>
        )}

        {/* Listings Grid + Pagination */}
        <div className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-5 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-14 text-center shadow-[var(--shadow-card)]">
              <p className="text-lg font-extrabold text-[var(--ink)]">No listings match your filters</p>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Try broadening your price range, clearing condition pills, or asking Bechedaw AI.
              </p>
              <Button className="mt-5" onClick={resetFilters}>
                Reset All Filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-5 xl:grid-cols-3">
                {listings.map((item) => (
                  <ListingCard key={item._id} listing={item} />
                ))}
              </div>

              {/* Backend Pagination */}
              {meta.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2 tabular-nums">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border text-sm font-bold transition-colors cursor-pointer ${
                        p === page
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--brand)]'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => Math.min(meta.totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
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
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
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
