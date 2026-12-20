'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Eye, Heart, MessageSquare, Star } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import {
  formatBDTLocale,
  toBanglaDigits,
  translateCategory,
  translateLocation,
} from '@/lib/i18n';
import type { Category, Listing } from '@/types';
import type { MessageKey } from '@/lib/i18n';

const CONDITION_KEY: Record<string, MessageKey> = {
  new: 'condNew',
  'like-new': 'condLikeNew',
  used: 'condUsed',
  refurbished: 'condRefurbished',
};

const CONDITION_DOT: Record<string, string> = {
  new: 'bg-[#12B76A]',
  'like-new': 'bg-[#136656] dark:bg-[#32C2A2]',
  used: 'bg-[#F2B142]',
  refurbished: 'bg-[#0EA5A4]',
};

export function ListingCard({
  listing,
  compact = false,
}: {
  listing: Listing;
  compact?: boolean;
}) {
  const { user, updateWishlist } = useAuth();
  const { lang, t } = useLanguage();
  const listingIdStr = String(listing._id);
  const initialSaved = Boolean(user?.wishlist?.some((id) => String(id) === listingIdStr));
  const [saved, setSaved] = useState(initialSaved);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    setSaved(Boolean(user?.wishlist?.some((id) => String(id) === listingIdStr)));
  }, [user?.wishlist, listingIdStr]);

  const categoryName =
    typeof listing.categoryId === 'object' ? (listing.categoryId as Category).name : 'Marketplace';
  const coverImage =
    listing.images?.[0] ||
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80';
  const hasPriceDrop = Boolean(listing.previousPrice && listing.previousPrice > listing.price);
  const dropPercent =
    hasPriceDrop && listing.previousPrice
      ? Math.round(((listing.previousPrice - listing.price) / listing.previousPrice) * 100)
      : 0;

  const condLabel = t(CONDITION_KEY[listing.condition] || 'condUsed');
  const dotClass = CONDITION_DOT[listing.condition] || 'bg-[#136656]';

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

  const seller = listing.sellerId;
  const sellerIdStr = seller?._id;
  const isNidVerified = Boolean(seller?.isIdentityVerified);
  const sellerDisplayName = seller?.businessName || seller?.name || 'Seller';
  const sellerInitials = sellerDisplayName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'BD';
  const shortLoc = translateLocation(listing.location.split(',')[0]?.trim() || listing.location, lang);

  const hasRating =
    typeof listing.sellerRating === 'number' &&
    typeof listing.sellerReviewCount === 'number' &&
    listing.sellerReviewCount > 0;

  const chatHref = sellerIdStr
    ? `/dashboard/messages?listingId=${listing._id}&sellerId=${sellerIdStr}`
    : `/listings/${listing._id}`;
  const viewsText = lang === 'bn' ? toBanglaDigits(listing.views || 0) : String(listing.views || 0);

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden border border-[#DEE8E3] bg-[var(--surface)] shadow-[0_2px_10px_-4px_rgba(10,32,26,0.08)] transition-all duration-200 hover:-translate-y-[3px] hover:border-[var(--brand)]/40 hover:shadow-[0_18px_34px_-16px_rgba(19,102,86,0.3)] dark:border-[#1D2E29] ${
        compact ? 'rounded-[18px] sm:rounded-[20px]' : 'rounded-[18px] sm:rounded-[20px]'
      }`}
    >
      {/* Edge-to-Edge Full-Bleed Photo */}
      <Link
        href={`/listings/${listing._id}`}
        className={`relative block w-full overflow-hidden bg-[var(--surface-soft)] ${
          compact
            ? 'aspect-[4/3] lg:aspect-auto lg:min-h-[112px] lg:flex-1'
            : 'aspect-[4/3]'
        }`}
      >
        <img
          src={coverImage}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#061612]/42 via-transparent to-black/[0.06]" />

        {/* Top-left Frosted Condition Pill */}
        <div className="absolute left-2 top-2 sm:left-2.5 sm:top-2.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/92 px-2 py-[3px] text-[9px] font-extrabold text-[#102521] shadow-[0_2px_8px_rgba(0,0,0,0.08)] backdrop-blur-md dark:bg-[#0D1A16]/88 dark:text-[#EEF4F2] sm:px-2.5 sm:text-[9.8px]">
            <span className={`h-[5.5px] w-[5.5px] shrink-0 rounded-full ${dotClass}`} />
            {condLabel}
          </span>
        </div>

        {/* Top-right Frosted Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          disabled={toggling}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          aria-pressed={saved}
          className={`absolute right-2 top-2 flex h-[27px] w-[27px] cursor-pointer items-center justify-center rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.1)] backdrop-blur-md transition-all duration-150 hover:scale-110 active:scale-95 disabled:opacity-75 sm:right-2.5 sm:top-2.5 sm:h-[29px] sm:w-[29px] ${
            saved
              ? 'border border-[#C84D31]/35 bg-[#FCECE5]/95 text-[#C84D31] dark:bg-[#3A1E17]/92 dark:text-[#F07D62]'
              : 'bg-white/92 text-[#102521] dark:bg-[#0D1A16]/88 dark:text-[#EEF4F2]'
          }`}
        >
          <Heart
            className={
              saved
                ? 'h-3.5 w-3.5 fill-current text-current'
                : 'h-3.5 w-3.5'
            }
          />
        </button>

        {/* Bottom-left Compact Featured Micro Tag */}
        {listing.isFeatured && !compact && (
          <span className="absolute bottom-2 left-2.5 rounded-full border border-white/15 bg-[#071612]/78 px-2 py-[2.5px] text-[9px] font-extrabold text-[#F6CA70] backdrop-blur-md sm:text-[9.5px]">
            ★ {lang === 'bn' ? 'ফিচার্ড' : 'Featured'}
          </span>
        )}

        {/* Bottom-right Hover View Count */}
        <span className="pointer-events-none absolute bottom-2 right-2.5 hidden items-center gap-1 rounded-full bg-[#071612]/78 px-2 py-[2.5px] text-[9.5px] font-bold text-white/95 opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100 tabular-nums sm:inline-flex">
          <Eye className="h-3 w-3 text-[#5CE0C1]" /> {viewsText}
        </span>
      </Link>

      {/* Clean Editorial Body */}
      <div
        className={`flex flex-col ${
          compact
            ? 'px-2.5 pb-2 pt-2 lg:shrink-0 lg:px-3 lg:pb-2 lg:pt-2.5'
            : 'flex-1 px-2.5 pb-2.5 pt-2.5 sm:px-3.5 sm:pb-3 sm:pt-3'
        }`}
      >
        {/* Price + Discount Badge + Quiet Micro-Category */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={`font-price font-extrabold tracking-[-0.025em] text-[var(--ink)] ${
                compact ? 'text-[14.5px] sm:text-[16.5px]' : 'text-[15.5px] sm:text-[19px]'
              }`}
            >
              {formatBDTLocale(listing.price, lang)}
            </span>
            {hasPriceDrop && dropPercent > 0 && (
              <span className="shrink-0 rounded-[6px] bg-[#FDECE7] px-1.5 py-[1.5px] text-[9px] font-extrabold text-[#C84D31] tabular-nums dark:bg-[#E06447]/18 dark:text-[#F08C74] sm:text-[9.5px]">
                -{lang === 'bn' ? toBanglaDigits(dropPercent) : dropPercent}%
              </span>
            )}
          </div>
          <span className="hidden max-w-[96px] shrink-0 truncate text-[9.5px] font-extrabold uppercase tracking-[0.06em] text-[var(--brand-text)] sm:inline-block">
            {translateCategory(categoryName, lang)}
          </span>
        </div>

        {/* Previous Price (kept horizontally aligned on standard cards) */}
        {!compact && (
          <div
            className={`font-price text-[10.5px] font-medium leading-tight text-[var(--subtle)] line-through ${
              hasPriceDrop && listing.previousPrice ? 'visible' : 'invisible'
            }`}
          >
            {hasPriceDrop && listing.previousPrice
              ? formatBDTLocale(listing.previousPrice, lang)
              : '৳0'}
          </div>
        )}

        {/* Crisp 1-line Title */}
        <Link href={`/listings/${listing._id}`}>
          <h3
            className={`font-display truncate font-bold leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--brand-text)] ${
              compact ? 'mt-0.5 text-[12px] sm:text-[13px]' : 'mt-1 text-[12.5px] sm:text-[13.8px]'
            }`}
          >
            {listing.title}
          </h3>
        </Link>

        {/* Locked 2-line Description */}
        {compact ? (
          <p className="mt-0.5 hidden truncate text-[10.5px] leading-snug text-[var(--muted)] xl:block">
            {listing.description}
          </p>
        ) : (
          <p className="mt-1 hidden text-[11.2px] leading-[1.45] text-[var(--muted)] sm:line-clamp-2">
            {listing.description}
          </p>
        )}
      </div>

      {/* Signature X Soft Emerald Ledger Dock */}
      <div
        className={`mt-auto border-t border-[#D2E4DC] bg-[#EAF3EF] transition-colors duration-200 group-hover:bg-[#E0EFE9] dark:border-[#1C3D34] dark:bg-[#0D221D] dark:group-hover:bg-[#122E27] ${
          compact
            ? 'px-2 pb-2 pt-1.5 lg:px-2.5 lg:pb-2.5 lg:pt-2'
            : 'px-2 pb-2.5 pt-2 sm:px-3 sm:pb-3 sm:pt-2.5'
        }`}
      >
        {/* Seller Avatar + Location + Gold NID Check + Real Star Rating */}
        <div
          className={`flex items-center justify-between gap-1.5 ${
            compact ? 'mb-1.5' : 'mb-2'
          }`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {seller?.profileImage ? (
              <img
                src={seller.profileImage}
                alt={sellerDisplayName}
                className={`h-[19px] w-[19px] shrink-0 rounded-full object-cover ${
                  isNidVerified
                    ? 'border-[1.5px] border-[#F2B142]'
                    : 'border border-[var(--border)]'
                }`}
              />
            ) : (
              <span
                className={`flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-[8px] font-extrabold text-[var(--brand-ink)] ${
                  isNidVerified ? 'ring-1 ring-[#F2B142]' : ''
                }`}
              >
                {sellerInitials}
              </span>
            )}
            <span className="truncate text-[10px] font-semibold text-[var(--ink)] sm:text-[10.8px]">
              {shortLoc}
            </span>
            {isNidVerified && (
              <BadgeCheck
                className="h-3.5 w-3.5 shrink-0 text-[#B4690E] dark:text-[#F6CA70]"
                aria-label={t('verified')}
              />
            )}
          </div>

          {hasRating && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-extrabold text-[var(--ink)] tabular-nums sm:text-[10.5px]">
              <Star className="h-3 w-3 fill-[#F2B142] text-[#D99315]" />
              {lang === 'bn'
                ? toBanglaDigits((listing.sellerRating as number).toFixed(1))
                : (listing.sellerRating as number).toFixed(1)}
            </span>
          )}
        </div>

        {/* Interactive Actions (snaps solid emerald on card hover!) */}
        <div
          className={`grid gap-1.5 ${
            compact
              ? 'grid-cols-[1fr_30px] lg:grid-cols-[1fr_31px]'
              : 'grid-cols-[1fr_30px] sm:grid-cols-[1fr_33px]'
          }`}
        >
          <Link
            href={`/listings/${listing._id}`}
            className={`inline-flex items-center justify-center gap-1 rounded-[10px] border border-[#D2E4DC] bg-[var(--surface)] font-extrabold text-[var(--brand-text)] transition-all duration-200 group-hover:border-[var(--brand)] group-hover:bg-[var(--brand)] group-hover:text-[var(--brand-ink)] dark:border-[#1C3D34] ${
              compact ? 'h-[29px] text-[10.5px] sm:h-[31px] sm:text-[11px]' : 'h-[30px] text-[10.5px] sm:h-[33px] sm:text-[11.5px]'
            }`}
          >
            <span>{compact ? (lang === 'bn' ? 'বিস্তারিত' : 'Details') : t('viewDetails')}</span>
            <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
          <Link
            href={chatHref}
            aria-label="Message seller"
            className={`inline-flex items-center justify-center rounded-[10px] border border-[#D2E4DC] bg-[var(--surface)] text-[var(--brand-text)] transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-[var(--brand-ink)] dark:border-[#1C3D34] ${
              compact ? 'h-[29px] sm:h-[31px]' : 'h-[30px] sm:h-[33px]'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
