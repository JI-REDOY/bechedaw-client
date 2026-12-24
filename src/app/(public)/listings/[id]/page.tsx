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
  Clock,
  Eye,
  Flag,
  Handshake,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { Badge } from '@/components/ui/Badge';
import { VerifiedAvatarMark, VerifiedPill } from '@/components/shared/VerifiedBadge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDateLocale, toBanglaDigits, translateCategory, translateCondition, translateLocation } from '@/lib/i18n';
import type { Category, Listing, Offer, ReportReason, Review } from '@/types';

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
  const { user, updateWishlist } = useAuth();
  const { lang, tr, formatPrice } = useLanguage();
  const num = (v: number | string) => (lang === 'bn' ? toBanglaDigits(v) : String(v));

  const [data, setData] = useState<ListingDetailResponse | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [infoTab, setInfoTab] = useState<'description' | 'reviews'>('description');
  const [loading, setLoading] = useState(true);
  const [startingChat, setStartingChat] = useState(false);
  const [togglingWishlist, setTogglingWishlist] = useState(false);
  const [reservedSec, setReservedSec] = useState(0);
  const [myOffer, setMyOffer] = useState<Offer | null>(null);
  const [offerOpen, setOfferOpen] = useState(false);
  const [offerAmount, setOfferAmount] = useState('');
  const [offerNote, setOfferNote] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('fake');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    if (!params?.id || !user) {
      setMyOffer(null);
      return;
    }
    const loadMyOffer = () => {
      apiFetch<{ success: boolean; data: Offer | null }>(`/offers/listing/${params.id}`, {
        cache: 'no-store',
      })
        .then((res) => setMyOffer(res.data || null))
        .catch(() => setMyOffer(null));
    };
    loadMyOffer();
    window.addEventListener('bechedaw:data-updated', loadMyOffer);
    window.addEventListener('bechedaw:sync-tick', loadMyOffer);
    return () => {
      window.removeEventListener('bechedaw:data-updated', loadMyOffer);
      window.removeEventListener('bechedaw:sync-tick', loadMyOffer);
    };
  }, [params?.id, user]);

  // Live update listing status (e.g. turns SOLD immediately if another buyer pays!)
  useEffect(() => {
    if (!params?.id) return;
    const onListingUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ listingId?: string; status?: string }>).detail;
      if (detail?.listingId === params.id && detail.status) {
        setData((prev) =>
          prev ? { ...prev, listing: { ...prev.listing, status: detail.status as Listing['status'] } } : prev,
        );
      }
    };
    window.addEventListener('bechedaw:listing-updated', onListingUpdated);
    return () => window.removeEventListener('bechedaw:listing-updated', onListingUpdated);
  }, [params?.id]);

  useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    setSelectedImage(0);
    apiFetch<{ success: boolean; data: ListingDetailResponse }>(`/listings/${params.id}`, {
      cache: 'no-store',
    })
      .then((res) => {
        setData(res.data);
        setReservedSec(
          res.data.listing.paymentReserved ? res.data.listing.reservedSecondsLeft || 0 : 0,
        );
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [params?.id]);

  useEffect(() => {
    if (reservedSec <= 0) return;
    const t = window.setInterval(() => {
      setReservedSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [reservedSec]);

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
          {tr('Listing not found', 'লিস্টিং পাওয়া যায়নি')}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {tr(
            'This listing may have been removed or is still awaiting moderation.',
            'এই লিস্টিংটি সরিয়ে ফেলা হয়েছে অথবা এখনো অনুমোদনের অপেক্ষায় আছে।',
          )}
        </p>
        <Link href="/listings" className="mt-6 inline-block">
          <Button>{tr('Back to Browse Listings', 'লিস্টিং পেজে ফিরে যান')}</Button>
        </Link>
      </div>
    );
  }

  const { listing, sellerRating, recentSellerReviews } = data;
  const categoryName =
    typeof listing.categoryId === 'object' ? (listing.categoryId as Category).name : 'Marketplace';
  const categorySlug =
    typeof listing.categoryId === 'object' ? (listing.categoryId as Category).slug : '';
  const listingIdStr = String(listing._id);
  const isSaved = Boolean(user?.wishlist?.some((id) => String(id) === listingIdStr));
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
      toast.info(tr('Please log in to save favorites.', 'উইশলিস্টে সেভ করতে লগইন করুন।'));
      router.push(`/login?next=/listings/${listingIdStr}`);
      return;
    }
    if (togglingWishlist) return;
    const prevSaved = isSaved;
    const prevWishlist = user.wishlist ? user.wishlist.map(String) : [];
    const optimisticWishlist = prevSaved
      ? prevWishlist.filter((id) => id !== listingIdStr)
      : Array.from(new Set([...prevWishlist, listingIdStr]));
    setTogglingWishlist(true);
    updateWishlist(optimisticWishlist);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { saved: boolean; wishlist?: string[] };
      }>(`/users/wishlist/${listingIdStr}`, { method: 'POST' });
      if (Array.isArray(res.data.wishlist)) {
        updateWishlist(res.data.wishlist.map(String));
      }
      toast.success(
        res.data.saved
          ? tr('Saved to wishlist', 'উইশলিস্টে যুক্ত হয়েছে')
          : tr('Removed from wishlist', 'উইশলিস্ট থেকে সরানো হয়েছে'),
      );
    } catch {
      updateWishlist(prevWishlist);
      toast.error(tr('Failed to update wishlist', 'উইশলিস্ট আপডেট করা যায়নি'));
    } finally {
      setTogglingWishlist(false);
    }
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.info(tr('Please log in to make an offer.', 'অফার করতে লগইন করুন।'));
      router.push(`/login?next=/listings/${listing._id}`);
      return;
    }
    setSubmittingOffer(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Offer }>('/offers', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing._id,
          offeredPrice: Number(offerAmount),
          buyerNote: offerNote,
        }),
      });
      setMyOffer(res.data);
      setOfferOpen(false);
      setOfferNote('');
      toast.success(tr('Offer sent to seller!', 'সেলারের কাছে অফার পাঠানো হয়েছে!'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Could not submit offer', 'অফার পাঠানো যায়নি'));
    } finally {
      setSubmittingOffer(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.info(tr('Please log in to report a listing.', 'রিপোর্ট করতে লগইন করুন।'));
      router.push(`/login?next=/listings/${listing._id}`);
      return;
    }
    setSubmittingReport(true);
    try {
      await apiFetch('/reports', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing._id,
          reason: reportReason,
          details: reportDetails,
        }),
      });
      setReportOpen(false);
      setReportDetails('');
      toast.success(tr('Report sent to Admin review queue.', 'রিপোর্টটি অ্যাডমিন রিভিউ কিউতে পাঠানো হয়েছে।'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Could not submit report', 'রিপোর্ট পাঠানো যায়নি'));
    } finally {
      setSubmittingReport(false);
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
            <ArrowLeft className="h-4 w-4" /> {tr('Back to Listings', 'লিস্টিংয়ে ফিরুন')}
          </Link>
          <span className="text-[var(--border)]">/</span>
          {categorySlug ? (
            <Link
              href={`/categories/${categorySlug}`}
              className="truncate font-semibold text-[var(--brand-text)] hover:underline"
            >
              {translateCategory(categoryName, lang)}
            </Link>
          ) : (
            <span className="truncate font-semibold text-[var(--brand-text)]">
              {translateCategory(categoryName, lang)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 text-[11.5px] font-semibold text-[var(--muted)] tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3.5 w-3.5 text-[var(--brand-text)]" />
            {num(listing.views)} {tr('views', 'বার দেখা হয়েছে')}
          </span>
          <span className="hidden h-3 w-px bg-[var(--border)] sm:inline-block" />
          <span className="hidden sm:inline-flex sm:items-center sm:gap-1">
            <Calendar className="h-3.5 w-3.5 text-[var(--brand-text)]" />
            {formatDateLocale(listing.createdAt, lang)}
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
                  {translateCondition(listing.condition, lang)}
                </span>
                {hasPriceDrop && dropPercent > 0 && (
                  <span className="rounded-full bg-[var(--terra)] px-2.5 py-1 text-[11px] font-bold text-white">
                    -{num(dropPercent)}% {tr('OFF', 'ছাড়')}
                  </span>
                )}
                {listing.isFeatured && (
                  <span className="rounded-full bg-[#102B26]/85 px-2.5 py-1 text-[11px] font-bold text-[#F5C76A] backdrop-blur-md">
                    ★ {tr('Featured', 'ফিচার্ড')}
                  </span>
                )}
              </div>

              {/* Top-right heart button */}
              <button
                type="button"
                onClick={handleToggleWishlist}
                disabled={togglingWishlist}
                aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={isSaved}
                className={`absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full shadow-sm backdrop-blur-md transition-all hover:scale-105 active:scale-95 disabled:opacity-70 ${
                  isSaved
                    ? 'border border-[#C84D31]/30 bg-[#FCECE5]/95 text-[#C84D31] dark:bg-[#3A1E17]/90 dark:text-[#F07D62]'
                    : 'bg-[var(--glass)] text-[var(--ink)]'
                }`}
              >
                <Heart
                  className={
                    isSaved
                      ? 'h-4 w-4 fill-current text-current'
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
                    { key: 'description', label: tr('Description', 'বিবরণ') },
                    { key: 'reviews', label: tr(`Seller Reviews (${sellerRating.reviewCount})`, `সেলার রিভিউ (${num(sellerRating.reviewCount)})`) },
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
                <Badge tone="brand">{translateCategory(categoryName, lang)}</Badge>
                <Badge tone={listing.condition === 'used' ? 'accent' : 'neutral'}>
                  {translateCondition(listing.condition, lang)}
                </Badge>
                {listing.status === 'sold' && <Badge tone="danger">{tr('SOLD', 'বিক্রিত')}</Badge>}
              </div>

              <h1 className="font-display mt-3 text-xl font-extrabold leading-snug tracking-[-0.025em] text-[var(--ink)] sm:text-[24px] lg:line-clamp-2">
                {listing.title}
              </h1>

              {/* Price Block */}
              <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
                <span className="font-price text-3xl font-extrabold text-[var(--brand-text)] sm:text-[34px]">
                  {formatPrice(listing.price)}
                </span>
                {hasPriceDrop && listing.previousPrice && (
                  <>
                    <span className="font-price text-base font-medium text-[var(--subtle)] line-through">
                      {formatPrice(listing.previousPrice)}
                    </span>
                    <span className="rounded-full bg-[var(--terra-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--terra)]">
                      {tr(`Save ${formatPrice(listing.previousPrice - listing.price)}`, `সাশ্রয় ${formatPrice(listing.previousPrice - listing.price)}`)}
                    </span>
                  </>
                )}
              </div>

              {/* Clean Compact Specs Grid */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-soft)] bg-[var(--band)] p-3 text-xs">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    {tr('Location', 'অবস্থান')}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1 truncate font-bold text-[var(--ink)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--brand-text)]" />
                    <span className="truncate">{translateLocation(listing.location, lang)}</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    {tr('Condition', 'অবস্থা')}
                  </div>
                  <div className="mt-0.5 font-bold text-[var(--ink)]">
                    {translateCondition(listing.condition, lang)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    {tr('Status', 'স্ট্যাটাস')}
                  </div>
                  <div className="mt-0.5 font-bold text-[var(--brand-text)]">
                    {listing.status === 'sold' ? tr('Sold Out', 'বিক্রিত') : tr('Available Now', 'পাওয়া যাচ্ছে')}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    {tr('Checkout', 'পেমেন্ট')}
                  </div>
                  <div className="mt-0.5 font-bold text-[var(--ink)]">Stripe / SSLCommerz</div>
                </div>
              </div>

              {/* Clean Quick-Trust Checklist */}
              <div className="mt-4 hidden space-y-2 lg:block">
                {[
                  tr('Admin-moderated listing & NID-verified seller', 'অ্যাডমিন-মডারেটেড লিস্টিং ও এনআইডি-যাচাইকৃত সেলার'),
                  tr('Server-verified price with downloadable PDF receipt', 'সার্ভার-যাচাইকৃত দাম ও ডাউনলোডযোগ্য PDF রসিদ'),
                  tr('Direct real-time in-app chat before handover', 'হ্যান্ডওভারের আগে সরাসরি রিয়েল-টাইম চ্যাট'),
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
              {/* Live Offer Banner */}
              {!isOwner && myOffer && isAvailable && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#136656]/25 bg-[#E6F2EE] px-3 py-2 text-xs text-[#0D4B3F] dark:border-[#32C2A2]/30 dark:bg-[#17362E] dark:text-[#5CE0C1]">
                  <span className="font-bold">
                    {myOffer.status === 'accepted' && myOffer.agreedPrice
                      ? tr(`Offer accepted at ${formatPrice(myOffer.agreedPrice)}!`, `অফার অনুমোদিত: ${formatPrice(myOffer.agreedPrice)}!`)
                      : myOffer.status === 'countered' && myOffer.counterPrice
                        ? tr(`Seller countered: ${formatPrice(myOffer.counterPrice)}`, `সেলার কাউন্টার: ${formatPrice(myOffer.counterPrice)}`)
                        : tr(`Pending offer: ${formatPrice(myOffer.offeredPrice)}`, `পেন্ডিং অফার: ${formatPrice(myOffer.offeredPrice)}`)}
                  </span>
                  <Link href="/dashboard/user/offers" className="shrink-0 font-extrabold underline">
                    {tr('View →', 'দেখুন →')}
                  </Link>
                </div>
              )}

              {isAvailable && !isOwner ? (
                reservedSec > 0 ? (
                  <Button size="lg" disabled className="w-full">
                    <Clock className="h-4 w-4" />
                    {tr(
                      `Payment in progress (${reservedSec}s)`,
                      `অন্য ক্রেতা পেমেন্ট করছেন (${num(reservedSec)} সে.)`,
                    )}
                  </Button>
                ) : (
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <Button size="lg" className="w-full shrink-0 sm:w-auto sm:flex-1" onClick={handleBuyNow}>
                      <ShoppingBag className="h-4 w-4" />{' '}
                      {myOffer?.status === 'accepted' && myOffer.agreedPrice
                        ? tr(`Buy @ ${formatPrice(myOffer.agreedPrice)}`, `${formatPrice(myOffer.agreedPrice)} এ কিনুন`)
                        : tr('Buy Now', 'এখনই কিনুন')}
                    </Button>
                    <Button
                      size="lg"
                      variant="honey"
                      className="w-full shrink-0 sm:w-auto"
                      onClick={() => {
                        if (!user) {
                          toast.info(tr('Please log in to make an offer.', 'দামাদামি করতে লগইন করুন।'));
                          router.push(`/login?next=/listings/${listing._id}`);
                          return;
                        }
                        setOfferAmount(String(Math.round(listing.price * 0.9)));
                        setOfferOpen(true);
                      }}
                    >
                      <Handshake className="h-4 w-4" />
                      {tr('Make Offer', 'দামাদামি')}
                    </Button>
                  </div>
                )
              ) : isOwner ? (
                <Link href={`/dashboard/seller/listings/${listing._id}/edit`} className="block">
                  <Button size="lg" variant="secondary" className="w-full">
                    {tr('Edit Your Listing', 'আপনার লিস্টিং এডিট করুন')}
                  </Button>
                </Link>
              ) : (
                <Button size="lg" disabled className="w-full">
                  {tr(`Currently Unavailable (${listing.status})`, 'এই মুহূর্তে পাওয়া যাচ্ছে না')}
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
                    {startingChat ? tr('Opening...', 'খুলছে...') : tr('Message Seller', 'মেসেজ দিন')}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="md"
                  onClick={handleToggleWishlist}
                  disabled={togglingWishlist}
                  aria-pressed={isSaved}
                  className={`${isOwner ? 'col-span-2' : ''} ${
                    isSaved
                      ? '!border-[#C84D31]/35 !bg-[#FCECE5] !text-[#C84D31] hover:!bg-[#F9E1D6] dark:!border-[#C84D31]/40 dark:!bg-[#341A15] dark:!text-[#F07D62]'
                      : ''
                  }`}
                >
                  <Heart
                    className={
                      isSaved ? 'h-4 w-4 fill-current text-current' : 'h-4 w-4'
                    }
                  />
                  {isSaved ? tr('Saved', 'সেভ করা') : tr('Save Wishlist', 'উইশলিস্টে রাখুন')}
                </Button>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--brand)]/15 bg-[var(--brand-soft)]/70 p-3 text-[11.5px] leading-snug text-[var(--brand-text)]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>{tr('Buyer Protection:', 'ক্রেতা সুরক্ষা:')}</strong>{' '}
                    {tr(
                      'Server-verified price via Stripe or SSLCommerz + PDF receipt.',
                      'Stripe/SSLCommerz-এ সার্ভার-যাচাইকৃত পেমেন্ট ও PDF রসিদ।',
                    )}
                  </span>
                  {!isOwner && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!user) {
                          toast.info(tr('Please log in to report a listing.', 'রিপোর্ট করতে লগইন করুন।'));
                          router.push(`/login?next=/listings/${listing._id}`);
                          return;
                        }
                        setReportOpen(true);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#C84D31]/30 bg-white/80 px-2.5 py-0.5 text-[10.5px] font-bold text-[#C84D31] transition hover:bg-[#C84D31] hover:text-white dark:bg-[#2A1713] dark:text-[#F07D62]"
                    >
                      <Flag className="h-3 w-3" />
                      {tr('Report', 'রিপোর্ট')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Verified Seller Card (links to Public Profile with Seal!) */}
          <div
            className={`flex shrink-0 items-center justify-between gap-3 rounded-[20px] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] ${
              listing.sellerId?.isIdentityVerified
                ? 'border-2 border-[#F2B142]/55 ring-2 ring-[#F2B142]/10'
                : 'border border-[var(--border-soft)]'
            }`}
          >
            <Link
              href={`/users/${listing.sellerId?._id}`}
              className="group flex min-w-0 flex-1 items-center gap-3"
            >
              <div className="relative shrink-0">
                {listing.sellerId?.profileImage ? (
                  <img
                    src={listing.sellerId.profileImage}
                    alt={listing.sellerId.name || 'Seller'}
                    className={`h-12 w-12 rounded-full object-cover ${
                      listing.sellerId?.isIdentityVerified
                        ? 'border-2 border-[#F2B142] ring-2 ring-[#32C2A2]/50'
                        : 'border border-[var(--border)]'
                    }`}
                  />
                ) : (
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand)] text-sm font-extrabold text-[var(--brand-ink)] ${
                      listing.sellerId?.isIdentityVerified
                        ? 'border-2 border-[#F2B142] ring-2 ring-[#32C2A2]/50'
                        : ''
                    }`}
                  >
                    {(listing.sellerId?.name || 'S').slice(0, 2).toUpperCase()}
                  </div>
                )}
                {listing.sellerId?.isIdentityVerified && (
                  <VerifiedAvatarMark size="sm" className="absolute -bottom-0.5 -right-0.5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-sm font-extrabold text-[var(--ink)] transition-colors group-hover:text-[var(--brand-text)]">
                    {listing.sellerId?.businessName || listing.sellerId?.name}
                  </span>
                  {listing.sellerId?.isIdentityVerified && (
                    <VerifiedPill variant="gold" size="xs" />
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-[var(--muted)]">
                  <span className="inline-flex items-center gap-0.5 font-bold text-[var(--ink)] tabular-nums">
                    <Star className="h-3 w-3 fill-[var(--honey)] text-[var(--honey)]" />
                    {sellerRating.avgRating > 0 ? sellerRating.avgRating.toFixed(1) : 'New'}
                  </span>
                  <span>&middot;</span>
                  <span className="truncate">{translateLocation(listing.sellerId?.address || listing.location, lang)}</span>
                </div>
                <p className="mt-0.5 truncate text-[10.5px] font-bold text-[var(--brand-text)]">
                  {tr('View profile & trust seal →', 'প্রোফাইল ও ভেরিফায়েড সিল দেখুন →')}
                </p>
              </div>
            </Link>

            {!isOwner && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleMessageSeller}
                disabled={startingChat}
                className="shrink-0"
              >
                <MessageSquare className="h-3.5 w-3.5" /> {tr('Chat', 'চ্যাট')}
              </Button>
            )}
          </div>
        </motion.div>
      </div>

      {/* Make an Offer (দামাদামি) Modal */}
      {offerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06110E]/60 p-4 backdrop-blur-xs"
          onClick={() => setOfferOpen(false)}
        >
          <form
            onSubmit={handleSubmitOffer}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-[24px] border border-[#96BFAF] bg-[var(--surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#0D4B3F] to-[#136656] px-5 py-4 text-white">
              <div>
                <h3 className="font-display text-base font-extrabold">
                  {tr('Make an Offer (দামাদামি)', 'অফার করুন (দামাদামি)')}
                </h3>
                <p className="text-[11px] text-[#BCE8DC]">
                  {tr('Asking price:', 'আসল দাম:')} {formatPrice(listing.price)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOfferOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Quick Bargain Suggestions', 'দ্রুত অফার')}
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {[5, 10, 15].map((pct) => {
                    const suggested = Math.round(listing.price * (1 - pct / 100));
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setOfferAmount(String(suggested))}
                        className="font-price cursor-pointer rounded-xl border border-[#B2CFC3] bg-[#F2FAF6] py-2 text-xs font-extrabold text-[#0D4B3F] transition hover:border-[#0D4B3F] hover:bg-[#D5ECE2] dark:border-[#2C5549] dark:bg-[#17352D] dark:text-[#5CE0C1]"
                      >
                        -{pct}% · {formatPrice(suggested)}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Your Offer Price (BDT)', 'আপনার অফার দাম (৳)')}
                </label>
                <input
                  required
                  type="number"
                  min={Math.max(50, Math.round(listing.price * 0.25))}
                  max={Math.max(50, listing.price - 1)}
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(e.target.value)}
                  className="font-price mt-1 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-base font-extrabold text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Message to seller (optional)', 'নোট (ঐচ্ছিক)')}
                </label>
                <input
                  type="text"
                  maxLength={250}
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  placeholder={tr('e.g. Ready to pick up in Dhanmondi today.', 'যেমন: আজই ধানমন্ডি থেকে নিতে পারবো।')}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="secondary" onClick={() => setOfferOpen(false)}>
                  {tr('Cancel', 'বাতিল')}
                </Button>
                <Button type="submit" disabled={submittingOffer}>
                  {submittingOffer ? tr('Sending...', 'পাঠানো হচ্ছে...') : tr('Send Offer', 'অফার পাঠান')}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Report Listing Modal */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06110E]/60 p-4 backdrop-blur-xs"
          onClick={() => setReportOpen(false)}
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-5 py-4">
              <div className="flex items-center gap-2">
                <Flag className="h-4 w-4 text-[#C84D31]" />
                <h3 className="font-display text-base font-extrabold text-[var(--ink)]">
                  {tr('Report This Listing', 'লিস্টিংটি রিপোর্ট করুন')}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[var(--band)] text-[var(--muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { key: 'fake', label: tr('Fake / Counterfeit', 'নকল পণ্য') },
                    { key: 'scam', label: tr('Suspected Scam', 'প্রতারণার সন্দেহ') },
                    { key: 'wrong_condition', label: tr('Wrong Condition', 'ভুল কন্ডিশন') },
                    { key: 'overpriced', label: tr('Misleading Price', 'ভুল দাম') },
                    { key: 'prohibited', label: tr('Prohibited Item', 'নিষিদ্ধ পণ্য') },
                    { key: 'other', label: tr('Other Issue', 'অন্যান্য') },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setReportReason(item.key)}
                    className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      reportReason === item.key
                        ? 'border-[#C84D31] bg-[#FCECE5] text-[#C84D31] dark:bg-[#3A1E17] dark:text-[#F07D62]'
                        : 'border-[var(--border)] bg-[var(--band)] text-[var(--ink)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Details (optional)', 'বিস্তারিত (ঐচ্ছিক)')}
                </label>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder={tr('Describe what seems wrong so Admin can investigate...', 'সমস্যাটি সংক্ষেপে লিখুন যাতে অ্যাডমিন যাচাই করতে পারেন...')}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={() => setReportOpen(false)}>
                  {tr('Cancel', 'বাতিল')}
                </Button>
                <Button type="submit" variant="danger" disabled={submittingReport}>
                  {submittingReport ? tr('Submitting...', 'জমা হচ্ছে...') : tr('Submit Report', 'রিপোর্ট পাঠান')}
                </Button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
