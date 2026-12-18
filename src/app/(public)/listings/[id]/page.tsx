'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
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

export default function ListingDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, refreshUser } = useAuth();

  const [data, setData] = useState<ListingDetailResponse | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [startingChat, setStartingChat] = useState(false);

  useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    apiFetch<{ success: boolean; data: ListingDetailResponse }>(`/listings/${params.id}`)
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1260px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <Skeleton className="h-[440px] rounded-2xl lg:col-span-7" />
          <Skeleton className="h-[440px] rounded-2xl lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (!data?.listing) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-[var(--ink)]">Listing not found</h1>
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
  const isSaved = Boolean(user?.wishlist?.includes(listing._id));
  const isOwner = user?._id === listing.sellerId?._id;
  const isAvailable = ['approved', 'active'].includes(listing.status);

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

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/listings"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted)] hover:text-[var(--brand-text)]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Listings
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Image Gallery + Description */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--surface-soft)]">
              <img
                src={listing.images[selectedImage] || listing.images[0]}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
            </div>
            {listing.images.length > 1 && (
              <div className="flex gap-2.5 border-t border-[var(--border)] p-3">
                {listing.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`h-16 w-20 overflow-hidden rounded-lg border-2 cursor-pointer ${
                      idx === selectedImage ? 'border-[var(--brand)]' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-lg font-extrabold text-[var(--ink)]">Product Description</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--muted)]">
              {listing.description}
            </p>
          </div>

          {/* Seller Reviews */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[var(--ink)]">Seller Reviews</h2>
              <span className="flex items-center gap-1 text-sm font-bold text-[var(--brand-text)] tabular-nums">
                <Star className="h-4 w-4 fill-[var(--accent)] text-[var(--accent)]" />
                {sellerRating.avgRating > 0 ? sellerRating.avgRating : 'New'} (
                {sellerRating.reviewCount})
              </span>
            </div>
            {recentSellerReviews.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--muted)]">No buyer reviews for this seller yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {recentSellerReviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-4"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--ink)]">
                        {rev.reviewerId?.name || 'Verified Buyer'}
                      </span>
                      <span className="font-bold text-[var(--accent)]">{'★'.repeat(rev.rating)}</span>
                    </div>
                    <p className="mt-1.5 text-sm text-[var(--muted)]">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Price, Actions & Seller Trust Card */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{categoryName}</Badge>
              <Badge tone={listing.condition === 'used' ? 'accent' : 'brand'}>
                {listing.condition}
              </Badge>
              {listing.status === 'sold' && <Badge tone="danger">SOLD</Badge>}
              {listing.isFeatured && <Badge tone="dark">Featured</Badge>}
            </div>

            <h1 className="mt-3 text-2xl font-extrabold leading-snug tracking-tight text-[var(--ink)]">
              {listing.title}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-[var(--brand-text)] tabular-nums">
                {formatBDT(listing.price)}
              </span>
              {listing.previousPrice && listing.previousPrice > listing.price && (
                <span className="text-base font-medium text-[var(--subtle)] line-through tabular-nums">
                  {formatBDT(listing.previousPrice)}
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-4 border-y border-[var(--border-soft)] py-3.5 text-xs text-[var(--muted)]">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[var(--brand-text)]" />
                {listing.location}
              </span>
              <span className="flex items-center gap-1.5 tabular-nums">
                <Eye className="h-4 w-4 text-[var(--brand-text)]" />
                {listing.views} views
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[var(--brand-text)]" />
                {new Date(listing.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </div>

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
                    onClick={handleMessageSeller}
                    disabled={startingChat}
                  >
                    <MessageSquare className="h-4 w-4" />
                    {startingChat ? 'Opening...' : 'Message Seller'}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={handleToggleWishlist}
                  className={isOwner ? 'col-span-2' : ''}
                >
                  <Heart
                    className={
                      isSaved ? 'h-4 w-4 fill-[var(--accent)] text-[var(--accent)]' : 'h-4 w-4'
                    }
                  />
                  {isSaved ? 'Saved' : 'Save Wishlist'}
                </Button>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-[var(--brand-soft)]/70 p-3.5 text-xs text-[var(--brand-text)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Bechedaw Buyer Protection:</strong> Price is verified server-side via Stripe
                or SSLCommerz. Confirm delivery after receiving your product.
              </span>
            </div>
          </div>

          {/* Seller Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">
              Verified Seller
            </div>
            <div className="mt-3 flex items-center gap-3.5">
              {listing.sellerId?.profileImage ? (
                <img
                  src={listing.sellerId.profileImage}
                  alt={listing.sellerId.name || 'Seller'}
                  className="h-12 w-12 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand)] text-sm font-extrabold text-[var(--brand-ink)]">
                  {(listing.sellerId?.name || 'S').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-base font-extrabold text-[var(--ink)]">
                  <span className="truncate">
                    {listing.sellerId?.businessName || listing.sellerId?.name}
                  </span>
                  {listing.sellerId?.sellerStatus === 'approved' && (
                    <BadgeCheck className="h-4 w-4 shrink-0 text-[var(--brand-text)]" />
                  )}
                </div>
                <div className="text-xs text-[var(--muted)]">
                  {listing.sellerId?.address || listing.location}
                </div>
              </div>
            </div>
            {listing.sellerId?.businessDescription && (
              <p className="mt-3 text-xs leading-relaxed text-[var(--muted)]">
                {listing.sellerId.businessDescription}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
