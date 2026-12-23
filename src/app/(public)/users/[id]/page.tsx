'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Calendar,
  Package,
  ShieldCheck,
  Star,
  Store,
  User as UserIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { ListingCard } from '@/components/listings/ListingCard';
import { VerifiedAvatarMark, VerifiedPill, VerifiedSeal } from '@/components/shared/VerifiedBadge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import { formatDateLocale } from '@/lib/i18n';
import type { Listing, Review } from '@/types';

interface PublicProfileResponse {
  profile: {
    _id: string;
    name: string;
    profileImage?: string;
    role: 'admin' | 'user' | 'seller';
    sellerStatus: 'pending' | 'approved' | 'rejected' | null;
    businessName?: string;
    businessDescription?: string;
    isIdentityVerified: boolean;
    verificationStatus: string;
    identityVerifiedAt?: string | null;
    createdAt: string;
  };
  stats: {
    activeListings: number;
    completedTrades: number;
    avgRating: number;
    reviewCount: number;
    followerCount?: number;
  };
  isFollowing?: boolean;
  listings: Listing[];
  recentReviews: Review[];
}

export default function PublicProfilePage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const { lang, tr } = useLanguage();

  const [data, setData] = useState<PublicProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [togglingFollow, setTogglingFollow] = useState(false);

  useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    apiFetch<{ success: boolean; data: PublicProfileResponse }>(`/users/public/${params.id}`)
      .then((res) => {
        setData(res.data);
        setFollowing(Boolean(res.data?.isFollowing));
        setFollowerCount(res.data?.stats?.followerCount || 0);
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [params?.id]);

  const handleToggleFollow = async () => {
    if (!user) {
      toast.info(
        tr('Please log in to follow sellers for new listing alerts.', 'সেলার ফলো করতে লগইন করুন।'),
      );
      return;
    }
    if (!params?.id || togglingFollow) return;
    setTogglingFollow(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: { following: boolean; followerCount: number };
      }>(`/users/follow/${params.id}`, { method: 'POST' });
      setFollowing(res.data.following);
      setFollowerCount(res.data.followerCount);
      toast.success(
        res.data.following
          ? tr('Following! You will get alerts on new drops.', 'ফলো করা হয়েছে! নতুন পণ্য এলে নোটিফিকেশন পাবেন।')
          : tr('Unfollowed seller.', 'আনফলো করা হয়েছে।'),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Could not update follow status', 'ব্যর্থ হয়েছে'));
    } finally {
      setTogglingFollow(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1200px] space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-56 w-full rounded-[26px]" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="hidden h-72 rounded-2xl lg:block" />
        </div>
      </div>
    );
  }

  if (!data?.profile) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-extrabold text-[var(--ink)]">
          {tr('Profile not found', 'প্রোফাইল পাওয়া যায়নি')}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {tr('This account may not exist or has been suspended.', 'এই অ্যাকাউন্টটি পাওয়া যায়নি বা স্থগিত করা হয়েছে।')}
        </p>
        <Link href="/listings" className="mt-6 inline-block">
          <Button>{tr('Back to Marketplace', 'মার্কেটপ্লেসে ফিরুন')}</Button>
        </Link>
      </div>
    );
  }

  const { profile, stats, listings, recentReviews } = data;
  const isVerified = Boolean(profile.isIdentityVerified);
  const displayName = profile.businessName || profile.name;
  const initials = displayName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-[1200px] space-y-7 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/listings"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted)] hover:text-[var(--brand-text)]"
      >
        <ArrowLeft className="h-4 w-4" /> {tr('Back to Marketplace', 'মার্কেটপ্লেসে ফিরুন')}
      </Link>

      {/* Hero Profile Banner — DRAMATICALLY DIFFERENT for Verified vs Unverified */}
      <div
        className={`relative overflow-hidden rounded-[28px] p-6 sm:p-8 ${
          isVerified
            ? 'panel-forest border-2 border-[#F2B142]/70 text-white shadow-[0_24px_56px_rgba(16,50,44,0.28)]'
            : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] shadow-[var(--shadow-card)]'
        }`}
      >
        {isVerified && (
          <>
            <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#F2B142]/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-12 h-60 w-60 rounded-full bg-[#32C2A2]/15 blur-3xl" />
          </>
        )}

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative w-fit shrink-0">
              {profile.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={displayName}
                  className={`h-24 w-24 rounded-full object-cover shadow-lg ${
                    isVerified
                      ? 'border-4 border-[#F2B142] ring-4 ring-[#32C2A2]/45'
                      : 'border-4 border-[var(--band)]'
                  }`}
                />
              ) : (
                <div
                  className={`flex h-24 w-24 items-center justify-center rounded-full text-2xl font-extrabold shadow-lg ${
                    isVerified
                      ? 'border-4 border-[#F2B142] bg-[#32C2A2] text-[#06211B] ring-4 ring-[#32C2A2]/35'
                      : 'border-4 border-[var(--band)] bg-[var(--brand-soft)] text-[var(--brand-text)]'
                  }`}
                >
                  {initials}
                </div>
              )}
              {isVerified && (
                <VerifiedAvatarMark size="lg" className="absolute bottom-0 right-0" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider ${
                    isVerified
                      ? 'border border-[#32C2A2]/35 bg-[#32C2A2]/15 text-[#5CE0C1]'
                      : 'border border-[var(--border)] bg-[var(--band)] text-[var(--muted)]'
                  }`}
                >
                  {profile.role === 'seller' ? (
                    <>
                      <Store className="h-3 w-3" /> {tr('Seller', 'সেলার')}
                    </>
                  ) : (
                    <>
                      <UserIcon className="h-3 w-3" /> {tr('Buyer', 'ক্রেতা')}
                    </>
                  )}
                </span>

                {isVerified ? (
                  <VerifiedPill
                    variant="dark"
                    label={tr('Official NID Verified Member', 'অফিসিয়াল NID ভেরিফায়েড সদস্য')}
                  />
                ) : (
                  <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--band)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--muted)]">
                    {tr('Unverified Identity', 'পরিচয় ভেরিফায়েড নয়')}
                  </span>
                )}
              </div>

              <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {displayName}
              </h1>
              {profile.businessName && (
                <p
                  className={`text-sm font-semibold ${
                    isVerified ? 'text-[#A9C4BC]' : 'text-[var(--muted)]'
                  }`}
                >
                  {profile.name}
                </p>
              )}

              {profile.businessDescription && (
                <p
                  className={`mt-2 max-w-xl text-sm leading-relaxed ${
                    isVerified ? 'text-[#D5E6E1]' : 'text-[var(--muted)]'
                  }`}
                >
                  {profile.businessDescription}
                </p>
              )}

              <div
                className={`mt-3 flex flex-wrap items-center gap-4 text-xs font-medium ${
                  isVerified ? 'text-[#A9C4BC]' : 'text-[var(--muted)]'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {tr('Joined', 'যোগদান')} {formatDateLocale(profile.createdAt, lang)}
                </span>
                <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                  <Bell className="h-3.5 w-3.5" />
                  {followerCount} {tr(followerCount === 1 ? 'follower' : 'followers', 'ফলোয়ার')}
                </span>
                {isVerified && profile.identityVerifiedAt && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[#F6CA70]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {tr('NID verified on', 'NID যাচাই:')} {formatDateLocale(profile.identityVerifiedAt, lang)}
                  </span>
                )}
              </div>

              {user?._id !== profile._id && (
                <div className="mt-4">
                  <button
                    type="button"
                    disabled={togglingFollow}
                    onClick={() => void handleToggleFollow()}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition active:scale-95 disabled:opacity-60 ${
                      following
                        ? isVerified
                          ? 'border border-white/30 bg-white/12 text-white hover:bg-white/20'
                          : 'border border-[var(--border)] bg-[var(--band)] text-[var(--ink)] hover:bg-[var(--surface-soft)]'
                        : isVerified
                          ? 'bg-[#F2B142] text-[#352203] shadow-sm hover:brightness-105'
                          : 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-sm hover:brightness-105'
                    }`}
                  >
                    {following ? (
                      <>
                        <BellOff className="h-3.5 w-3.5" />
                        {tr('Following · Alerts On', 'ফলোয়িং · অ্যালার্ট চালু')}
                      </>
                    ) : (
                      <>
                        <Bell className="h-3.5 w-3.5" />
                        {tr('Follow for New Drops', 'নতুন পণ্যের অ্যালার্ট পান')}
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Official Engraved Trust Seal */}
          {isVerified && (
            <div className="flex shrink-0 flex-col items-center gap-1 rounded-2xl border border-[#F2B142]/35 bg-white/[0.06] px-5 py-4 backdrop-blur-sm">
              <VerifiedSeal size={84} />
              <span className="text-[10.5px] font-bold text-[#D5E6E1]">
                {tr('Admin Checked NID', 'অ্যাডমিন যাচাইকৃত NID')}
              </span>
            </div>
          )}
        </div>

        {/* Bottom Stats Bar */}
        <div
          className={`mt-6 grid grid-cols-3 gap-3 border-t pt-5 ${
            isVerified ? 'border-white/12' : 'border-[var(--border-soft)]'
          }`}
        >
          <div>
            <div
              className={`font-price text-xl font-extrabold sm:text-2xl ${
                isVerified ? 'text-white' : 'text-[var(--ink)]'
              }`}
            >
              {stats.avgRating > 0 ? `${stats.avgRating.toFixed(1)} ★` : tr('New', 'নতুন')}
            </div>
            <div
              className={`text-[11px] font-semibold ${
                isVerified ? 'text-[#A9C4BC]' : 'text-[var(--muted)]'
              }`}
            >
              {stats.reviewCount} {tr('verified reviews', 'রিভিউ')}
            </div>
          </div>
          <div>
            <div
              className={`font-price text-xl font-extrabold sm:text-2xl ${
                isVerified ? 'text-white' : 'text-[var(--ink)]'
              }`}
            >
              {stats.activeListings}
            </div>
            <div
              className={`text-[11px] font-semibold ${
                isVerified ? 'text-[#A9C4BC]' : 'text-[var(--muted)]'
              }`}
            >
              {tr('active listings', 'সক্রিয় পণ্য')}
            </div>
          </div>
          <div>
            <div
              className={`font-price text-xl font-extrabold sm:text-2xl ${
                isVerified ? 'text-[#5CE0C1]' : 'text-[var(--brand-text)]'
              }`}
            >
              {stats.completedTrades}
            </div>
            <div
              className={`text-[11px] font-semibold ${
                isVerified ? 'text-[#A9C4BC]' : 'text-[var(--muted)]'
              }`}
            >
              {tr('completed trades', 'সফল লেনদেন')}
            </div>
          </div>
        </div>
      </div>

      {/* Active Listings */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Package className="h-5 w-5 text-[var(--brand-text)]" />
          <h2 className="font-display text-xl font-extrabold text-[var(--ink)]">
            {tr('Active Listings', 'সক্রিয় লিস্টিং')} ({listings.length})
          </h2>
        </div>

        {listings.length === 0 ? (
          <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
            {tr('No active listings at the moment.', 'এই মুহূর্তে কোনো সক্রিয় লিস্টিং নেই।')}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-3">
            {listings.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>
        )}
      </section>

      {/* Reviews */}
      {recentReviews.length > 0 && (
        <section>
          <div className="mb-4 flex items-center gap-2">
            <Star className="h-5 w-5 fill-[var(--honey)] text-[var(--honey)]" />
            <h2 className="font-display text-xl font-extrabold text-[var(--ink)]">
              {tr('Verified Delivery Reviews', 'ভেরিফায়েড ডেলিভারি রিভিউ')} ({recentReviews.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {recentReviews.map((rev) => (
              <div
                key={rev._id}
                className="rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[var(--ink)]">
                      {rev.reviewerId?.name || 'Verified Buyer'}
                    </span>
                    {rev.reviewerId?.isIdentityVerified && (
                      <VerifiedPill size="xs" label={tr('Verified', 'ভেরিফায়েড')} />
                    )}
                  </div>
                  <span className="text-sm font-bold text-[var(--honey)]">
                    {'★'.repeat(rev.rating)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[var(--muted)]">{rev.comment}</p>
                <div className="mt-2 text-[11px] text-[var(--subtle)]">
                  {rev.listingId?.title ? `${rev.listingId.title} · ` : ''}
                  {formatDateLocale(rev.createdAt, lang)}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
