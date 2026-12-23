'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ListingCard } from '@/components/listings/ListingCard';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits } from '@/lib/i18n';
import type { Listing } from '@/types';

const CARDS_PER_PAGE = 8;

export default function UserWishlistPage() {
  const { lang, tr } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [items, setItems] = useState<Listing[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Listing[] }>('/users/wishlist')
      .then((res) => setItems(res.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  const totalPages = Math.max(1, Math.ceil(items.length / CARDS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const visibleItems = items.slice(
    (safePage - 1) * CARDS_PER_PAGE,
    safePage * CARDS_PER_PAGE,
  );

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="inline-flex shrink-0 items-center gap-1 rounded-full border-[1.5px] border-[#C4D6CE] bg-white p-0.5 shadow-[0_2px_8px_rgba(13,75,63,0.06)] dark:border-[#2C5349] dark:bg-[var(--surface)]">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          aria-label={tr('Previous page', 'আগের পাতা')}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#102521] transition hover:bg-[#E6F2EE] hover:text-[#0D4B3F] disabled:cursor-not-allowed disabled:opacity-35 dark:text-[var(--ink)] dark:hover:bg-[var(--brand-soft)]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        {Array.from({ length: totalPages }).map((_, idx) => {
          const p = idx + 1;
          const isCur = p === safePage;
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
          disabled={safePage >= totalPages}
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
    <DashboardShell
      roleScope="user"
      title={tr('My Wishlist', 'আমার উইশলিস্ট')}
      subtitle={tr(
        'Saved listings — you automatically receive notifications when a seller drops the price',
        'সংরক্ষিত পণ্য — দাম কমলেই স্বয়ংক্রিয়ভাবে অ্যালার্ট পাবেন',
      )}
      actions={
        !loading && items.length > 0 ? (
          <div className="hidden items-center gap-2 sm:flex">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#C6DBD2] bg-[#E6F2EE] px-2.5 text-[10.5px] font-extrabold text-[#0D4B3F] tabular-nums dark:border-[#2E594E] dark:bg-[var(--brand-soft)] dark:text-[var(--brand-text)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2AAD80]" />
              {num(items.length)} {tr('saved', 'টি সেভ')}
            </span>
            {renderPagination()}
          </div>
        ) : undefined
      }
    >
      {loading ? (
        <div className="text-sm text-[var(--muted)]">{tr('Loading wishlist...', 'উইশলিস্ট লোড হচ্ছে...')}</div>
      ) : items.length === 0 ? (
        <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-12 text-center shadow-[var(--shadow-card)]">
          <Heart className="mx-auto h-10 w-10 text-[var(--subtle)]" />
          <h2 className="mt-3 text-base font-extrabold text-[var(--ink)]">
            {tr('No saved listings yet', 'এখনো কোনো পণ্য সেভ করেননি')}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {tr(
              'Tap the heart icon on any listing to save it and get price-drop alerts.',
              'যেকোনো পণ্যের হার্ট আইকনে ক্লিক করে সেভ করুন ও দাম কমার অ্যালার্ট পান।',
            )}
          </p>
          <Link href="/listings" className="mt-5 inline-block">
            <Button>{tr('Browse Listings', 'লিস্টিং দেখুন')}</Button>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col lg:h-[calc(100dvh-104px)] lg:min-h-[540px]">
          {/* Mobile saved count chip */}
          <div className="mb-2.5 flex items-center justify-between sm:hidden">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#C6DBD2] bg-[#E6F2EE] px-2.5 text-[10.5px] font-extrabold text-[#0D4B3F] tabular-nums dark:border-[#2E594E] dark:bg-[var(--brand-soft)] dark:text-[var(--brand-text)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2AAD80]" />
              {num(items.length)} {tr('saved', 'টি সেভ')}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:min-h-0 lg:flex-1 lg:grid-cols-4 lg:grid-rows-2">
            {visibleItems.map((item) => (
              <ListingCard
                key={item._id}
                listing={item}
                compact
                onWishlistChange={(id, saved) => {
                  if (!saved) {
                    setItems((prev) => prev.filter((x) => String(x._id) !== id));
                  }
                }}
              />
            ))}
          </div>

          {/* Mobile Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex justify-center sm:hidden">{renderPagination()}</div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
