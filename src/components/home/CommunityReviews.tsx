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
      className={`relative flex h-full flex-col justify-between border border-[#0D4B3F]/20 bg-gradient-to-t from-[#EDF7F3] via-white to-white shadow-[0_10px_28px_-10px_rgba(13,75,63,0.18),0_2px_6px_rgba(13,75,63,0.07)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0D4B3F]/45 hover:shadow-[0_16px_34px_-10px_rgba(13,75,63,0.25)] dark:border-white/16 dark:from-[#163129] dark:via-[#12221D] dark:to-[#12221D] dark:hover:border-[#32C2A2]/50 ${
        mobileCard ? 'gap-2 rounded-[15px] p-2.5' : 'gap-3 rounded-[22px] p-5 sm:p-6'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-0.5 text-[var(--honey)]">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star
                key={idx}
                className={`${mobileCard ? 'h-2.5 w-2.5' : 'h-3.5 w-3.5'} ${
                  idx < rev.rating ? 'fill-current' : 'text-[#0D4B3F]/20 dark:text-white/20'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            {!compact && formattedDate && (
              <span className="text-[10.5px] font-medium text-[var(--subtle)]">{formattedDate}</span>
            )}
            <span
              className={`font-price rounded-full border border-[#F2B142]/55 bg-[#FFF6E0] font-extrabold text-[#6B4300] tabular-nums dark:border-[#F2B142]/35 dark:bg-[#312510] dark:text-[#F6CA70] ${
                mobileCard ? 'px-1.5 py-[1px] text-[8.5px]' : 'px-2.5 py-0.5 text-[10.5px]'
              }`}
            >
              {lang === 'bn'
                ? `${formatNumberLocale(rev.rating, lang)}.০ / ৫`
                : `${rev.rating}.0 / 5`}
            </span>
          </div>
        </div>
        {mobileCard && (
          <Quote className="mt-1 h-2.5 w-2.5 text-[var(--brand-text)]/45" aria-hidden="true" />
        )}
        <p
          className={`font-medium text-[#102521] dark:text-[#EEF4F2] ${
            mobileCard
              ? 'mt-1 min-h-[34px] line-clamp-2 text-[10px] leading-[1.38]'
              : `mt-3 text-[13.5px] leading-[1.65] ${compact ? 'line-clamp-4' : ''}`
          }`}
        >
          &ldquo;{rev.comment}&rdquo;
        </p>
      </div>

      <div
        className={`flex items-center justify-between border-t border-[#0D4B3F]/14 dark:border-white/12 ${
          mobileCard ? 'gap-1.5 pt-2' : 'gap-2.5 pt-3'
        }`}
      >
        <div className={`flex min-w-0 items-center ${mobileCard ? 'gap-1.5' : 'gap-2.5'}`}>
          <div className={`relative shrink-0 ${mobileCard ? 'scale-75 origin-left -mr-2' : ''}`}>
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
                className={`block truncate font-bold text-[var(--ink)] hover:text-[var(--brand-text)] ${
                  mobileCard ? 'text-[10px] leading-tight' : 'text-[13px]'
                }`}
              >
                {reviewerName}
              </Link>
            ) : (
              <div
                className={`truncate font-bold text-[var(--ink)] ${
                  mobileCard ? 'text-[10px] leading-tight' : 'text-[13px]'
                }`}
              >
                {reviewerName}
              </div>
            )}
            <div
              className={`truncate font-semibold text-[var(--brand-text)] ${
                mobileCard ? 'text-[8.5px] leading-tight' : 'text-[11px]'
              }`}
            >
              ✓ {verifiedPurchaseLabel}
            </div>
          </div>
        </div>

        {listingTitle && listingId ? (
          <Link
            href={`/listings/${listingId}`}
            onClick={onCloseModal}
            className={`${
              mobileCard
                ? 'hidden max-w-[78px] px-1.5 py-[2px] text-[8px] min-[370px]:inline-block'
                : 'hidden max-w-[155px] px-2.5 py-1 text-[10.5px] sm:inline-block'
            } shrink-0 truncate rounded-full border border-[#0D4B3F]/16 bg-[#E6F2EE] font-bold text-[#0D4B3F] transition-colors hover:bg-[#0D4B3F] hover:text-white dark:border-white/14 dark:bg-[#193A31] dark:text-[#A9E8D7]`}
            title={listingTitle}
          >
            {listingTitle}
          </Link>
        ) : listingTitle ? (
          <span
            className={`${
              mobileCard
                ? 'hidden max-w-[78px] px-1.5 py-[2px] text-[8px] min-[370px]:inline-block'
                : 'hidden max-w-[155px] px-2.5 py-1 text-[10.5px] sm:inline-block'
            } shrink-0 truncate rounded-full border border-[#0D4B3F]/16 bg-[#E6F2EE] font-bold text-[#0D4B3F] dark:border-white/14 dark:bg-[#193A31] dark:text-[#A9E8D7]`}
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
  const touchStartXRef = useRef<number | null>(null);

  const totalPages = Math.max(1, Math.ceil(reviews.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visible = reviews.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const displayTotal = Math.max(totalCount, reviews.length);
  const displayAvg = avgRating > 0 ? avgRating : 5;
  const mobileMaxDots = Math.min(reviews.length, 5);
  const safeMobileIdx = reviews.length > 0 ? mobileIdx % reviews.length : 0;
  const activeMobileRev = reviews[safeMobileIdx];

  const stepMobile = (delta: number) => {
    if (reviews.length <= 1) return;
    setMobileIdx((cur) => (cur + delta + reviews.length) % reviews.length);
  };

  useEffect(() => {
    if (shouldReduceMotion || reviews.length <= 1 || mobilePaused || allOpen) return;
    const timer = window.setTimeout(() => {
      if (typeof window !== 'undefined' && window.innerWidth >= 768) return;
      setMobileIdx((cur) => (cur + 1) % reviews.length);
    }, AUTO_SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [mobileIdx, reviews.length, mobilePaused, allOpen, shouldReduceMotion]);

  const handleMobileTouchStart = (e: React.TouchEvent) => {
    setMobilePaused(true);
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleMobileTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    if (startX !== null && endX !== null) {
      const dx = endX - startX;
      if (Math.abs(dx) > 40) {
        stepMobile(dx < 0 ? 1 : -1);
      }
    }
    touchStartXRef.current = null;
    window.setTimeout(() => setMobilePaused(false), 2000);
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
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onFocusCapture={() => setIsPaused(true)}
        onBlurCapture={() => setIsPaused(false)}
      >
        {/* Desktop Header (md+) — unchanged */}
        <div className="mb-6 hidden flex-wrap items-end justify-between gap-4 md:flex">
          <div>
            <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#C2D9D0] bg-[#E6F2EE] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.11em] text-[#0D4B3F] dark:border-[#32C2A2]/25 dark:bg-[#19302A] dark:text-[#5CE0C1]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
              {t('commKicker')}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="font-display text-[31px] font-extrabold tracking-[-0.03em] text-[var(--ink)]">
                {lang === 'bn' ? (
                  t('commTitle')
                ) : (
                  <>
                    Trusted by real{' '}
                    <span className="font-serif font-semibold italic text-[#136656] dark:text-[#46D2B2]">
                      buyers &amp; sellers
                    </span>
                  </>
                )}
              </h2>
              <span className="font-price inline-flex items-center gap-1.5 rounded-full border border-[#0D4B3F]/20 bg-[var(--surface)] px-3 py-1 text-[11.5px] font-bold text-[var(--ink)] shadow-[0_4px_12px_rgba(13,75,63,0.09)] tabular-nums dark:border-white/16">
                <Star className="h-3.5 w-3.5 fill-[var(--honey)] text-[var(--honey)]" />
                {lang === 'bn'
                  ? `${toBanglaDigits(displayAvg.toFixed(1))} · ${formatNumberLocale(displayTotal, lang)}টি রিভিউ`
                  : `${displayAvg.toFixed(1)} · ${displayTotal} reviews`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {totalPages > 1 && (
              <div className="inline-flex items-center gap-1 rounded-full border border-[#0D4B3F]/20 bg-[var(--surface)] p-1 shadow-[0_4px_12px_rgba(13,75,63,0.09)] dark:border-white/16">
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
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#0D4B3F]/22 bg-[var(--surface)] px-4 text-[12.5px] font-bold text-[var(--brand-text)] shadow-[0_4px_12px_rgba(13,75,63,0.09)] transition-all hover:border-[#0D4B3F] hover:bg-[#0D4B3F] hover:text-white dark:border-white/18 dark:hover:bg-[#32C2A2] dark:hover:text-[#06211B] cursor-pointer"
            >
              {lang === 'bn'
                ? `সব রিভিউ (${formatNumberLocale(displayTotal, lang)})`
                : `View all (${displayTotal})`}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile: Editorial Scoreboard + Single Clean Claim-Ticket Spotlight Quote (ZERO sliced cards!) */}
        <div
          className="md:hidden"
          onTouchStart={handleMobileTouchStart}
          onTouchEnd={handleMobileTouchEnd}
        >
          {/* Tight 1-Row Editorial Header */}
          <div className="mb-3 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#136656] dark:text-[#5CE0C1]">
                {t('commKicker')}
              </div>
              <h2 className="font-display truncate text-[20px] font-extrabold leading-tight tracking-[-0.03em] text-[#102521] dark:text-white">
                {lang === 'bn' ? (
                  'আসল ক্রেতা ও সেলারদের মতামত'
                ) : (
                  <>
                    Real{' '}
                    <span className="font-serif font-semibold italic text-[#136656] dark:text-[#46D2B2]">
                      buyers &amp; sellers
                    </span>
                  </>
                )}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleOpenAll}
              className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border-[1.5px] border-[#B6CFC4] bg-white px-3 text-[11px] font-extrabold text-[#0D4B3F] shadow-xs dark:border-[#2D5549] dark:bg-[#14201D] dark:text-[#5CE0C1]"
            >
              {lang === 'bn'
                ? `সব ${formatNumberLocale(displayTotal, lang)}`
                : `All ${displayTotal}`}
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {/* Signature Deep-Forest Mini Scoreboard Banner */}
          <div className="mb-2.5 flex items-center justify-between gap-2 rounded-[18px] border border-[#32C2A2]/25 bg-[repeating-linear-gradient(-45deg,transparent_0_10px,rgba(255,255,255,0.025)_10px_11px),linear-gradient(155deg,#103A30_0%,#061F19_100%)] px-3.5 py-2.5 text-white shadow-[0_12px_26px_-14px_rgba(13,75,63,0.55)]">
            <div className="flex items-center gap-2.5">
              <span className="font-serif text-[30px] font-bold italic leading-none text-[#F6CA70] tabular-nums">
                {lang === 'bn' ? toBanglaDigits(displayAvg.toFixed(1)) : displayAvg.toFixed(1)}
              </span>
              <div>
                <div className="flex gap-0.5 text-[#F2B142]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3 w-3 fill-current" />
                  ))}
                </div>
                <div className="mt-0.5 text-[10px] font-semibold text-[#A9C4BC] tabular-nums">
                  {lang === 'bn'
                    ? `${formatNumberLocale(displayTotal, lang)}টি ভেরিফায়েড রিভিউ`
                    : `${displayTotal} verified reviews`}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1">
              <div className="flex -space-x-1.5">
                {reviews.slice(0, 3).map((r) => (
                  <div key={`mava-${r._id}`} className="h-6 w-6 overflow-hidden rounded-full border-[1.5px] border-[#0B2D25] bg-[#164A3E]">
                    {r.reviewerId?.profileImage ? (
                      <img src={r.reviewerId.profileImage} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[9px] font-extrabold text-[#F6CA70]">
                        {(r.reviewerId?.name || 'B').charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                ))}
              </div>
              <span className="text-[8.5px] font-extrabold uppercase tracking-[0.04em] text-[#5CE0C1]">
                ✓ {tr('Order-Verified', 'অর্ডার যাচাইকৃত')}
              </span>
            </div>
          </div>

          {/* Single Full-Width Claim-Ticket Quote Spotlight */}
          {activeMobileRev && (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`mob-spot-${activeMobileRev._id}`}
                initial={shouldReduceMotion ? false : { opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, x: -16 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden rounded-[20px] border border-[#96BFAF] bg-white shadow-[0_12px_26px_-16px_rgba(13,75,63,0.28)] dark:border-[#387260] dark:bg-[#13221E]"
              >
                <div className="bg-gradient-to-t from-[#EDF7F2] via-[#FAFDFB] to-white px-4 pb-3 pt-3.5 dark:from-[#1B4338] dark:via-[#142621] dark:to-[#13221E]">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <Quote className="h-4 w-4 text-[#136656]/55 dark:text-[#5CE0C1]/60" aria-hidden="true" />
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[9.5px] font-bold text-[#667E75] tabular-nums dark:text-[#8AA79D]">
                        {String(safeMobileIdx + 1).padStart(2, '0')} / {String(reviews.length).padStart(2, '0')}
                      </span>
                      <span className="font-price inline-flex items-center gap-0.5 rounded-full border border-[#F2B142]/55 bg-[#FFF5DD] px-2 py-0.5 text-[9.5px] font-extrabold text-[#6B4300] tabular-nums dark:border-[#F2B142]/35 dark:bg-[#312510] dark:text-[#F6CA70]">
                        <Star className="h-2.5 w-2.5 fill-current" />
                        {lang === 'bn'
                          ? `${formatNumberLocale(activeMobileRev.rating, lang)}.০`
                          : `${activeMobileRev.rating}.0`}
                      </span>
                    </div>
                  </div>
                  <p className="min-h-[46px] font-serif text-[14.5px] font-medium italic leading-[1.52] text-[#102521] line-clamp-3 dark:text-[#EEF6F3]">
                    &ldquo;{activeMobileRev.comment}&rdquo;
                  </p>
                </div>

                {/* Textured Sage Ticket Footer Strip */}
                <div className="flex items-center justify-between gap-2 border-t-[2px] border-t-white [border-top-style:dashed] bg-[repeating-linear-gradient(-45deg,transparent_0_8px,rgba(13,75,63,0.038)_8px_9px),linear-gradient(135deg,#D1EADF_0%,#B4DCCC_100%)] px-3.5 py-2.5 dark:border-t-white/26 dark:bg-[repeating-linear-gradient(-45deg,transparent_0_8px,rgba(255,255,255,0.04)_8px_9px),linear-gradient(135deg,#21594B_0%,#184237_100%)]">
                  <div className="flex min-w-0 items-center gap-2">
                    <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full border-2 border-white bg-[#0D4B3F] shadow-xs dark:border-[#184237]">
                      {activeMobileRev.reviewerId?.profileImage ? (
                        <img
                          src={activeMobileRev.reviewerId.profileImage}
                          alt={activeMobileRev.reviewerId?.name || 'Buyer'}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-[10px] font-extrabold text-white">
                          {(activeMobileRev.reviewerId?.name || 'B').slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[11.5px] font-extrabold leading-tight text-[#083B30] dark:text-[#EAFBF5]">
                        {activeMobileRev.reviewerId?.name || 'Verified Buyer'}
                      </div>
                      <div className="truncate text-[9.5px] font-bold leading-tight text-[#1E5B4C] dark:text-[#8ED9C3]">
                        ✓ {t('verifiedPurchase')}
                      </div>
                    </div>
                  </div>

                  {activeMobileRev.listingId?._id && activeMobileRev.listingId?.title && (
                    <Link
                      href={`/listings/${activeMobileRev.listingId._id}`}
                      className="max-w-[126px] shrink-0 truncate rounded-full bg-[#0D4B3F] px-2.5 py-1 text-[9.5px] font-bold text-white shadow-xs dark:bg-[#32C2A2] dark:text-[#06211B]"
                    >
                      {activeMobileRev.listingId.title} ↗
                    </Link>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          )}

          {/* Crisp Dots + Previous/Next Controls */}
          {reviews.length > 1 && (
            <div className="mt-2.5 flex items-center justify-between px-0.5">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: mobileMaxDots }).map((_, idx) => {
                  const activeDot = safeMobileIdx % mobileMaxDots;
                  const isActive = idx === activeDot;
                  return (
                    <button
                      key={`mdot-${idx}`}
                      type="button"
                      onClick={() => setMobileIdx(idx)}
                      aria-label={tr(`Go to review ${idx + 1}`, `রিভিউ ${idx + 1}`)}
                      className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-5 bg-[#0D4B3F] dark:bg-[#F2B142]'
                          : 'w-1.5 bg-[#0D4B3F]/22 dark:bg-white/22'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepMobile(-1)}
                  aria-label={tr('Previous review', 'আগের রিভিউ')}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#B6CFC4] bg-white text-[#0D4B3F] transition active:scale-95 dark:border-[#2D5549] dark:bg-[#14201D] dark:text-[#5CE0C1]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepMobile(1)}
                  aria-label={tr('Next review', 'পরের রিভিউ')}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-[1.5px] border-[#B6CFC4] bg-white text-[#0D4B3F] transition active:scale-95 dark:border-[#2D5549] dark:bg-[#14201D] dark:text-[#5CE0C1]"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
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
