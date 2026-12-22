'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits, translateCategory } from '@/lib/i18n';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import type { Category, Listing, PaginatedResponse } from '@/types';

const CARDS_PER_PAGE = 8;

export default function CategoryDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { lang, tr } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));

  const [category, setCategory] = useState<Category | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setPage(1);
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    Promise.all([
      apiFetch<{ success: boolean; data: Category }>(`/categories/${slug}`).catch(() => ({
        data: null,
      })),
      apiFetch<PaginatedResponse<Listing>>(
        `/listings?category=${slug}&page=${page}&limit=${CARDS_PER_PAGE}`,
      ).catch(() => ({
        data: [],
        meta: { total: 0, page: 1, limit: CARDS_PER_PAGE, totalPages: 1 },
      })),
    ])
      .then(([catRes, listRes]) => {
        if (!active) return;
        setCategory(catRes.data);
        setListings(listRes.data || []);
        setTotal(listRes.meta?.total ?? (listRes.data || []).length);
        setTotalPages(Math.max(1, listRes.meta?.totalPages ?? 1));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, page]);

  const displayName = translateCategory(
    category?.name || String(slug || '').replace(/-/g, ' '),
    lang,
  );

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="inline-flex shrink-0 items-center gap-1 rounded-full border-[1.5px] border-[#C4D6CE] bg-white p-0.5 shadow-[0_2px_8px_rgba(13,75,63,0.06)] dark:border-[#2C5349] dark:bg-[var(--surface)]">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          aria-label={tr('Previous page', 'আগের পাতা')}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#102521] transition hover:bg-[#E6F2EE] hover:text-[#0D4B3F] disabled:cursor-not-allowed disabled:opacity-35 dark:text-[var(--ink)] dark:hover:bg-[var(--brand-soft)]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {Array.from({ length: totalPages }).map((_, idx) => {
          const p = idx + 1;
          const isCur = p === page;
          return (
            <button
              key={p}
              type="button"
              onClick={() => setPage(p)}
              className={`font-price flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold tabular-nums transition ${
                isCur
                  ? 'bg-[#0D4B3F] text-white dark:bg-[var(--brand)] dark:text-[var(--brand-ink)]'
                  : 'text-[#5A7168] hover:bg-[#E6F2EE] hover:text-[#0D4B3F] dark:text-[var(--muted)]'
              }`}
            >
              {num(p)}
            </button>
          );
        })}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          aria-label={tr('Next page', 'পরের পাতা')}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#102521] transition hover:bg-[#E6F2EE] hover:text-[#0D4B3F] disabled:cursor-not-allowed disabled:opacity-35 dark:text-[var(--ink)] dark:hover:bg-[var(--brand-soft)]"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  return (
    <div className="site-aura-surface min-h-[calc(100vh-74px)] bg-[#F4F7F5] dark:bg-[var(--bg)]">
      <div className="mx-auto flex max-w-[1260px] flex-col px-4 py-4 sm:px-6 lg:h-[calc(100dvh-74px)] lg:min-h-[600px] lg:px-8 lg:py-3.5">
        {/* Compact Single-Row Header: All Categories + Department Info + Pagination */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#DFEAE5] bg-white px-3.5 py-2.5 shadow-[0_4px_16px_-10px_rgba(13,75,63,0.12)] dark:border-[var(--border)] dark:bg-[var(--surface)] sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3.5">
            <Link
              href="/categories"
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#C4D6CE] bg-[#F4F7F5] px-3 text-[11.5px] font-bold text-[#102521] transition hover:border-[#0D4B3F] hover:bg-[#0D4B3F] hover:text-white dark:border-[var(--border)] dark:bg-[var(--band)] dark:text-[var(--ink)] dark:hover:bg-[var(--brand)] dark:hover:text-[var(--brand-ink)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{tr('All Categories', 'সব ক্যাটাগরি')}</span>
              <span className="sm:hidden">{tr('Back', 'ফিরুন')}</span>
            </Link>

            <span className="hidden h-7 w-px shrink-0 bg-[#DFEAE5] dark:bg-[var(--border)] sm:block" />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <h1 className="font-display truncate text-[17px] font-extrabold leading-tight tracking-[-0.025em] text-[#102521] dark:text-[var(--ink)] sm:text-[21px]">
                  {displayName}
                </h1>
                <span className="hidden text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#136656] dark:text-[#46D2B2] md:inline">
                  {tr('Category Department', 'ক্যাটাগরি বিভাগ')}
                </span>
              </div>
              {category?.description && (
                <p className="mt-0.5 hidden truncate text-[11.5px] font-medium text-[#5A6D67] dark:text-[var(--muted)] sm:block">
                  {category.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#C6DBD2] bg-[#E6F2EE] px-2.5 text-[10.5px] font-extrabold text-[#0D4B3F] tabular-nums dark:border-[#2E594E] dark:bg-[var(--brand-soft)] dark:text-[var(--brand-text)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2AAD80]" />
              {num(total)} {tr(total === 1 ? 'item' : 'items', 'টি পণ্য')}
            </span>
            <div className="hidden sm:block">{renderPagination()}</div>
          </div>
        </div>

        {/* 8-Card (4×2) Single-Screen Grid */}
        <div className="mt-3.5 lg:min-h-0 lg:flex-1">
          {loading ? (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:h-full lg:grid-cols-4 lg:grid-rows-2">
              {Array.from({ length: CARDS_PER_PAGE }).map((_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-12 text-center shadow-[var(--shadow-card)]">
              <p className="font-bold text-[var(--ink)]">
                {tr('No approved listings in this category yet.', 'এই ক্যাটাগরিতে এখনো কোনো পণ্য নেই।')}
              </p>
              <Link href="/listings" className="mt-4 inline-block">
                <Button>{tr('Browse All Listings', 'সব লিস্টিং দেখুন')}</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:h-full lg:grid-cols-4 lg:grid-rows-2">
              {listings.map((item) => (
                <ListingCard key={item._id} listing={item} compact />
              ))}
            </div>
          )}
        </div>

        {/* Mobile Bottom Pagination */}
        {totalPages > 1 && (
          <div className="mt-5 flex justify-center sm:hidden">{renderPagination()}</div>
        )}
      </div>
    </div>
  );
}
