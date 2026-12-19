'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/providers/AuthProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatBDT } from '@/lib/utils';
import type { Category, Listing, Review } from '@/types';

interface ListingDetailResponse {
  listing: Listing;
  sellerRating: { avgRating: number; reviewCount: number };
  recentSellerReviews: Review[];
}

const CONDITION_LABEL: Record<string, string> = {
  new: 'New',
  'like-new': 'Like New',
  used: 'Used',
  refurbished: 'Refurbished',
};

export default function ListingDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  const [data, setData] = useState<ListingDetailResponse | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [infoTab, setInfoTab] = useState<'description' | 'reviews'>('description');
  const [loading, setLoading] = useState(true);
  const [startingChat, setStartingChat] = useState(false);

  useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    setSelectedImage(0);
    apiFetch<{ success: boolean; data: ListingDetailResponse }>(`/listings/${params.id}`)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1260px] px-4 py-6 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:flex-col lg:px-8 lg:py-4">
        <Skeleton className="h-7 w-40 rounded-full" />
        <div className="mt-4 grid flex-1 grid-cols-1 gap-5 lg:min-h-0 lg:grid-cols-[1.12fr_0.88fr]">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-[340px] flex-1 rounded-[22px]" />
            <Skeleton className="h-[160px] shrink-0 rounded-[20px]" />
          </div>
          <div className="flex flex-col gap-3">
            <Skeleton className="h-[360px] flex-1 rounded-[22px]" />
            <Skeleton className="h-[110px] shrink-0 rounded-[20px]" />
          </div>
        </div>
      </div>
    );
  }

  if (!data?.listing) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-220px)] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-extrabold text-[var(--ink)]">
          Listing not found
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          This listing may have been removed or is still awaiting moderation.
        </p>
        <Link href="/listings" className="mt-6 inline-block">
          <Button>Back to Browse Listings</Button>
        </Link>
      </div>
    );
  }

  const { listing, sellerRating, recentSellerReviews } = data;
  const categoryName =
    typeof listing.categoryId === 'object' ? (listing.categoryId as Category).name : 'Marketplace';
  const categorySlug =
    typeof listing.categoryId === 'object' ? (listing.categoryId as Category).slug : '';
  const isSaved = Boolean(user?.wishlist?.includes(listing._id));
  const isOwner = user?._id === listing.sellerId?._id;
  const isAvailable = ['approved', 'active'].includes(listing.status);
  const hasPriceDrop = Boolean(listing.previousPrice && listing.previousPrice > listing.price);
  const dropPercent =
    hasPriceDrop && listing.previousPrice
      ? Math.round(((listing.previousPrice - listing.price) / listing.previousPrice) * 100)
      : 0;
  const images = listing.images?.length
    ? listing.images
    : ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80'];

  const handleToggleWishlist = async () => {
    if (!user) {
      toast.info('Please log in to save favorites.');
      router.push(`/login?next=/listings/${listing._id}`);
      return;
    }
    try {
      const res = await apiFetch<{ success: boolean; data: { saved: boolean } }>(
        `/users/wishlist/${listing._id}`,
        { method: 'POST' },
      );
      toast.success(res.data.saved ? 'Saved to wishlist' : 'Removed from wishlist');
      await refreshUser();
    } catch {
      toast.error('Failed to update wishlist');
    }
  };

  const handleMessageSeller = async () => {
    if (!user) {
      toast.info('Please log in to message the seller.');
      router.push(`/login?next=/listings/${listing._id}`);
      return;
    }
    setStartingChat(true);
    try {
      const res = await apiFetch<{ success: boolean; data: { _id: string } }>(
        '/chat/conversations',
        {
          method: 'POST',
          body: JSON.stringify({ listingId: listing._id }),
        },
      );
      router.push(`/dashboard/messages?conv=${res.data._id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not start conversation');
    } finally {
      setStartingChat(false);
    }
  };

  const handleBuyNow = () => {
    if (!user) {
      toast.info('Please log in to purchase this item.');
      router.push(`/login?next=/checkout/${listing._id}`);
      return;
    }
    router.push(`/checkout/${listing._id}`);
  };

  const nextImg = () => setSelectedImage((i) => (i + 1) % images.length);
  const prevImg = () => setSelectedImage((i) => (i - 1 + images.length) % images.length);

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-5 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:flex-col lg:overflow-hidden lg:px-8 lg:py-3.5">
      {/* Compact Breadcrumb Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-2.5">
        <div className="flex min-w-0 items-center gap-2 text-xs sm:text-[13px]">
          <Link
            href="/listings"
            className="inline-flex shrink-0 items-center gap-1.5 font-bold text-[var(--muted)] transition-colors hover:text-[var(--brand-text)]"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Listings
          </Link>
          <span className="text-[var(--border)]">/</span>
          {categorySlug ? (
            <Link
              href={`/categories/${categorySlug}`}
              className="truncate font-semibold text-[var(--brand-text)] hover:underline"
            >
              {categoryName}
            </Link>
          ) : (
            <span className="truncate font-semibold text-[var(--brand-text)]">{categoryName}</span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11.5px] font-semibold text-[var(--muted)] tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3.5 w-3.5 text-[var(--brand-text)]" />
            {listing.views} views
          </span>
          <span className="hidden h-3 w-px bg-[var(--border)] sm:inline-block" />
          <span className="hidden sm:inline-flex sm:items-center sm:gap-1">
            <Calendar className="h-3.5 w-3.5 text-[var(--brand-text)]" />
            {new Date(listing.createdAt).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>
        </div>
      </div>

      {/* Main 2-Column Window Grid */}
      <div className="mt-3.5 grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[1.12fr_0.88fr]">
        {/* LEFT COLUMN: Full-Height Image Gallery + Compact Tabbed Description/Reviews */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="flex flex-col gap-3 lg:h-full lg:min-h-0"
        >
          {/* Hero Gallery Card */}
          <div className="flex flex-col overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)] lg:min-h-0 lg:flex-1">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface-soft)] lg:aspect-auto lg:min-h-[220px] lg:flex-1">
              <img
                src={images[selectedImage] || images[0]}
                alt={listing.title}
                className="h-full w-full object-cover transition-all duration-300"
              />

              {/* Top-left floating pills */}
              <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-[var(--glass)] px-3 py-1 text-[11px] font-bold text-[var(--ink)] backdrop-blur-md">
                  {CONDITION_LABEL[listing.condition] || listing.condition}
                </span>
                {hasPriceDrop && dropPercent > 0 && (
                  <span className="rounded-full bg-[var(--terra)] px-2.5 py-1 text-[11px] font-bold text-white">
                    -{dropPercent}% OFF
                  </span>
                )}
                {listing.isFeatured && (
                  <span className="rounded-full bg-[#102B26]/85 px-2.5 py-1 text-[11px] font-bold text-[#F5C76A] backdrop-blur-md">
                    ★ Featured
                  </span>
                )}
              </div>

              {/* Top-right heart button */}
              <button
                type="button"
                onClick={handleToggleWishlist}
                aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--glass)] text-[var(--ink)] shadow-sm backdrop-blur-md transition-transform hover:scale-105 cursor-pointer"
              >
                <Heart
                  className={
                    isSaved
                      ? 'h-4 w-4 fill-[var(--terra)] text-[var(--terra)]'
                      : 'h-4 w-4 text-[var(--ink)]'
                  }
                />
              </button>

              {/* Image carousel arrows */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevImg}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--glass)] text-[var(--ink)] shadow-sm backdrop-blur-md hover:scale-105 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextImg}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--glass)] text-[var(--ink)] shadow-sm backdrop-blur-md hover:scale-105 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <span className="absolute bottom-3 right-3 rounded-full bg-[#0A1C18]/75 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-md tabular-nums">
                    {selectedImage + 1} / {images.length}
                  </span>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex shrink-0 gap-2 overflow-x-auto border-t border-[var(--border-soft)] p-2.5">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                      idx === selectedImage
                        ? 'border-[var(--brand)] opacity-100'
                        : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Tabbed Description / Seller Reviews Card (internally scrollable, fixed height on PC) */}
          <div className="flex shrink-0 flex-col rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] lg:h-[180px]">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border-soft)] pb-2.5">
              <div className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] p-[3px]">
                {(
                  [
                    { key: 'description', label: 'Description' },
                    { key: 'reviews', label: `Seller Reviews (${sellerRating.reviewCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setInfoTab(tab.key)}
                    className={`relative rounded-full px-3 py-1 text-[11.5px] font-bold transition-colors cursor-pointer ${
                      infoTab === tab.key
                        ? 'text-[var(--brand-ink)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {infoTab === tab.key && (
                      <motion.span
                        layoutId="detail-info-pill"
                        transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[var(--brand)]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                ))}
              </div>

              <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--ink)] tabular-nums">
                <Star className="h-3.5 w-3.5 fill-[var(--honey)] text-[var(--honey)]" />
                {sellerRating.avgRating > 0 ? sellerRating.avgRating.toFixed(1) : 'New'}
              </span>
            </div>

            <div className="thin-scroll mt-2.5 min-h-0 flex-1 overflow-y-auto pr-1">
              {infoTab === 'description' ? (
                <p className="whitespace-pre-line text-[13px] leading-[1.6] text-[var(--muted)]">
                  {listing.description}
                </p>
              ) : recentSellerReviews.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--muted)]">
                  No verified buyer reviews for this seller yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {recentSellerReviews.map((rev) => (
                    <div
                      key={rev._id}
                      className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] px-3 py-2"
                    >
                      <div className="flex items-center justify-between text-[11.5px]">
                        <span className="font-bold text-[var(--ink)]">
                          {rev.reviewerId?.name || 'Verified Buyer'}
                        </span>
                        <span className="font-bold text-[var(--honey)]">
                          {'★'.repeat(rev.rating)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--muted)]">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* RIGHT COLUMN: Purchase Card + Verified Seller Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.04, ease: 'easeOut' }}
          className="flex flex-col gap-3 lg:h-full lg:min-h-0"
        >
          {/* Main Purchase & Spec Card */}
          <div className="flex flex-col justify-between overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] lg:min-h-0 lg:flex-1">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="brand">{categoryName}</Badge>
                <Badge tone={listing.condition === 'used' ? 'accent' : 'neutral'}>
                  {CONDITION_LABEL[listing.condition] || listing.condition}
                </Badge>
                {listing.status === 'sold' && <Badge tone="danger">SOLD</Badge>}
              </div>

              <h1 className="font-display mt-3 text-xl font-extrabold leading-snug tracking-[-0.025em] text-[var(--ink)] sm:text-[24px] lg:line-clamp-2">
                {listing.title}
              </h1>

              {/* Price Block */}
              <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
                <span className="font-display text-3xl font-extrabold tracking-[-0.03em] text-[var(--brand-text)] tabular-nums sm:text-[34px]">
                  {formatBDT(listing.price)}
                </span>
                {hasPriceDrop && listing.previousPrice && (
                  <>
                    <span className="text-base font-medium text-[var(--subtle)] line-through tabular-nums">
                      {formatBDT(listing.previousPrice)}
                    </span>
                    <span className="rounded-full bg-[var(--terra-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--terra)]">
                      Save {formatBDT(listing.previousPrice - listing.price)}
                    </span>
                  </>
                )}
              </div>

              {/* Clean Compact Specs Grid */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-soft)] bg-[var(--band)] p-3 text-xs">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Location
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 truncate font-bold text-[var(--ink)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--brand-text)]" />
                    <span className="truncate">{listing.location}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Condition
                  </div>
                  <div className="mt-0.5 font-bold text-[var(--ink)]">
                    {CONDITION_LABEL[listing.condition] || listing.condition}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Status
                  </div>
                  <div className="mt-0.5 font-bold capitalize text-[var(--brand-text)]">
                    {listing.status === 'sold' ? 'Sold Out' : 'Available Now'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Checkout
                  </div>
                  <div className="mt-0.5 font-bold text-[var(--ink)]">Stripe / SSLCommerz</div>
                </div>
              </div>

              {/* Clean Quick-Trust Checklist (balances card height evenly) */}
              <div className="mt-4 hidden space-y-2 lg:block">
                {[
                  'Admin-moderated listing & NID-verified seller',
                  'Server-verified price with downloadable PDF receipt',
                  'Direct real-time in-app chat before handover',
                ].map((line) => (
                  <div key={line} className="flex items-center gap-2 text-xs text-[var(--muted)]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--brand-text)]" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Actions + Buyer Protection */}
            <div className="mt-5 space-y-2.5">
              {isAvailable && !isOwner ? (
                <Button size="lg" className="w-full" onClick={handleBuyNow}>
                  <ShoppingBag className="h-4 w-4" /> Buy Now — Protected Checkout
                </Button>
              ) : isOwner ? (
                <Link href={`/dashboard/seller/listings/${listing._id}/edit`} className="block">
                  <Button size="lg" variant="secondary" className="w-full">
                    Edit Your Listing
                  </Button>
                </Link>
              ) : (
                <Button size="lg" disabled className="w-full">
                  Currently Unavailable ({listing.status})
                </Button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                {!isOwner && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={handleMessageSeller}
                    disabled={startingChat}
                  >
                    <MessageSquare className="h-4 w-4" />
                    {startingChat ? 'Opening...' : 'Message Seller'}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="md"
                  onClick={handleToggleWishlist}
                  className={isOwner ? 'col-span-2' : ''}
                >
                  <Heart
                    className={
                      isSaved ? 'h-4 w-4 fill-[var(--terra)] text-[var(--terra)]' : 'h-4 w-4'
                    }
                  />
                  {isSaved ? 'Saved' : 'Save Wishlist'}
                </Button>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--brand)]/15 bg-[var(--brand-soft)]/70 p-3 text-[11.5px] leading-snug text-[var(--brand-text)]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <strong>Buyer Protection:</strong> Price verified server-side via Stripe or
                  SSLCommerz with downloadable PDF receipt. Confirm delivery after handover.
                </span>
              </div>
            </div>
          </div>

          {/* Verified Seller Card */}
          <div className="flex shrink-0 items-center justify-between gap-3 rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
            <div className="flex min-w-0 items-center gap-3">
              {listing.sellerId?.profileImage ? (
                <img
                  src={listing.sellerId.profileImage}
                  alt={listing.sellerId.name || 'Seller'}
                  className="h-12 w-12 shrink-0 rounded-full border border-[var(--border)] object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-sm font-extrabold text-[var(--brand-ink)]">
                  {(listing.sellerId?.name || 'S').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-extrabold text-[var(--ink)]">
                    {listing.sellerId?.businessName || listing.sellerId?.name}
                  </span>
                  {listing.sellerId?.sellerStatus === 'approved' && (
                    <BadgeCheck className="h-4 w-4 shrink-0 text-[var(--brand-text)]" />
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[var(--muted)]">
                  <span className="inline-flex items-center gap-0.5 font-bold text-[var(--ink)] tabular-nums">
                    <Star className="h-3 w-3 fill-[var(--honey)] text-[var(--honey)]" />
                    {sellerRating.avgRating > 0 ? sellerRating.avgRating.toFixed(1) : 'New'}
                  </span>
                  <span>&middot;</span>
                  <span className="truncate">{listing.sellerId?.address || listing.location}</span>
                </div>
                {listing.sellerId?.businessDescription && (
                  <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                    {listing.sellerId.businessDescription}
                  </p>
                )}
              </div>
            </div>

            {!isOwner && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleMessageSeller}
                disabled={startingChat}
                className="shrink-0"
              >
                <MessageSquare className="h-3.5 w-3.5" /> Chat
              </Button>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
