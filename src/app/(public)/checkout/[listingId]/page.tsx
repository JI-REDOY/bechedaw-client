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
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/utils';
import type { Listing, Order } from '@/types';

function CheckoutInner() {
  const params = useParams<{ listingId: string }>();
  const router = useRouter();
  const { user } = useAuth();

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
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5B645F] hover:text-[#0E5A46]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Listing
      </Link>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#141917]">
        Protected Checkout
      </h1>

      <form onSubmit={handleCheckout} className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Shipping & Gateway Selection */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6">
            <h2 className="text-base font-extrabold text-[#141917]">1. Shipping Details</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-[#5B645F]">Full Name *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5B645F]">Phone Number *</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+8801XXXXXXXXX"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#5B645F]">Street Address *</label>
                <input
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="House, Road, Block"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5B645F]">Area / Thana</label>
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g., Dhanmondi, Uttara"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[#5B645F]">City *</label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#5B645F]">Delivery Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] p-3 text-sm focus:border-[#0E5A46] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6">
            <h2 className="text-base font-extrabold text-[#141917]">2. Select Payment Gateway</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setGateway('stripe')}
                className={`rounded-xl border-2 p-4 text-left transition-all cursor-pointer ${
                  gateway === 'stripe'
                    ? 'border-[#0E5A46] bg-[#E6F2EE]/50'
                    : 'border-[#E4DFD4] bg-[#F7F5F0]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#141917]">Stripe</span>
                  <CreditCard className="h-4 w-4 text-[#0E5A46]" />
                </div>
                <p className="mt-1 text-xs text-[#5B645F]">
                  International Cards (Visa, Mastercard) — Instant Server Verification
                </p>
              </button>

              <button
                type="button"
                onClick={() => setGateway('sslcommerz')}
                className={`rounded-xl border-2 p-4 text-left transition-all cursor-pointer ${
                  gateway === 'sslcommerz'
                    ? 'border-[#0E5A46] bg-[#E6F2EE]/50'
                    : 'border-[#E4DFD4] bg-[#F7F5F0]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#141917]">SSLCommerz</span>
                  <ShieldCheck className="h-4 w-4 text-[#0E5A46]" />
                </div>
                <p className="mt-1 text-xs text-[#5B645F]">
                  bKash, Nagad, Rocket &amp; Local BD Bank Cards (BDT)
                </p>
              </button>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-[#E4DFD4] bg-white p-6">
            <h2 className="text-base font-extrabold text-[#141917]">Order Summary</h2>
            <div className="mt-4 flex gap-3.5 border-b border-[#EFECE5] pb-4">
              <img
                src={listing.images[0]}
                alt={listing.title}
                className="h-20 w-20 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <div className="line-clamp-2 text-sm font-bold text-[#141917]">{listing.title}</div>
                <div className="mt-1 text-xs text-[#5B645F]">
                  Condition: <strong className="capitalize">{listing.condition}</strong>
                </div>
                <div className="text-xs text-[#5B645F]">{listing.location}</div>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm tabular-nums">
              <div className="flex justify-between text-[#5B645F]">
                <span>Item Price (DB Verified)</span>
                <span className="font-semibold text-[#141917]">{formatBDT(listing.price)}</span>
              </div>
              <div className="flex justify-between text-[#5B645F]">
                <span>Platform Protection Fee</span>
                <span className="font-semibold text-[#0E5A46]">Free</span>
              </div>
              <div className="flex justify-between border-t border-[#EFECE5] pt-3 text-base font-extrabold text-[#141917]">
                <span>Total Payable</span>
                <span className="text-[#0E5A46]">{formatBDT(listing.price)}</span>
              </div>
            </div>

            <Button size="lg" type="submit" disabled={submitting} className="mt-6 w-full">
              <Lock className="h-4 w-4" />
              {submitting
                ? 'Connecting to Gateway...'
                : `Pay ${formatBDT(listing.price)} via ${gateway === 'stripe' ? 'Stripe' : 'SSLCommerz'}`}
            </Button>

            <p className="mt-3 text-center text-[11px] text-[#5B645F]">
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
