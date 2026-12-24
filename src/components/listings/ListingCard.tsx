'use client';

import React, { useEffect, useMemo, useState } from 'react';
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

const COND_DOT_CLASS: Record<string, string> = {
  new: 'bg-[#2AAD80]',
  'like-new': 'bg-[#136656] dark:bg-[#32C2A2]',
  refurbished: 'bg-[#D99012]',
  used: 'bg-[#5C7069] dark:bg-[#93ACA3]',
};

/** Deterministic micro-barcode bar widths derived from the real listing _id */
function getBarcodeWidths(id: string): number[] {
  const seed = id || '0000';
  const widths: number[] = [];
  for (let i = 0; i < 8; i += 1) {
    const code = seed.charCodeAt((seed.length - 1 - (i % seed.length))) || 48;
    widths.push((code + i) % 3 === 0 ? 2 : (code + i) % 5 === 0 ? 3 : 1);
  }
  return widths;
}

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
  const hoverImage = listing.images && listing.images.length > 1 ? listing.images[1] : null;
  const photoCount = listing.images?.length || 0;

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
  const condDot = COND_DOT_CLASS[listing.condition] || COND_DOT_CLASS.used;
  const shortLoc = translateLocation(listing.location.split(',')[0]?.trim() || listing.location, lang);

  const sellerObj =
    listing.sellerId && typeof listing.sellerId === 'object' ? listing.sellerId : null;
  const sellerDisplay =
    sellerObj?.businessName?.trim() || sellerObj?.name?.trim() || '';
  const sellerAvatar = sellerObj?.profileImage || '';
  const sellerInitial = (sellerDisplay || shortLoc || 'B').charAt(0).toUpperCase();

  const lotCode = listingIdStr.slice(-4).toUpperCase();
  const barcodeWidths = useMemo(() => getBarcodeWidths(listingIdStr), [listingIdStr]);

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
        {/* Top White Half: Photo + Seller Provenance + Info */}
        <div
          className={`ticket-top-half relative z-[3] flex flex-1 flex-col rounded-t-[16px] border border-b-0 border-[#B7D2C6] dark:border-white/14 sm:rounded-t-[20px] ${
            compact
              ? 'ticket-half-compact min-h-0 p-2 pb-2 sm:p-2.5 sm:pb-2.5'
              : 'p-2 pb-2.5 sm:p-2.5 sm:pb-3'
          }`}
        >
            {/* Inset Rounded Image (with secondary photo crossfade + diagonal foil glare on hover) */}
          <Link
            href={`/listings/${listing._id}`}
            className={`ticket-photo-glare relative block overflow-hidden rounded-[11px] bg-[#EEF3F0] dark:bg-[var(--surface-soft)] sm:rounded-[14px] ${
              compact
                ? 'aspect-[16/10] lg:aspect-auto lg:min-h-[100px] lg:flex-1'
                : 'aspect-[16/10.5]'
            }`}
          >
            <img
              src={coverImage}
              alt={listing.title}
              className={`h-full w-full object-cover transition-all duration-500 ${
                hoverImage ? 'group-hover:scale-105 group-hover:opacity-0' : 'group-hover:scale-105'
              }`}
            />
            {hoverImage && (
              <img
                src={hoverImage}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-0 transition-all duration-500 group-hover:scale-100 group-hover:opacity-100"
              />
            )}

            {/* Color-Coded Condition Dot Pill */}
            <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-white/94 px-2 py-0.5 text-[9.5px] font-bold leading-none text-[#102521] shadow-sm backdrop-blur-sm dark:bg-[#0D1A16]/88 dark:text-[#EEF4F2] sm:left-2.5 sm:top-2.5 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-[10.5px]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${condDot}`} />
              {condLabel}
            </span>

            {/* Heart Wishlist Button */}
            <button
              type="button"
              onClick={handleWishlist}
              disabled={toggling}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              aria-pressed={saved}
              className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-white/94 text-[#102521] shadow-sm backdrop-blur-sm transition hover:scale-105 hover:bg-white disabled:opacity-75 dark:bg-[#0D1A16]/88 dark:text-[#EEF4F2] sm:right-2.5 sm:top-2.5 sm:h-7.5 sm:w-7.5"
            >
              <Heart
                strokeWidth={1.8}
                className={`h-3 w-3 transition sm:h-3.5 sm:w-3.5 ${
                  saved ? 'fill-rose-500 text-rose-500' : ''
                }`}
              />
            </button>

            {/* Honey Price Drop Seal on Photo */}
            {hasPriceDrop && dropPercent > 0 && (
              <span className="font-price absolute bottom-1.5 left-1.5 rounded-full bg-[#F2B142] px-1.5 py-[2px] text-[8.5px] font-extrabold uppercase leading-none tracking-[0.03em] text-[#352203] shadow-[0_4px_10px_rgba(53,34,3,0.24)] tabular-nums sm:bottom-2 sm:left-2 sm:px-2.5 sm:py-1 sm:text-[10px]">
                -{lang === 'bn' ? toBanglaDigits(dropPercent) : dropPercent}%{' '}
                <span className="hidden sm:inline">{tr('Drop', 'ছাড়')}</span>
              </span>
            )}

            {/* Subtle Photo Count Indicator when listing has multiple photos */}
            {photoCount > 1 && (
              <span className="font-price absolute bottom-1.5 right-1.5 hidden rounded-full bg-[#08211B]/72 px-2 py-0.5 text-[9.5px] font-bold leading-none text-white backdrop-blur-sm tabular-nums sm:inline-flex">
                1/{lang === 'bn' ? toBanglaDigits(photoCount) : photoCount}
              </span>
            )}
          </Link>

          {/* Title, Seller Provenance Chip & 1-Line Description (Full Claim-Ticket Parity) */}
          <div className={`shrink-0 px-0.5 sm:px-1 ${compact ? 'pt-1.5 sm:pt-2' : 'pt-2 sm:pt-2.5'}`}>
            <Link href={`/listings/${listing._id}`}>
              <h3
                className={`font-display truncate font-extrabold leading-snug tracking-[-0.02em] text-[#102521] transition-colors group-hover:text-[#136656] dark:text-white dark:group-hover:text-[#46D2B2] ${
                  compact ? 'text-[13px] sm:text-[15px]' : 'text-[13.5px] sm:text-[16.5px]'
                }`}
              >
                {listing.title}
              </h3>
            </Link>

            <div
              className={`mt-0.5 flex items-center justify-between gap-1.5 text-[#4F665E] dark:text-[#9AB8AE] ${
                compact ? 'text-[10px] sm:mt-1 sm:text-[11.5px]' : 'text-[10.5px] sm:mt-1 sm:text-[12px]'
              }`}
            >
              <span className="inline-flex min-w-0 items-center gap-1.5">
                {sellerAvatar ? (
                  <img
                    src={sellerAvatar}
                    alt=""
                    aria-hidden="true"
                    className={`hidden shrink-0 rounded-full border border-white bg-[#DCEAE4] object-cover shadow-xs dark:border-[#131F1C] sm:block ${
                      compact ? 'h-4 w-4' : 'h-[18px] w-[18px]'
                    }`}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`hidden shrink-0 items-center justify-center rounded-full border border-white bg-gradient-to-br from-[#0D4B3F] to-[#2AAD80] font-extrabold text-white shadow-xs dark:border-[#131F1C] sm:flex ${
                      compact ? 'h-4 w-4 text-[7.5px]' : 'h-[18px] w-[18px] text-[8.5px]'
                    }`}
                  >
                    {sellerInitial}
                  </span>
                )}
                <span className="truncate font-semibold text-[#2E463E] dark:text-[#C5DDD5]">
                  {shortLoc}
                  {sellerDisplay && (
                    <span className="hidden font-medium text-[#5A7168] dark:text-[#8FB0A5] sm:inline">
                      {' '}· {sellerDisplay}
                    </span>
                  )}
                </span>
              </span>

              {hasRating && (
                <span className="inline-flex shrink-0 items-center gap-0.5 font-extrabold text-[#102521] tabular-nums dark:text-white">
                  <Star className="h-2.5 w-2.5 fill-[#F2B142] text-[#F2B142] sm:h-3 sm:w-3" />
                  {lang === 'bn'
                    ? toBanglaDigits((listing.sellerRating as number).toFixed(1))
                    : (listing.sellerRating as number).toFixed(1)}
                </span>
              )}
            </div>

            {listing.description && (
              <p
                className={`hidden text-[#667D75] dark:text-[#86A49A] ${
                  compact
                    ? 'mt-0.5 text-[10.5px] [@media(min-height:740px)]:sm:line-clamp-1'
                    : 'mt-1 text-[11.5px] sm:line-clamp-1'
                }`}
              >
                {listing.description}
              </p>
            )}
          </div>
        </div>

        {/* Stationary Stub Zone: prevents hover-jitter loop & hosts recessed tear reveal */}
        <div
          className={`ticket-stub-zone relative shrink-0 ${
            compact ? 'h-[54px] sm:h-[68px]' : 'h-[60px] sm:h-[82px]'
          }`}
        >
          {/* Recessed perforated seam tucked flush at top:0 behind the stub */}
          <div aria-hidden="true" className="ticket-portal-peek">
            <span
              className={`ticket-portal-label font-display font-extrabold leading-none text-[#FCE096] ${
                lang === 'bn'
                  ? 'text-[7.5px] tracking-normal sm:text-[8.5px]'
                  : 'text-[7px] uppercase tracking-[0.08em] sm:text-[7.5px]'
              }`}
            >
              {tr('Opening detail →', 'বিস্তারিত খোলা হচ্ছে →')}
            </span>
          </div>

          {/* Bottom Authenticated Claim-Ticket Stub (Textured Sage Paper + Lot Barcode + Vertical Tear) */}
          <div
            className={`ticket-bottom-stub relative z-[2] flex h-full items-center gap-1.5 overflow-hidden rounded-b-[16px] border border-[#96BFAF] border-t-[2px] border-t-white [border-top-style:dashed] px-2.5 dark:border-[#387260] dark:border-t-white/28 sm:gap-2.5 sm:rounded-b-[20px] sm:pl-3.5 sm:pr-3 ${
              compact ? 'ticket-half-compact' : ''
            }`}
          >
            <div className="relative z-10 min-w-0 flex-1">
              {/* Authentic Micro-Barcode & Real Lot Serial (Desktop/Tablet) */}
              <div className={`hidden items-center gap-1.5 sm:flex ${compact ? 'mb-0' : 'mb-0.5'}`} aria-hidden="true">
                <span className={`inline-flex items-center gap-[1px] opacity-45 ${compact ? 'h-[7.5px]' : 'h-[9px]'}`}>
                  {barcodeWidths.map((w, i) => (
                    <span
                      key={i}
                      style={{ width: `${w}px` }}
                      className="inline-block h-full rounded-[0.5px] bg-[#083B30] dark:bg-[#EAFBF5]"
                    />
                  ))}
                </span>
                <span className={`font-mono font-bold tracking-[0.07em] text-[#083B30]/62 dark:text-[#EAFBF5]/60 ${compact ? 'text-[7.5px]' : 'text-[8.5px]'}`}>
                  LOT·{lotCode}
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0">
                <span
                  className={`font-price truncate font-extrabold leading-tight tracking-[-0.025em] text-[#083B30] dark:text-[#EAFBF5] ${
                    compact ? 'text-[13.5px] sm:text-[18.5px]' : 'text-[14.5px] sm:text-[21px]'
                  }`}
                >
                  {formatBDTLocale(listing.price, lang)}
                </span>
                {hasPriceDrop && listing.previousPrice && (
                  <span className={`font-price truncate font-semibold text-[#3A6559] line-through dark:text-[#A1CCC0] ${compact ? 'text-[9px] sm:text-[10.5px]' : 'text-[9.5px] sm:text-[11px]'}`}>
                    {formatBDTLocale(listing.previousPrice, lang)}
                  </span>
                )}
              </div>
            </div>

            {/* Vertical Perforated Claim-Stub Tear Divider */}
            <span
              aria-hidden="true"
              className="relative z-10 hidden self-stretch border-l-[1.5px] border-dashed border-[#083B30]/22 dark:border-white/22 sm:my-3 sm:block"
            />

            <Link
              href={`/listings/${listing._id}`}
              className={`ticket-open-btn group/btn relative z-10 inline-flex shrink-0 items-center rounded-[10px] border border-white/18 bg-[#0D4B3F] text-white shadow-[0_4px_10px_rgba(13,75,63,0.24)] transition-all duration-200 hover:border-[#C88513]/40 hover:bg-[#F2B142] hover:text-[#2B1A02] hover:shadow-[0_6px_14px_rgba(242,177,66,0.38)] active:scale-95 after:absolute after:-inset-x-1.5 after:-bottom-2 after:-top-5 after:content-[''] dark:border-[#06211B]/15 dark:bg-[#32C2A2] dark:text-[#06211B] dark:hover:bg-[#F2B142] dark:hover:text-[#2B1A02] ${
                compact
                  ? 'gap-1 px-2 py-1 sm:gap-1.5 sm:px-2.5 sm:py-1.5'
                  : 'gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5'
              }`}
            >
              <span className="flex flex-col text-left leading-[1.06]">
                <span
                  className={`font-bold uppercase tracking-[0.14em] text-[#8DE2CE] transition-colors group-hover/btn:text-[#5E3B02] dark:text-[#094A3D] dark:group-hover/btn:text-[#5E3B02] ${
                    compact ? 'text-[7px] sm:text-[7.5px]' : 'text-[7px] sm:text-[8px]'
                  }`}
                >
                  {tr('View', 'পণ্য')}
                </span>
                <span
                  className={`whitespace-nowrap font-extrabold tracking-[-0.01em] ${
                    compact ? 'text-[10px] sm:text-[11px]' : 'text-[10.5px] sm:text-[11.5px]'
                  }`}
                >
                  {tr('Details', 'বিস্তারিত')}
                </span>
              </span>
              <ArrowUpRight className="h-3 w-3 shrink-0 text-[#F2B142] transition-all duration-200 group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5 group-hover/btn:text-[#2B1A02] dark:text-[#06211B] dark:group-hover/btn:text-[#2B1A02] sm:h-3.5 sm:w-3.5" />
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
