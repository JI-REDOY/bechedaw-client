'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatDateLocale, toBanglaDigits } from '@/lib/i18n';
import type { Order, Review } from '@/types';

const REVIEWS_PER_PAGE = 6;

export default function UserReviewsPage() {
  const { lang, tr } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [reviews, setReviews] = useState<Review[]>([]);
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<{ success: boolean; data: Review[] }>('/reviews/my').catch(() => ({ data: [] })),
      apiFetch<{ success: boolean; data: Order[] }>('/orders/my-purchases').catch(() => ({
        data: [],
      })),
    ])
      .then(([revRes, ordRes]) => {
        setReviews(revRes.data || []);
        setPendingOrders(
          (ordRes.data || []).filter((o) => o.status === 'delivered' && !o.hasReviewed),
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const totalPages = Math.max(1, Math.ceil(reviews.length / REVIEWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const visibleReviews = reviews.slice(
    (safePage - 1) * REVIEWS_PER_PAGE,
    safePage * REVIEWS_PER_PAGE,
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
      title={tr('My Reviews', 'আমার রিভিউ')}
      subtitle={tr(
        'Only delivered orders can be reviewed (1 review per order)',
        'শুধুমাত্র ডেলিভার্ড অর্ডারে ১টি করে রিভিউ দেওয়া যায়',
      )}
      actions={
        !loading && reviews.length > 0 ? (
          <div className="hidden items-center gap-2 sm:flex">
            <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#F2B142]/50 bg-[#FFF6E0] px-2.5 text-[10.5px] font-extrabold text-[#6B4300] tabular-nums dark:border-[#F2B142]/35 dark:bg-[#312510] dark:text-[#F6CA70]">
              <Star className="h-3 w-3 fill-[#F2B142] text-[#F2B142]" />
              {num(reviews.length)} {tr(reviews.length === 1 ? 'review' : 'reviews', 'টি রিভিউ')}
            </span>
            {renderPagination()}
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4 lg:h-[calc(100dvh-104px)] lg:min-h-[500px]">
        {pendingOrders.length > 0 && (
          <div className="shrink-0 rounded-2xl border border-[#0D4B3F]/20 bg-[#E6F2EE]/80 p-4 dark:border-[#32C2A2]/25 dark:bg-[#132E27]/80">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#0D4B3F] dark:text-[#5CE0C1]">
              {tr(
                `Delivered Orders Ready for Review (${pendingOrders.length})`,
                `রিভিউর জন্য প্রস্তুত অর্ডার (${num(pendingOrders.length)})`,
              )}
            </h2>
            <div className="thin-scroll mt-2.5 grid max-h-[140px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {pendingOrders.map((o) => (
                <div
                  key={o._id}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-[#0D4B3F]/12 bg-[var(--surface)] px-3.5 py-2.5 shadow-sm dark:border-white/10"
                >
                  <div className="min-w-0 truncate text-xs font-bold text-[var(--ink)] sm:text-sm">
                    {o.listingSnapshot?.title}
                  </div>
                  <Link href={`/dashboard/user/orders/${o._id}#review`} className="shrink-0">
                    <Button size="sm">
                      <Star className="h-3.5 w-3.5" /> {tr('Review', 'রিভিউ')}
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex min-h-0 flex-1 flex-col rounded-[22px] border border-[#0D4B3F]/16 bg-[var(--surface)] p-4 shadow-[0_8px_24px_-12px_rgba(13,75,63,0.14)] dark:border-white/12 sm:p-5">
          <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[var(--ink)] sm:text-base">
              {tr(`Submitted Reviews (${reviews.length})`, `প্রদত্ত রিভিউ (${num(reviews.length)})`)}
            </h2>
            <div className="sm:hidden">{renderPagination()}</div>
          </div>

          {loading ? (
            <p className="py-6 text-sm text-[var(--muted)]">
              {tr('Loading reviews...', 'রিভিউ লোড হচ্ছে...')}
            </p>
          ) : reviews.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#0D4B3F]/20 bg-[var(--surface-soft)] px-6 py-12 text-center dark:border-white/12">
              <Star className="h-8 w-8 text-[#F2B142]/70" />
              <p className="mt-2 text-sm font-semibold text-[var(--muted)]">
                {tr("You haven't submitted any reviews yet.", 'আপনি এখনো কোনো রিভিউ দেননি।')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:min-h-0 lg:flex-1 lg:auto-rows-fr lg:grid-rows-3">
              {visibleReviews.map((r) => (
                <div
                  key={r._id}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-[#0D4B3F]/16 bg-gradient-to-t from-[#EDF7F3] via-white to-white p-4 shadow-[0_4px_14px_-8px_rgba(13,75,63,0.12)] dark:border-white/14 dark:from-[#163129] dark:via-[#12221D] dark:to-[#12221D]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      {r.listingId?._id ? (
                        <Link
                          href={`/listings/${r.listingId._id}`}
                          className="line-clamp-1 text-sm font-bold text-[#102521] hover:text-[#136656] dark:text-white dark:hover:text-[#46D2B2]"
                        >
                          {r.listingId?.title || tr('Purchased Item', 'কেনা পণ্য')}
                        </Link>
                      ) : (
                        <div className="line-clamp-1 text-sm font-bold text-[#102521] dark:text-white">
                          {r.listingId?.title || tr('Purchased Item', 'কেনা পণ্য')}
                        </div>
                      )}
                      <div className="flex shrink-0 items-center gap-1.5">
                        <div className="flex items-center gap-0.5 text-[#F2B142]">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${
                                i < r.rating ? 'fill-current' : 'opacity-25'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="font-price rounded-full border border-[#F2B142]/55 bg-[#FFF6E0] px-2 py-[1px] text-[10px] font-extrabold text-[#6B4300] tabular-nums dark:border-[#F2B142]/35 dark:bg-[#312510] dark:text-[#F6CA70]">
                          {lang === 'bn'
                            ? `${num(r.rating)}.০/৫`
                            : `${r.rating}.0/5`}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#2C423B] dark:text-[#D5ECE6]">
                      &ldquo;{r.comment}&rdquo;
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#0D4B3F]/10 pt-2 text-[11px] font-medium text-[#5A6D67] dark:border-white/10 dark:text-[#9DB4AB]">
                    <span className="truncate">
                      {tr('Seller', 'সেলার')}:{' '}
                      <strong className="font-bold text-[#0D4B3F] dark:text-[#5CE0C1]">
                        {r.sellerId?.businessName || r.sellerId?.name || 'Seller'}
                      </strong>
                    </span>
                    <span className="shrink-0">{formatDateLocale(r.createdAt, lang)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
