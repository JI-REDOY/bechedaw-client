'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Eye, Heart, MapPin, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatBDTLocale, toBanglaDigits, translateCategory, translateLocation } from '@/lib/i18n';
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
  'like-new': 'bg-[var(--brand)]',
  used: 'bg-[var(--honey)]',
  refurbished: 'bg-[#0EA5A4]',
};

export function ListingCard({
  listing,
  compact = false,
}: {
  listing: Listing;
  compact?: boolean;
}) {
  const { user, refreshUser } = useAuth();
  const { lang, t } = useLanguage();
  const initialSaved = Boolean(user?.wishlist?.includes(listing._id));
  const [saved, setSaved] = useState(initialSaved);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    setSaved(Boolean(user?.wishlist?.includes(listing._id)));
  }, [user?.wishlist, listing._id]);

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
  const dotClass = CONDITION_DOT[listing.condition] || 'bg-[var(--brand)]';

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
    setToggling(true);
    try {
      const res = await apiFetch<{ success: boolean; data: { saved: boolean } }>(
        `/users/wishlist/${listing._id}`,
        { method: 'POST' },
      );
      setSaved(res.data.saved);
      toast.success(
        res.data.saved
          ? lang === 'bn'
            ? 'উইশলিস্টে যুক্ত হয়েছে'
            : 'Saved to wishlist'
          : lang === 'bn'
            ? 'উইশলিস্ট থেকে সরানো হয়েছে'
            : 'Removed from wishlist',
      );
      void refreshUser();
    } catch {
      toast.error(lang === 'bn' ? 'উইশলিস্ট আপডেট করা যায়নি' : 'Could not update wishlist');
    } finally {
      setToggling(false);
    }
  };

  const sellerIdStr = listing.sellerId?._id;
  const chatHref = sellerIdStr
    ? `/dashboard/messages?listingId=${listing._id}&sellerId=${sellerIdStr}`
    : `/listings/${listing._id}`;
  const viewsText = lang === 'bn' ? toBanglaDigits(listing.views || 0) : String(listing.views || 0);

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-1 hover:border-[var(--brand)]/40 hover:shadow-[var(--shadow-float)] ${
        compact
          ? 'rounded-[18px] p-1.5 sm:rounded-[20px] sm:p-2'
          : 'rounded-[18px] p-1.5 sm:rounded-[24px] sm:p-2'
      }`}
    >
      {/* Inset Gallery-Framed Photo */}
      <Link
        href={`/listings/${listing._id}`}
        className={`relative block w-full overflow-hidden bg-[var(--surface-soft)] ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06] ${
          compact
            ? 'aspect-[4/3] rounded-[13px] sm:rounded-[14px] lg:aspect-auto lg:min-h-[112px] lg:flex-1'
            : 'aspect-[4/3] rounded-[13px] sm:rounded-[17px]'
        }`}
      >
        <img
          src={coverImage}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#071512]/60 via-[#071512]/15 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Top-left Condition + Price Drop Pills */}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1 sm:left-2.5 sm:top-2.5 sm:gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-black/[0.06] bg-[var(--glass)] px-2 py-[2px] text-[9px] font-bold text-[var(--ink)] shadow-xs backdrop-blur-md dark:border-white/10 sm:px-2.5 sm:py-[3px] sm:text-[10px]">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
            {condLabel}
          </span>
          {hasPriceDrop && dropPercent > 0 && (
            <span className="rounded-full bg-[var(--terra)] px-2 py-[2px] text-[9px] font-bold text-white shadow-xs tabular-nums sm:px-2.5 sm:py-[3px] sm:text-[10px]">
              -{lang === 'bn' ? toBanglaDigits(dropPercent) : dropPercent}%
            </span>
          )}
        </div>

        {/* Top-right Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-2 top-2 flex h-[26px] w-[26px] items-center justify-center rounded-full border border-black/[0.06] bg-[var(--glass)] text-[var(--ink)] shadow-xs backdrop-blur-md transition-transform duration-150 hover:scale-110 active:scale-95 dark:border-white/10 sm:right-2.5 sm:top-2.5 sm:h-[30px] sm:w-[30px] cursor-pointer"
        >
          <Heart
            className={
              saved
                ? 'h-3.5 w-3.5 fill-[var(--terra)] text-[var(--terra)]'
                : 'h-3.5 w-3.5 text-[var(--ink)]'
            }
          />
        </button>

        {/* Bottom-left Featured Micro Tag */}
        {listing.isFeatured && !compact && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full border border-white/20 bg-[#0A1C18]/78 px-2.5 py-[2px] text-[10px] font-bold text-[#F6CA70] backdrop-blur-md">
            ★ {lang === 'bn' ? 'ফিচার্ড' : 'Featured'}
          </span>
        )}

        {/* Bottom-right Subtle Hover View Count */}
        <span className="pointer-events-none absolute bottom-2 right-2 hidden items-center gap-1 rounded-full bg-[#0A1C18]/72 px-2 py-[2px] text-[10px] font-bold text-white/95 opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100 tabular-nums sm:inline-flex">
          <Eye className="h-3 w-3 text-[#5CE0C1]" /> {viewsText}
        </span>
      </Link>

      {/* Card Content */}
      <div
        className={`flex flex-col ${
          compact ? 'px-1.5 pb-1 pt-2 lg:shrink-0 lg:px-2 lg:pb-1.5 lg:pt-2.5' : 'flex-1 px-1.5 pb-1.5 pt-2.5 sm:px-2.5 sm:pb-2 sm:pt-3'
        }`}
      >
        {/* Price + Soft Category Chip */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-baseline gap-1.5">
            <span
              className={`font-price font-extrabold text-[var(--ink)] ${
                compact ? 'text-[14.5px] sm:text-[17px]' : 'text-[15px] sm:text-[19px]'
              }`}
            >
              {formatBDTLocale(listing.price, lang)}
            </span>
            {hasPriceDrop && listing.previousPrice && (
              <span className="font-price hidden text-[11px] font-medium text-[var(--subtle)] line-through sm:inline">
                {formatBDTLocale(listing.previousPrice, lang)}
              </span>
            )}
          </div>
          <span className="hidden max-w-[106px] shrink-0 truncate rounded-full border border-[var(--brand)]/15 bg-[var(--brand-soft)] px-2 py-[2px] text-[9.5px] font-bold text-[var(--brand-text)] sm:inline-block">
            {translateCategory(categoryName, lang)}
          </span>
        </div>

        {/* Title */}
        <Link href={`/listings/${listing._id}`}>
          <h3
            className={`truncate font-bold leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--brand-text)] ${
              compact ? 'mt-0.5 text-[12px] sm:text-[13px]' : 'mt-1 text-[12.5px] sm:text-[14.5px]'
            }`}
          >
            {listing.title}
          </h3>
        </Link>

        {/* Description */}
        {compact ? (
          <p className="mt-0.5 hidden truncate text-[10.5px] leading-snug text-[var(--muted)] xl:block">
            {listing.description}
          </p>
        ) : (
          <p className="mt-1 hidden line-clamp-2 text-[12px] leading-[1.48] text-[var(--muted)] sm:block">
            {listing.description}
          </p>
        )}

        {/* Footer Meta + Elevated Action Bar */}
        <div className={compact ? 'pt-1.5' : 'mt-auto pt-2.5 sm:pt-3'}>
          <div className={`h-px bg-[var(--border-soft)] ${compact ? 'mb-1.5' : 'mb-2'}`} />
          <div
            className={`flex items-center justify-between gap-1.5 text-[9.5px] text-[var(--muted)] ${
              compact ? 'mb-1.5 sm:text-[10.5px]' : 'mb-2 sm:mb-2.5 sm:text-[11.5px]'
            }`}
          >
            <span className="flex min-w-0 items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0 text-[var(--brand-text)]/80" />
              <span className="truncate">{translateLocation(listing.location, lang)}</span>
            </span>
            {(listing.sellerId?.isIdentityVerified || listing.sellerId?.sellerStatus === 'approved') && (
              <span
                className={`inline-flex shrink-0 items-center gap-0.5 rounded-full font-bold ${
                  listing.sellerId?.isIdentityVerified
                    ? 'text-[#B4690E] dark:text-[#F6CA70]'
                    : 'text-[var(--brand-text)]'
                }`}
              >
                <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                {t('verified')}
              </span>
            )}
          </div>

          <div
            className={`grid gap-1.5 ${
              compact
                ? 'grid-cols-[1fr_30px] lg:grid-cols-[1fr_32px]'
                : 'grid-cols-[1fr_32px] sm:grid-cols-[1fr_36px] sm:gap-[7px]'
            }`}
          >
            <Link
              href={`/listings/${listing._id}`}
              className={`group/btn flex items-center justify-center gap-1 rounded-[10px] border border-[var(--border-soft)] bg-[var(--band)] font-bold text-[var(--ink)] transition-all duration-150 group-hover:border-[var(--brand)] group-hover:bg-[var(--brand)] group-hover:text-[var(--brand-ink)] ${
                compact
                  ? 'h-[29px] text-[10.5px] lg:h-[31px] lg:text-[11.5px]'
                  : 'h-[32px] text-[10.5px] sm:h-[35px] sm:rounded-[11px] sm:text-[12px]'
              }`}
            >
              <span>{t('viewDetails')}</span>
              <ArrowRight className="hidden h-3 w-3 transition-transform duration-150 group-hover:translate-x-0.5 sm:inline-block" />
            </Link>
            <Link
              href={chatHref}
              title={t('askSeller')}
              aria-label={t('askSeller')}
              className={`flex items-center justify-center rounded-[10px] border border-[var(--brand)]/20 bg-[var(--brand-soft)]/70 text-[var(--brand-text)] transition-all duration-150 hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-[var(--brand-ink)] ${
                compact ? 'h-[29px] lg:h-[31px]' : 'h-[32px] sm:h-[35px] sm:rounded-[11px]'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
