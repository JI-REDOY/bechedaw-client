'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Heart, Star } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import {
  formatBDTLocale,
  toBanglaDigits,
  translateCondition,
  translateLocation,
} from '@/lib/i18n';
import type { Listing } from '@/types';

export function ListingCard({
  listing,
  compact = false,
  onWishlistChange,
}: {
  listing: Listing;
  compact?: boolean;
  onWishlistChange?: (listingId: string, saved: boolean) => void;
}) {
  const { user, updateWishlist } = useAuth();
  const { lang, tr } = useLanguage();
  const listingIdStr = String(listing._id);
  const initialSaved = Boolean(user?.wishlist?.some((id) => String(id) === listingIdStr));
  const [saved, setSaved] = useState(initialSaved);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    setSaved(Boolean(user?.wishlist?.some((id) => String(id) === listingIdStr)));
  }, [user?.wishlist, listingIdStr]);

  const coverImage =
    listing.images?.[0] ||
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80';
  const hasPriceDrop = Boolean(listing.previousPrice && listing.previousPrice > listing.price);
  const dropPercent =
    hasPriceDrop && listing.previousPrice
      ? Math.max(
          1,
          Math.min(
            99,
            Math.round(((listing.previousPrice - listing.price) / listing.previousPrice) * 100),
          ),
        )
      : 0;

  const condLabel = translateCondition(listing.condition, lang);
  const shortLoc = translateLocation(listing.location.split(',')[0]?.trim() || listing.location, lang);

  const hasRating =
    typeof listing.sellerRating === 'number' &&
    typeof listing.sellerReviewCount === 'number' &&
    listing.sellerReviewCount > 0;

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info(
        lang === 'bn'
          ? 'উইশলিস্টে সেভ করতে অনুগ্রহ করে লগইন করুন।'
          : 'Please log in to save listings to your wishlist.',
      );
      return;
    }
    if (toggling) return;
    const prevSaved = saved;
    const prevWishlist = user.wishlist ? user.wishlist.map(String) : [];
    const optimisticWishlist = prevSaved
      ? prevWishlist.filter((id) => id !== listingIdStr)
      : Array.from(new Set([...prevWishlist, listingIdStr]));
    setToggling(true);
    setSaved(!prevSaved);
    updateWishlist(optimisticWishlist);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { saved: boolean; wishlist?: string[] };
      }>(`/users/wishlist/${listingIdStr}`, { method: 'POST' });
      setSaved(res.data.saved);
      if (Array.isArray(res.data.wishlist)) {
        updateWishlist(res.data.wishlist.map(String));
      }
      onWishlistChange?.(listingIdStr, res.data.saved);
      toast.success(
        res.data.saved
          ? lang === 'bn'
            ? 'উইশলিস্টে যুক্ত হয়েছে'
            : 'Saved to wishlist'
          : lang === 'bn'
            ? 'উইশলিস্ট থেকে সরানো হয়েছে'
            : 'Removed from wishlist',
      );
    } catch {
      setSaved(prevSaved);
      updateWishlist(prevWishlist);
      toast.error(lang === 'bn' ? 'উইশলিস্ট আপডেট করা যায়নি' : 'Could not update wishlist');
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="ticket-card-shell relative h-full hover:-translate-y-1">
      <article className="group relative flex h-full flex-col">
        {/* Top White Half: Photo + Info (soft green seam gradient upward into white + perforated notches) */}
        <div
          className={`ticket-top-half relative z-[3] flex flex-1 flex-col rounded-t-[16px] border border-b-0 border-[#DFEAE5] dark:border-white/10 sm:rounded-t-[20px] ${
            compact ? 'ticket-half-compact min-h-0 p-2 pb-2 sm:p-2.5 sm:pb-2.5' : 'p-2 pb-2.5 sm:p-3 sm:pb-3.5'
          }`}
        >
          {/* Inset Rounded Image */}
          <Link
            href={`/listings/${listing._id}`}
            className={`relative block overflow-hidden rounded-[11px] bg-[#EEF3F0] dark:bg-[var(--surface-soft)] sm:rounded-[14px] ${
              compact
                ? 'aspect-[16/10] lg:aspect-auto lg:min-h-[104px] lg:flex-1'
                : 'aspect-[16/10.5]'
            }`}
          >
            <img
              src={coverImage}
              alt={listing.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />

            {/* Condition Pill */}
            <span className="absolute left-1.5 top-1.5 rounded-full bg-white/92 px-2 py-0.5 text-[9.5px] font-semibold leading-none text-[#102521] shadow-sm backdrop-blur-sm dark:bg-[#0D1A16]/85 dark:text-[#EEF4F2] sm:left-2.5 sm:top-2.5 sm:px-3 sm:py-1 sm:text-[11.5px]">
              {condLabel}
            </span>

            {/* Heart Wishlist Button */}
            <button
              type="button"
              onClick={handleWishlist}
              disabled={toggling}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-pressed={saved}
              className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/92 text-[#102521] shadow-sm backdrop-blur-sm transition hover:scale-105 hover:bg-white disabled:opacity-75 dark:bg-[#0D1A16]/85 dark:text-[#EEF4F2] sm:right-2.5 sm:top-2.5 sm:h-8 sm:w-8"
            >
              <Heart
                strokeWidth={1.8}
                className={`h-3 w-3 transition sm:h-4 sm:w-4 ${
                  saved ? 'fill-rose-500 text-rose-500' : ''
                }`}
              />
            </button>
          </Link>

          {/* Title, Meta & 1-Line Description */}
          <div className={`shrink-0 px-0.5 sm:px-1 ${compact ? 'pt-2 sm:pt-2.5' : 'pt-2 sm:pt-3.5'}`}>
            <Link href={`/listings/${listing._id}`}>
              <h3
                className={`font-display truncate font-bold leading-snug tracking-tight text-[#102521] transition-colors group-hover:text-[#136656] dark:text-white dark:group-hover:text-[#46D2B2] ${
                  compact ? 'text-[13px] sm:text-[16px]' : 'text-[13.5px] sm:text-[18px]'
                }`}
              >
                {listing.title}
              </h3>
            </Link>

            <div
              className={`mt-0.5 flex items-center gap-1 overflow-hidden whitespace-nowrap text-[#5A6D67] dark:text-[#A9C0B7] sm:mt-1 sm:gap-1.5 ${
                compact ? 'text-[10px] sm:text-[12px]' : 'text-[10.5px] sm:text-[13px]'
              }`}
            >
              <span className="truncate">{shortLoc}</span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden shrink-0 sm:inline">{condLabel}</span>
              {hasRating && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-[#102521] tabular-nums dark:text-white sm:gap-1">
                    <Star className="h-2.5 w-2.5 fill-[#F2B142] text-[#F2B142] sm:h-3.5 sm:w-3.5" />
                    {lang === 'bn'
                      ? toBanglaDigits((listing.sellerRating as number).toFixed(1))
                      : (listing.sellerRating as number).toFixed(1)}
                  </span>
                </>
              )}
            </div>

            {listing.description && (
              <p className="mt-1.5 hidden text-[12px] text-[#6E827A] dark:text-[#8DA79D] sm:line-clamp-1">
                {listing.description}
              </p>
            )}
          </div>
        </div>

        {/* Subtle torn-seam reveal tucked right behind the stub (shows Opening detail… on hover peek) */}
        <div
          aria-hidden="true"
          className={`ticket-portal-peek ${compact ? 'ticket-portal-peek-compact' : ''}`}
        >
          <span
            className={`font-display font-bold leading-none text-[#FCE096] ${
              lang === 'bn'
                ? 'text-[8px] tracking-normal sm:text-[8.5px]'
                : 'text-[7px] uppercase tracking-[0.09em] sm:text-[8px]'
            }`}
          >
            {tr('Opening detail…', 'বিস্তারিত খোলা হচ্ছে…')}
          </span>
        </div>

        {/* Bottom Theme-Matched Brand Emerald Ticket Stub (perforated top side notches) */}
        <div
          className={`ticket-bottom-stub relative z-[2] flex shrink-0 items-center justify-between gap-1.5 overflow-hidden rounded-b-[16px] border-t-[1.5px] border-dashed border-white/85 bg-gradient-to-r from-[#0D4B3F] to-[#136656] px-2.5 dark:from-[#0D2B25] dark:to-[#146455] sm:gap-2 sm:rounded-b-[20px] sm:border-t-[2px] sm:px-4 ${
            compact ? 'ticket-half-compact h-[54px] sm:h-[66px]' : 'h-[58px] sm:h-[76px]'
          }`}
        >
          <div className="min-w-0">
            <div
              className={`font-price truncate font-bold leading-tight text-white ${
                compact ? 'text-[13.5px] sm:text-[19px]' : 'text-[14.5px] sm:text-[21px]'
              }`}
            >
              {formatBDTLocale(listing.price, lang)}
            </div>
            <div className="mt-0.5 flex min-h-[14px] items-center gap-1 sm:min-h-[18px] sm:gap-1.5">
              {hasPriceDrop && listing.previousPrice && (
                <>
                  <span className="font-price truncate text-[9.5px] text-white/70 line-through sm:text-[12.5px]">
                    {formatBDTLocale(listing.previousPrice, lang)}
                  </span>
                  {dropPercent > 0 && (
                    <span className="shrink-0 rounded-full bg-[#F2B142] px-1.5 py-[1px] text-[8.5px] font-bold leading-none text-[#352203] tabular-nums sm:px-2 sm:py-0.5 sm:text-[11px]">
                      -{lang === 'bn' ? toBanglaDigits(dropPercent) : dropPercent}%
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          <Link
            href={`/listings/${listing._id}`}
            className={`ticket-open-btn group/btn relative z-10 inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white font-semibold text-[#0D4B3F] shadow-sm transition-all duration-200 hover:bg-[#F2B142] hover:text-[#352203] active:scale-95 sm:gap-1 ${
              compact
                ? 'px-2.5 py-1 text-[10.5px] sm:px-3.5 sm:py-1.5 sm:text-[12.5px]'
                : 'px-2.5 py-1 text-[11px] sm:px-4 sm:py-2 sm:text-[13.5px]'
            }`}
          >
            <span>{tr('Open', 'দেখুন')}</span>
            <ArrowUpRight className="h-3 w-3 transition-transform duration-200 group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5 sm:h-4 sm:w-4" />
          </Link>
        </div>
      </article>
    </div>
  );
}
