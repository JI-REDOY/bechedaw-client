'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { RouteGuard } from '@/components/shared/RouteGuard';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import { translateCondition, translateLocation } from '@/lib/i18n';
import type { Listing, Order } from '@/types';

function CheckoutInner() {
  const params = useParams<{ listingId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { lang, tr, formatPrice } = useLanguage();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [gateway, setGateway] = useState<'stripe' | 'sslcommerz'>('stripe');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (user) {
      setFullName((v) => v || user.name || '');
      setPhone((v) => v || user.phone || '');
      setStreet((v) => v || user.address || '');
    }
  }, [user]);

  useEffect(() => {
    if (!params?.listingId) return;
    apiFetch<{ success: boolean; data: { listing: Listing } }>(`/listings/${params.listingId}`)
      .then((res) => setListing(res.data.listing))
      .catch(() => setListing(null))
      .finally(() => setLoading(false));
  }, [params?.listingId]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;

    if (!fullName.trim() || !phone.trim() || !street.trim() || !city.trim()) {
      toast.error('Please complete all required shipping fields.');
      return;
    }

    setSubmitting(true);
    try {
      // Step 1: Create server-verified order (price strictly taken from DB)
      const orderRes = await apiFetch<{ success: boolean; data: Order }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing._id,
          shippingAddress: { fullName, phone, street, area, city, notes },
        }),
      });

      const orderId = orderRes.data._id;

      // Step 2: Initialize selected payment gateway
      if (gateway === 'stripe') {
        const payRes = await apiFetch<{ success: boolean; data: { checkoutUrl: string } }>(
          '/payments/stripe/create-session',
          {
            method: 'POST',
            body: JSON.stringify({ orderId }),
          },
        );
        if (payRes.data.checkoutUrl) {
          window.location.href = payRes.data.checkoutUrl;
          return;
        }
      } else {
        const payRes = await apiFetch<{ success: boolean; data: { gatewayUrl: string } }>(
          '/payments/sslcommerz/init',
          {
            method: 'POST',
            body: JSON.stringify({ orderId }),
          },
        );
        if (payRes.data.gatewayUrl) {
          window.location.href = payRes.data.gatewayUrl;
          return;
        }
      }
      toast.error('Payment gateway did not return a redirect URL.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-extrabold">Listing not available</h1>
        <Button className="mt-4" onClick={() => router.push('/listings')}>
          Back to Listings
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={`/listings/${listing._id}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted)] hover:text-[var(--brand-text)]"
      >
        <ArrowLeft className="h-4 w-4" /> {tr('Back to Listing', 'লিস্টিংয়ে ফিরুন')}
      </Link>

      <h1 className="font-display mt-4 text-3xl font-extrabold tracking-tight text-[var(--ink)]">
        {tr('Protected Checkout', 'সুরক্ষিত চেকআউট')}
      </h1>

      <form onSubmit={handleCheckout} className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Shipping & Gateway Selection */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-extrabold text-[var(--ink)]">
              {tr('1. Shipping Details', '১. ডেলিভারি ঠিকানা')}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">Full Name *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">Phone Number *</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+8801XXXXXXXXX"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[var(--muted)]">Street Address *</label>
                <input
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="House, Road, Block"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">Area / Thana</label>
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g., Dhanmondi, Uttara"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">City *</label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[var(--muted)]">Delivery Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-base font-extrabold text-[var(--ink)]">
              {tr('2. Select Payment Gateway', '২. পেমেন্ট মাধ্যম বাছুন')}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setGateway('stripe')}
                className={`rounded-xl border-2 p-4 text-left transition-all cursor-pointer ${
                  gateway === 'stripe'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]/60'
                    : 'border-[var(--border)] bg-[var(--band)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[var(--ink)]">Stripe</span>
                  <CreditCard className="h-4 w-4 text-[var(--brand-text)]" />
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  International Cards (Visa, Mastercard) — Instant Server Verification
                </p>
              </button>

              <button
                type="button"
                onClick={() => setGateway('sslcommerz')}
                className={`rounded-xl border-2 p-4 text-left transition-all cursor-pointer ${
                  gateway === 'sslcommerz'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]/60'
                    : 'border-[var(--border)] bg-[var(--band)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[var(--ink)]">SSLCommerz</span>
                  <ShieldCheck className="h-4 w-4 text-[var(--brand-text)]" />
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  bKash, Nagad, Rocket &amp; Local BD Bank Cards (BDT)
                </p>
              </button>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-base font-extrabold text-[var(--ink)]">
              {tr('Order Summary', 'অর্ডার সারাংশ')}
            </h2>
            <div className="mt-4 flex gap-3.5 border-b border-[var(--border-soft)] pb-4">
              <img
                src={listing.images[0]}
                alt={listing.title}
                className="h-20 w-20 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <div className="line-clamp-2 text-sm font-bold text-[var(--ink)]">{listing.title}</div>
                <div className="mt-1 text-xs text-[var(--muted)]">
                  {tr('Condition:', 'অবস্থা:')}{' '}
                  <strong>{translateCondition(listing.condition, lang)}</strong>
                </div>
                <div className="text-xs text-[var(--muted)]">
                  {translateLocation(listing.location, lang)}
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-[var(--muted)]">
                <span>{tr('Item Price (DB Verified)', 'পণ্যের দাম (যাচাইকৃত)')}</span>
                <span className="font-price font-semibold text-[var(--ink)]">
                  {formatPrice(listing.price)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--muted)]">
                <span>{tr('Platform Protection Fee', 'সুরক্ষা ফি')}</span>
                <span className="font-semibold text-[var(--brand-text)]">
                  {tr('Free', 'ফ্রি')}
                </span>
              </div>
              <div className="flex justify-between border-t border-[var(--border-soft)] pt-3 text-base font-extrabold text-[var(--ink)]">
                <span>{tr('Total Payable', 'মোট প্রদেয়')}</span>
                <span className="font-price text-[var(--brand-text)]">
                  {formatPrice(listing.price)}
                </span>
              </div>
            </div>

            <Button size="lg" type="submit" disabled={submitting} className="mt-6 w-full">
              <Lock className="h-4 w-4" />
              {submitting
                ? tr('Connecting to Gateway...', 'গেটওয়েতে যুক্ত হচ্ছে...')
                : tr(
                    `Pay ${formatPrice(listing.price)} via ${gateway === 'stripe' ? 'Stripe' : 'SSLCommerz'}`,
                    `${gateway === 'stripe' ? 'Stripe' : 'SSLCommerz'} দিয়ে ${formatPrice(listing.price)} পে করুন`,
                  )}
            </Button>

            <p className="mt-3 text-center text-[11px] text-[var(--muted)]">
              Prices are retrieved directly from the backend database to prevent tampering.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <RouteGuard>
      <CheckoutInner />
    </RouteGuard>
  );
}
