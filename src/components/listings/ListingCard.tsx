'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, MessageSquare } from 'lucide-react';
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

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-[15px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--brand)]/35 hover:shadow-[var(--shadow-float)] ${
        compact ? 'sm:rounded-[18px]' : 'sm:rounded-[22px]'
      }`}
    >
      <Link
        href={`/listings/${listing._id}`}
        className={`relative block w-full overflow-hidden bg-[var(--surface-soft)] ${
          compact ? 'aspect-[4/3] lg:aspect-auto lg:min-h-[120px] lg:flex-1' : 'aspect-[4/3]'
        }`}
      >
        <img
          src={coverImage}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-1.5 top-1.5 flex flex-wrap gap-1 sm:left-2.5 sm:top-2.5 sm:gap-1.5">
          <span className="rounded-full bg-[var(--glass)] px-1.5 py-[2px] text-[9px] font-bold text-[var(--ink)] backdrop-blur-md sm:px-2.5 sm:py-[3px] sm:text-[10.5px]">
            {condLabel}
          </span>
          {hasPriceDrop && dropPercent > 0 && (
            <span className="rounded-full bg-[var(--terra)] px-1.5 py-[2px] text-[9px] font-bold text-white sm:px-2.5 sm:py-[3px] sm:text-[10.5px]">
              -{lang === 'bn' ? toBanglaDigits(dropPercent) : dropPercent}%
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-1.5 top-1.5 flex h-[26px] w-[26px] items-center justify-center rounded-full bg-[var(--glass)] text-[var(--ink)] backdrop-blur-md transition-transform hover:scale-105 sm:right-2.5 sm:top-2.5 sm:h-[30px] sm:w-[30px] cursor-pointer"
        >
          <Heart
            className={
              saved
                ? 'h-3.5 w-3.5 fill-[var(--terra)] text-[var(--terra)]'
                : 'h-3.5 w-3.5 text-[var(--ink)]'
            }
          />
        </button>
      </Link>

      <div className={`flex flex-col ${compact ? 'p-2.5 lg:shrink-0 lg:p-3' : 'flex-1 p-2.5 sm:p-[15px]'}`}>
        <div className="flex items-baseline justify-between gap-1.5">
          <div className="min-w-0 tabular-nums">
            <span
              className={`font-price font-extrabold text-[var(--ink)] ${
                compact ? 'text-[14px] sm:text-[16.5px]' : 'text-[14px] sm:text-[18px]'
              }`}
            >
              {formatBDTLocale(listing.price, lang)}
            </span>
            {hasPriceDrop && listing.previousPrice && (
              <span className="font-price ml-1.5 hidden text-[11px] font-medium text-[var(--subtle)] line-through sm:inline">
                {formatBDTLocale(listing.previousPrice, lang)}
              </span>
            )}
          </div>
          <span className="hidden shrink-0 truncate text-[10.5px] font-bold text-[var(--brand-text)] sm:inline">
            {translateCategory(categoryName, lang)}
          </span>
        </div>

        <Link href={`/listings/${listing._id}`}>
          <h3
            className={`truncate font-bold leading-snug text-[var(--ink)] transition-colors group-hover:text-[var(--brand-text)] ${
              compact ? 'mt-0.5 text-[12px] sm:text-[13.5px]' : 'mt-1 text-[12px] sm:mt-1.5 sm:text-[14px]'
            }`}
          >
            {listing.title}
          </h3>
        </Link>

        {compact ? (
          <p className="mt-0.5 hidden truncate text-[11px] leading-snug text-[var(--muted)] xl:block">
            {listing.description}
          </p>
        ) : (
          <p className="mt-1 hidden line-clamp-2 text-[12px] leading-[1.48] text-[var(--muted)] sm:block">
            {listing.description}
          </p>
        )}

        <div className={compact ? 'pt-1.5' : 'mt-auto pt-2 sm:pt-3'}>
          <div className={`h-px bg-[var(--border-soft)] ${compact ? 'mb-1.5' : 'mb-1.5 sm:mb-2.5'}`} />
          <div
            className={`flex items-center justify-between gap-1.5 text-[9.5px] text-[var(--muted)] ${
              compact ? 'mb-1.5 sm:text-[11px]' : 'mb-2 sm:mb-2.5 sm:text-[11.5px]'
            }`}
          >
            <span className="min-w-0 truncate">{translateLocation(listing.location, lang)}</span>
            {listing.sellerId?.sellerStatus === 'approved' && (
              <span className="shrink-0 font-bold text-[var(--brand-text)]">
                ✓ {t('verified')}
              </span>
            )}
          </div>

          <div
            className={`grid gap-1.5 ${
              compact
                ? 'grid-cols-[1fr_30px] lg:grid-cols-[1fr_32px]'
                : 'grid-cols-[1fr_30px] sm:grid-cols-[1fr_38px] sm:gap-[7px]'
            }`}
          >
            <Link
              href={`/listings/${listing._id}`}
              className={`flex items-center justify-center rounded-[8px] border border-[var(--border-soft)] bg-[var(--surface-soft)] font-bold text-[var(--ink)] transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-[var(--brand-ink)] ${
                compact
                  ? 'h-[30px] text-[10.5px] lg:h-[32px] lg:rounded-[9px] lg:text-[11.5px]'
                  : 'h-[30px] text-[10.5px] sm:h-[36px] sm:rounded-[10px] sm:text-[12px]'
              }`}
            >
              {t('viewDetails')}
            </Link>
            <Link
              href={chatHref}
              title={t('askSeller')}
              aria-label={t('askSeller')}
              className={`flex items-center justify-center rounded-[8px] border border-[var(--border-soft)] bg-[var(--surface-soft)] text-[var(--brand-text)] transition-colors hover:border-[var(--brand)] hover:bg-[var(--brand-soft)] ${
                compact
                  ? 'h-[30px] lg:h-[32px] lg:rounded-[9px]'
                  : 'h-[30px] sm:h-[36px] sm:rounded-[10px]'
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
