'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Quote, Star, X } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatNumberLocale, toBanglaDigits } from '@/lib/i18n';
import { apiFetch } from '@/lib/api';
import { VerifiedAvatarMark } from '@/components/shared/VerifiedBadge';
import type { Review } from '@/types';

const PAGE_SIZE = 3;
const AUTO_SLIDE_MS = 4500;

const slideVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction > 0 ? 52 : -52,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction > 0 ? -52 : 52,
  }),
};

function ReviewerAvatar({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className="h-9 w-9 shrink-0 rounded-full border border-[#0D4B3F]/20 bg-[var(--band)] object-cover ring-2 ring-[#E6F2EE] dark:border-white/20 dark:ring-white/10"
      />
    );
  }
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-xs font-extrabold text-[var(--brand-text)]">
      {(name || 'B').slice(0, 2).toUpperCase()}
    </div>
  );
}

function ReviewCard({
  rev,
  lang,
  verifiedPurchaseLabel,
  compact = true,
  mobileCard = false,
  onCloseModal,
}: {
  rev: Review;
  lang: 'en' | 'bn';
  verifiedPurchaseLabel: string;
  compact?: boolean;
  mobileCard?: boolean;
  onCloseModal?: () => void;
}) {
  const reviewerName = rev.reviewerId?.name || 'Verified Buyer';
  const reviewerId = rev.reviewerId?._id;
  const isNidVerified = Boolean(rev.reviewerId?.isIdentityVerified);
  const listingTitle = rev.listingId?.title;
  const listingId = rev.listingId?._id;
  const formattedDate = rev.createdAt
    ? new Date(rev.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <div
      className={`relative flex h-full flex-col justify-between rounded-[22px] border border-[#0D4B3F]/20 bg-gradient-to-t from-[#EDF7F3] via-white to-white shadow-[0_10px_28px_-10px_rgba(13,75,63,0.18),0_2px_6px_rgba(13,75,63,0.07)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0D4B3F]/45 hover:shadow-[0_16px_34px_-10px_rgba(13,75,63,0.25)] dark:border-white/16 dark:from-[#163129] dark:via-[#12221D] dark:to-[#12221D] dark:hover:border-[#32C2A2]/50 ${
        mobileCard ? 'gap-3 p-4' : 'gap-3 p-5 sm:p-6'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 text-[var(--honey)]">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star
                key={idx}
                className={`h-3.5 w-3.5 ${
                  idx < rev.rating ? 'fill-current' : 'text-[#0D4B3F]/20 dark:text-white/20'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {!compact && formattedDate && (
              <span className="text-[10.5px] font-medium text-[var(--subtle)]">{formattedDate}</span>
            )}
            <span className="font-price rounded-full border border-[#F2B142]/55 bg-[#FFF6E0] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#6B4300] tabular-nums dark:border-[#F2B142]/35 dark:bg-[#312510] dark:text-[#F6CA70]">
              {lang === 'bn'
                ? `${formatNumberLocale(rev.rating, lang)}.০ / ৫`
                : `${rev.rating}.0 / 5`}
            </span>
          </div>
        </div>
        {mobileCard && (
          <Quote className="mt-2.5 h-4 w-4 text-[var(--brand-text)]/45" aria-hidden="true" />
        )}
        <p
          className={`font-medium text-[#102521] dark:text-[#EEF4F2] ${
            mobileCard
              ? 'mt-1.5 min-h-[66px] line-clamp-3 text-[13px] leading-[1.58]'
              : `mt-3 text-[13.5px] leading-[1.65] ${compact ? 'line-clamp-4' : ''}`
          }`}
        >
          &ldquo;{rev.comment}&rdquo;
        </p>
      </div>

      <div className="flex items-center justify-between gap-2.5 border-t border-[#0D4B3F]/14 pt-3 dark:border-white/12">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="relative shrink-0">
            <ReviewerAvatar name={reviewerName} src={rev.reviewerId?.profileImage} />
            {isNidVerified && (
              <VerifiedAvatarMark size="sm" className="absolute -bottom-0.5 -right-0.5" />
            )}
          </div>
          <div className="min-w-0">
            {reviewerId ? (
              <Link
                href={`/users/${reviewerId}`}
                onClick={onCloseModal}
                className="block truncate text-[13px] font-bold text-[var(--ink)] hover:text-[var(--brand-text)]"
              >
                {reviewerName}
              </Link>
            ) : (
              <div className="truncate text-[13px] font-bold text-[var(--ink)]">{reviewerName}</div>
            )}
            <div className="truncate text-[11px] font-semibold text-[var(--brand-text)]">
              ✓ {verifiedPurchaseLabel}
            </div>
          </div>
        </div>

        {listingTitle && listingId ? (
          <Link
            href={`/listings/${listingId}`}
            onClick={onCloseModal}
            className={`${
              mobileCard ? 'inline-block max-w-[116px]' : 'hidden max-w-[155px] sm:inline-block'
            } shrink-0 truncate rounded-full border border-[#0D4B3F]/16 bg-[#E6F2EE] px-2.5 py-1 text-[10px] font-bold text-[#0D4B3F] transition-colors hover:bg-[#0D4B3F] hover:text-white dark:border-white/14 dark:bg-[#193A31] dark:text-[#A9E8D7] sm:text-[10.5px]`}
            title={listingTitle}
          >
            {listingTitle}
          </Link>
        ) : listingTitle ? (
          <span
            className={`${
              mobileCard ? 'inline-block max-w-[116px]' : 'hidden max-w-[155px] sm:inline-block'
            } shrink-0 truncate rounded-full border border-[#0D4B3F]/16 bg-[#E6F2EE] px-2.5 py-1 text-[10px] font-bold text-[#0D4B3F] dark:border-white/14 dark:bg-[#193A31] dark:text-[#A9E8D7] sm:text-[10.5px]`}
          >
            {listingTitle}
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function CommunityReviews({
  reviews,
  totalCount,
  avgRating,
}: {
  reviews: Review[];
  totalCount: number;
  avgRating: number;
}) {
  const { lang, t, tr } = useLanguage();
  const shouldReduceMotion = useReducedMotion();
  const [page, setPage] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [allOpen, setAllOpen] = useState(false);
  const [modalReviews, setModalReviews] = useState<Review[] | null>(null);
  const [modalMeta, setModalMeta] = useState<{ total: number; avgRating: number } | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [ratingFilter, setRatingFilter] = useState<number | 'all'>('all');
  const [mobileIdx, setMobileIdx] = useState(0);
  const [mobilePaused, setMobilePaused] = useState(false);
  const mobileTrackRef = useRef<HTMLDivElement>(null);

  const totalPages = Math.max(1, Math.ceil(reviews.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = reviews.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const displayTotal = Math.max(totalCount, reviews.length);
  const displayAvg = avgRating > 0 ? avgRating : 5;
  const mobileMaxDots = Math.min(reviews.length, 6);

  const scrollMobileTo = (targetIdx: number) => {
    const track = mobileTrackRef.current;
    if (!track || reviews.length === 0) return;
    const normalized = (targetIdx + reviews.length) % reviews.length;
    const slideEl = track.children[normalized] as HTMLElement | undefined;
    if (slideEl) {
      const centeredLeft = Math.max(
        0,
        slideEl.offsetLeft - (track.clientWidth - slideEl.offsetWidth) / 2,
      );
      track.scrollTo({ left: centeredLeft, behavior: 'smooth' });
      setMobileIdx(normalized);
    }
  };

  useEffect(() => {
    if (shouldReduceMotion || reviews.length <= 1 || mobilePaused || allOpen) return;
    const timer = window.setTimeout(() => {
      if (typeof window !== 'undefined' && window.innerWidth >= 768) return;
      scrollMobileTo(mobileIdx + 1);
    }, AUTO_SLIDE_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileIdx, reviews.length, mobilePaused, allOpen, shouldReduceMotion]);

  const handleMobileScroll = () => {
    const track = mobileTrackRef.current;
    if (!track || reviews.length === 0) return;
    const center = track.scrollLeft + track.clientWidth / 2;
    let closest = 0;
    let minDist = Number.POSITIVE_INFINITY;
    Array.from(track.children).forEach((child, idx) => {
      const el = child as HTMLElement;
      const elCenter = el.offsetLeft + el.offsetWidth / 2;
      const dist = Math.abs(elCenter - center);
      if (dist < minDist) {
        minDist = dist;
        closest = idx;
      }
    });
    if (closest !== mobileIdx) setMobileIdx(closest);
  };

  const goToPage = (nextIndex: number, dir?: number) => {
    const normalized = (nextIndex + totalPages) % totalPages;
    if (normalized === safePage) return;
    setDirection(dir ?? (normalized > safePage ? 1 : -1));
    setPage(normalized);
  };

  useEffect(() => {
    if (shouldReduceMotion || totalPages <= 1 || isPaused || allOpen) return;
    const timer = window.setTimeout(() => {
      setDirection(1);
      setPage((p) => (p + 1) % totalPages);
    }, AUTO_SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [safePage, totalPages, isPaused, allOpen, shouldReduceMotion]);

  const activeList = modalReviews ?? reviews;
  const filteredModalReviews = useMemo(() => {
    if (ratingFilter === 'all') return activeList;
    if (ratingFilter === 3) return activeList.filter((r) => r.rating <= 3);
    return activeList.filter((r) => r.rating === ratingFilter);
  }, [activeList, ratingFilter]);

  const hasLowerRatings = useMemo(
    () => activeList.some((r) => r.rating <= 3),
    [activeList],
  );

  useEffect(() => {
    if (!allOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAllOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [allOpen]);

  const handleOpenAll = async () => {
    setAllOpen(true);
    if (modalReviews !== null) return;
    setModalLoading(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: Review[];
        meta?: { total: number; avgRating: number };
      }>('/reviews/testimonials?all=true&limit=50');
      setModalReviews(res.data || reviews);
      if (res.meta) setModalMeta(res.meta);
    } catch {
      setModalReviews(reviews);
    } finally {
      setModalLoading(false);
    }
  };

  if (reviews.length === 0) return null;

  return (
    <>
      <div
        className="mb-10"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 md:mb-6 md:gap-4">
          <div>
            <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
              {t('commKicker')}
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <h2 className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-[30px]">
                {t('commTitle')}
              </h2>
              <span className="font-price inline-flex items-center gap-1.5 rounded-full border border-[#0D4B3F]/20 bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink)] shadow-[0_4px_12px_rgba(13,75,63,0.09)] tabular-nums dark:border-white/16 sm:px-3 sm:py-1 sm:text-[11.5px]">
                <Star className="h-3.5 w-3.5 fill-[var(--honey)] text-[var(--honey)]" />
                {lang === 'bn'
                  ? `${toBanglaDigits(displayAvg.toFixed(1))} · ${formatNumberLocale(displayTotal, lang)}টি রিভিউ`
                  : `${displayAvg.toFixed(1)} · ${displayTotal} reviews`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {totalPages > 1 && (
              <div className="hidden items-center gap-1 rounded-full border border-[#0D4B3F]/20 bg-[var(--surface)] p-1 shadow-[0_4px_12px_rgba(13,75,63,0.09)] dark:border-white/16 md:inline-flex">
                <button
                  type="button"
                  onClick={() => goToPage(safePage - 1, -1)}
                  aria-label={tr('Previous reviews', 'আগের রিভিউ')}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--band)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-price min-w-[42px] text-center text-[11.5px] font-bold text-[var(--ink)] tabular-nums">
                  {lang === 'bn'
                    ? `${formatNumberLocale(safePage + 1, lang)} / ${formatNumberLocale(totalPages, lang)}`
                    : `${safePage + 1} / ${totalPages}`}
                </span>
                <button
                  type="button"
                  onClick={() => goToPage(safePage + 1, 1)}
                  aria-label={tr('Next reviews', 'পরের রিভিউ')}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--band)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenAll}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#0D4B3F]/22 bg-[var(--surface)] px-3.5 text-[11.5px] font-bold text-[var(--brand-text)] shadow-[0_4px_12px_rgba(13,75,63,0.09)] transition-all hover:border-[#0D4B3F] hover:bg-[#0D4B3F] hover:text-white dark:border-white/18 dark:hover:bg-[#32C2A2] dark:hover:text-[#06211B] cursor-pointer sm:h-10 sm:px-4 sm:text-[12.5px]"
            >
              {lang === 'bn'
                ? `সব রিভিউ (${formatNumberLocale(displayTotal, lang)})`
                : `View all (${displayTotal})`}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile: Sleek Single-Row Swipeable Peek Carousel (replaces tall 3-row stack) */}
        <div
          className="md:hidden"
          onTouchStart={() => setMobilePaused(true)}
          onTouchEnd={() => setTimeout(() => setMobilePaused(false), 1800)}
        >
          <div
            ref={mobileTrackRef}
            onScroll={handleMobileScroll}
            className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 pt-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {reviews.map((rev) => (
              <div
                key={`mob-${rev._id}`}
                className="w-[87%] shrink-0 snap-center first:snap-start last:snap-end"
              >
                <ReviewCard
                  rev={rev}
                  lang={lang}
                  verifiedPurchaseLabel={t('verifiedPurchase')}
                  mobileCard
                />
              </div>
            ))}
          </div>

          {reviews.length > 1 && (
            <div className="mt-2.5 flex items-center justify-between px-0.5">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: mobileMaxDots }).map((_, idx) => {
                  const activeDot = mobileIdx % mobileMaxDots;
                  const isActive = idx === activeDot;
                  return (
                    <button
                      key={`mdot-${idx}`}
                      type="button"
                      onClick={() => scrollMobileTo(idx)}
                      aria-label={tr(`Go to review ${idx + 1}`, `রিভিউ ${idx + 1}`)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive ? 'w-6 bg-[var(--brand)]' : 'w-1.5 bg-[#0D4B3F]/25 dark:bg-white/25'
                      }`}
                    />
                  );
                })}
              </div>
              <span className="font-price text-[10.5px] font-bold text-[var(--muted)] tabular-nums">
                {lang === 'bn'
                  ? `${formatNumberLocale(mobileIdx + 1, lang)} / ${formatNumberLocale(reviews.length, lang)}`
                  : `${mobileIdx + 1} / ${reviews.length}`}
              </span>
            </div>
          )}
        </div>

        {/* Desktop (md+): Untouched 3-Column Auto-Sliding Grid */}
        <div className="-mx-1 -my-2 hidden overflow-hidden px-1 py-2 md:block">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={safePage}
              custom={direction}
              variants={shouldReduceMotion ? undefined : slideVariants}
              initial={shouldReduceMotion ? false : 'enter'}
              animate="center"
              exit={shouldReduceMotion ? undefined : 'exit'}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className={`grid grid-cols-1 gap-4 ${
                visible.length === 2
                  ? 'md:grid-cols-2'
                  : visible.length === 1
                    ? 'max-w-2xl'
                    : 'md:grid-cols-3'
              }`}
            >
              {visible.map((rev) => (
                <ReviewCard
                  key={rev._id}
                  rev={rev}
                  lang={lang}
                  verifiedPurchaseLabel={t('verifiedPurchase')}
                />
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 hidden items-center justify-center gap-1.5 md:flex">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const isActive = idx === safePage;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToPage(idx)}
                  aria-label={tr(`Go to review page ${idx + 1}`, `রিভিউ পেজ ${idx + 1}`)}
                  className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'w-9 bg-[#0D4B3F]/28 dark:bg-white/25'
                      : 'w-1.5 bg-[#0D4B3F]/24 hover:bg-[#0D4B3F]/50 dark:bg-white/24'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      key={`bar-${safePage}-${isPaused || allOpen ? 'p' : 'r'}`}
                      initial={{ scaleX: shouldReduceMotion || isPaused || allOpen ? 1 : 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration:
                          shouldReduceMotion || isPaused || allOpen
                            ? 0.2
                            : AUTO_SLIDE_MS / 1000,
                        ease: 'linear',
                      }}
                      style={{ transformOrigin: 'left center' }}
                      className={`absolute inset-0 rounded-full bg-[var(--brand)] ${
                        isPaused && !allOpen ? 'opacity-60' : 'opacity-100'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Full Community Reviews Modal */}
      <AnimatePresence>
        {allOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setAllOpen(false)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#06110E]/65 p-3 backdrop-blur-sm sm:p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={t('commTitle')}
              className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-[26px] border border-[var(--border)] bg-[var(--bg)] shadow-[var(--shadow-frame)]"
            >
              {/* Modal Header */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] bg-[var(--surface)] px-5 py-4 sm:px-6">
                <div>
                  <h3 className="font-display text-lg font-extrabold tracking-[-0.02em] text-[var(--ink)] sm:text-xl">
                    {t('commTitle')}
                  </h3>
                  <p className="font-price mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] tabular-nums">
                    <Star className="h-3.5 w-3.5 fill-[var(--honey)] text-[var(--honey)]" />
                    {lang === 'bn'
                      ? `${toBanglaDigits((modalMeta?.avgRating ?? displayAvg).toFixed(1))} / ৫ · ${formatNumberLocale(modalMeta?.total ?? displayTotal, lang)}টি ভেরিফায়েড অর্ডার রিভিউ`
                      : `${(modalMeta?.avgRating ?? displayAvg).toFixed(1)} / 5 average · ${modalMeta?.total ?? displayTotal} verified order reviews`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] p-0.5">
                    {(
                      [
                        { key: 'all', label: tr('All', 'সব') },
                        { key: 5, label: lang === 'bn' ? '৫ ★' : '5 ★' },
                        { key: 4, label: lang === 'bn' ? '৪ ★' : '4 ★' },
                        ...(hasLowerRatings
                          ? [{ key: 3, label: lang === 'bn' ? '১–৩ ★' : '1–3 ★' }]
                          : []),
                      ] as { key: number | 'all'; label: string }[]
                    ).map((chip) => (
                      <button
                        key={String(chip.key)}
                        type="button"
                        onClick={() => setRatingFilter(chip.key)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                          ratingFilter === chip.key
                            ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                            : 'text-[var(--muted)] hover:text-[var(--ink)]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setAllOpen(false)}
                    aria-label={tr('Close reviews', 'বন্ধ করুন')}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] text-[var(--muted)] transition-colors hover:border-[var(--brand)]/30 hover:text-[var(--ink)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Grid */}
              <div className="thin-scroll flex-1 overflow-y-auto p-4 sm:p-6">
                {modalLoading ? (
                  <div className="py-12 text-center text-xs font-semibold text-[var(--muted)]">
                    {tr('Loading community reviews...', 'রিভিউ লোড হচ্ছে...')}
                  </div>
                ) : filteredModalReviews.length === 0 ? (
                  <div className="rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
                    {tr('No reviews match this rating filter.', 'এই রেটিং ফিল্টারে কোনো রিভিউ পাওয়া যায়নি।')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                    {filteredModalReviews.map((rev) => (
                      <ReviewCard
                        key={rev._id}
                        rev={rev}
                        lang={lang}
                        verifiedPurchaseLabel={t('verifiedPurchase')}
                        compact={false}
                        onCloseModal={() => setAllOpen(false)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
