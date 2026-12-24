'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Clock, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { RouteGuard } from '@/components/shared/RouteGuard';
import { StripePaymentModal } from '@/components/payment/StripePaymentModal';
import { SslCommerzDemoModal } from '@/components/payment/SslCommerzDemoModal';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import { translateCondition, translateLocation } from '@/lib/i18n';
import type { Listing, Offer, Order } from '@/types';

function CheckoutInner() {
  const params = useParams<{ listingId: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { lang, tr, formatPrice } = useLanguage();

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [gateway, setGateway] = useState<'stripe' | 'sslcommerz'>('stripe');
  const [sslMode, setSslMode] = useState<'live' | 'sandbox' | 'demo' | 'unavailable'>('demo');
  const [reservedSec, setReservedSec] = useState(0);
  const [acceptedOffer, setAcceptedOffer] = useState<Offer | null>(null);

  const [stripeModal, setStripeModal] = useState<{
    open: boolean;
    orderId: string;
    clientSecret: string | null;
    amount: number;
    customerName: string;
    customerEmail: string;
  }>({
    open: false,
    orderId: '',
    clientSecret: null,
    amount: 0,
    customerName: '',
    customerEmail: '',
  });

  const [sslModal, setSslModal] = useState<{
    open: boolean;
    orderId: string;
    transactionId: string;
    amount: number;
    customerPhone: string;
  }>({
    open: false,
    orderId: '',
    transactionId: '',
    amount: 0,
    customerPhone: '',
  });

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

  const fetchListingFresh = React.useCallback(async () => {
    if (!params?.listingId) return;
    try {
      const res = await apiFetch<{ success: boolean; data: { listing: Listing } }>(
        `/listings/${params.listingId}`,
        { cache: 'no-store' },
      );
      setListing(res.data.listing);
      setReservedSec(
        res.data.listing.paymentReserved ? res.data.listing.reservedSecondsLeft || 0 : 0,
      );
      if (user) {
        const offerRes = await apiFetch<{ success: boolean; data: Offer | null }>(
          `/offers/listing/${params.listingId}`,
          { cache: 'no-store' },
        ).catch(() => ({ success: false, data: null }));
        if (offerRes.data?.status === 'accepted' && offerRes.data.agreedPrice) {
          setAcceptedOffer(offerRes.data);
        } else {
          setAcceptedOffer(null);
        }
      }
    } catch {
      setListing(null);
    } finally {
      setLoading(false);
    }
  }, [params?.listingId, user]);

  useEffect(() => {
    void fetchListingFresh();
  }, [fetchListingFresh]);

  useEffect(() => {
    apiFetch<{
      success: boolean;
      data: { sslcommerzMode: 'live' | 'sandbox' | 'demo' | 'unavailable' };
    }>('/payments/config')
      .then((res) => {
        if (res.data?.sslcommerzMode) setSslMode(res.data.sslcommerzMode);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (reservedSec <= 0) return;
    const t = window.setInterval(() => {
      setReservedSec((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [reservedSec]);

  const releaseHoldSilently = (orderId: string) => {
    if (!orderId) return;
    void apiFetch('/payments/release-hold', {
      method: 'POST',
      body: JSON.stringify({ orderId }),
    }).catch(() => undefined);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;

    if (!fullName.trim() || !phone.trim() || !street.trim() || !city.trim()) {
      toast.error(
        tr('Please complete all required shipping fields.', 'প্রয়োজনীয় ডেলিভারি তথ্য পূরণ করুন।'),
      );
      return;
    }

    setSubmitting(true);
    try {
      // Step 1: Create or update server-verified order (price strictly taken from DB)
      const orderRes = await apiFetch<{ success: boolean; data: Order }>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing._id,
          shippingAddress: { fullName, phone, street, area, city, notes },
        }),
      });

      const orderId = orderRes.data._id;

      // Step 2: Embedded in-app Stripe PaymentIntent modal (no redirect to stripe.com)
      if (gateway === 'stripe') {
        const payRes = await apiFetch<{
          success: boolean;
          data: {
            clientSecret: string;
            amount: number;
            customerName: string;
            customerEmail: string;
          };
        }>('/payments/stripe/create-payment-intent', {
          method: 'POST',
          body: JSON.stringify({ orderId }),
        });

        if (!payRes.data?.clientSecret) {
          throw new Error(
            tr('Could not initialize card payment form.', 'কার্ড পেমেন্ট ফর্ম চালু করা যায়নি।'),
          );
        }

        setStripeModal({
          open: true,
          orderId,
          clientSecret: payRes.data.clientSecret,
          amount: payRes.data.amount || orderRes.data.amount || listing.price,
          customerName: payRes.data.customerName || fullName,
          customerEmail: payRes.data.customerEmail || user?.email || '',
        });
        return;
      }

      // Real SSLCommerz Gateway (Sandbox / Live redirect) when configured with SSLCZ_DEMO_MODE=false
      if (sslMode === 'sandbox' || sslMode === 'live') {
        const initRes = await apiFetch<{
          success: boolean;
          data: { gatewayUrl: string; transactionId: string };
        }>('/payments/sslcommerz/init', {
          method: 'POST',
          body: JSON.stringify({ orderId }),
        });
        if (!initRes.data?.gatewayUrl) {
          throw new Error(
            tr('Could not open SSLCommerz gateway.', 'SSLCommerz গেটওয়ে চালু করা যায়নি।'),
          );
        }
        window.location.href = initRes.data.gatewayUrl;
        return;
      }

      if (sslMode === 'unavailable') {
        throw new Error(
          tr('SSLCommerz is currently unavailable. Please pay with Stripe.', 'SSLCommerz এখন বন্ধ আছে, Stripe দিয়ে পেমেন্ট করুন।'),
        );
      }

      // Fallback in-app SSLCommerz Sandbox Demo modal when SSLCZ_DEMO_MODE=true
      const demoRes = await apiFetch<{
        success: boolean;
        data: {
          orderId: string;
          transactionId: string;
          amount: number;
          customerPhone: string;
        };
      }>('/payments/sslcommerz/demo-init', {
        method: 'POST',
        body: JSON.stringify({ orderId }),
      });

      setSslModal({
        open: true,
        orderId: demoRes.data.orderId,
        transactionId: demoRes.data.transactionId,
        amount: demoRes.data.amount || listing.price,
        customerPhone: demoRes.data.customerPhone || phone,
      });
      return;
    } catch (err) {
      const msg = err instanceof Error ? err.message : tr('Checkout failed', 'চেকআউট ব্যর্থ হয়েছে');
      toast.error(msg);
      if (msg.toLowerCase().includes('another buyer') || msg.toLowerCase().includes('completing payment')) {
        void fetchListingFresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-extrabold text-[var(--ink)]">
          {tr('Listing not available', 'লিস্টিংটি পাওয়া যায়নি')}
        </h1>
        <Button className="mt-4" onClick={() => router.push('/listings')}>
          {tr('Back to Listings', 'লিস্টিংয়ে ফিরুন')}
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
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Full Name *', 'পূর্ণ নাম *')}
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Phone Number *', 'ফোন নম্বর *')}
                </label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+8801XXXXXXXXX"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Street Address *', 'বিস্তারিত ঠিকানা *')}
                </label>
                <input
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder={tr('House, Road, Block', 'বাসা, রোড, ব্লক')}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Area / Thana', 'এলাকা / থানা')}
                </label>
                <input
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder={tr('e.g., Dhanmondi, Uttara', 'যেমন: ধানমন্ডি, উত্তরা')}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('City *', 'শহর *')}
                </label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Delivery Notes (Optional)', 'ডেলিভারি নোট (ঐচ্ছিক)')}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
            <h2 className="text-base font-extrabold text-[var(--ink)]">
              {tr('2. Select Payment Gateway', '২. পেমেন্ট মাধ্যম বাছুন')}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setGateway('stripe')}
                className={`cursor-pointer rounded-xl border-2 p-4 text-left transition-all ${
                  gateway === 'stripe'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]/60'
                    : 'border-[var(--border)] bg-[var(--band)] hover:border-[var(--brand)]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[var(--ink)]">
                    {tr('Stripe Card', 'Stripe কার্ড')}
                  </span>
                  <CreditCard className="h-4 w-4 text-[var(--brand-text)]" />
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {tr(
                    'Pay right here in-app (Visa, Mastercard) — instant server verification',
                    'এখানেই অ্যাপের ভেতরে পেমেন্ট করুন (Visa, Mastercard) — তাৎক্ষণিক যাচাই',
                  )}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setGateway('sslcommerz')}
                className={`cursor-pointer rounded-xl border-2 p-4 text-left transition-all ${
                  gateway === 'sslcommerz'
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)]/60'
                    : 'border-[var(--border)] bg-[var(--band)] hover:border-[var(--brand)]/40'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[var(--ink)]">SSLCommerz</span>
                  <ShieldCheck className="h-4 w-4 text-[var(--brand-text)]" />
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {tr(
                    'bKash, Nagad, Rocket & Local BD Bank Cards (BDT)',
                    'বিকাশ, নগদ, রকেট ও দেশীয় ব্যাংক কার্ড (BDT)',
                  )}
                </p>
              </button>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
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
              {acceptedOffer?.agreedPrice && (
                <div className="flex justify-between text-xs text-[var(--muted)]">
                  <span>{tr('Original Listing Price', 'আসল দাম')}</span>
                  <span className="font-price line-through">{formatPrice(listing.price)}</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--muted)]">
                <span>
                  {acceptedOffer?.agreedPrice
                    ? tr('Accepted Offer Price (DB Verified)', 'অনুমোদিত অফার দাম (যাচাইকৃত)')
                    : tr('Item Price (DB Verified)', 'পণ্যের দাম (যাচাইকৃত)')}
                </span>
                <span className="font-price font-semibold text-[var(--ink)]">
                  {formatPrice(acceptedOffer?.agreedPrice || listing.price)}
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
                  {formatPrice(acceptedOffer?.agreedPrice || listing.price)}
                </span>
              </div>
            </div>

            {reservedSec > 0 && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[#F2B142]/45 bg-[#FFF5E0] px-3 py-2 text-xs font-bold text-[#6B4300] dark:bg-[#312510] dark:text-[#F6CA70]">
                <Clock className="h-4 w-4 shrink-0" />
                <span>
                  {tr(
                    `Another buyer is paying right now. Try again in ${reservedSec}s.`,
                    `অন্য একজন ক্রেতা এখন পেমেন্ট করছেন। ${reservedSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
                  )}
                </span>
              </div>
            )}

            <Button size="lg" type="submit" disabled={submitting || reservedSec > 0} className="font-price mt-6 w-full">
              {reservedSec > 0 ? (
                <>
                  <Clock className="h-4 w-4" />
                  {tr(`Payment locked (${reservedSec}s)`, `পেমেন্ট লকড (${reservedSec} সে.)`)}
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  {submitting
                    ? gateway === 'stripe'
                      ? tr('Opening Card Checkout...', 'কার্ড ফর্ম খোলা হচ্ছে...')
                      : tr('Connecting to Gateway...', 'গেটওয়েতে যুক্ত হচ্ছে...')
                    : tr(
                        `Pay ${formatPrice(acceptedOffer?.agreedPrice || listing.price)} via ${gateway === 'stripe' ? 'Stripe' : 'SSLCommerz'}`,
                        `${gateway === 'stripe' ? 'Stripe' : 'SSLCommerz'} দিয়ে ${formatPrice(acceptedOffer?.agreedPrice || listing.price)} পে করুন`,
                      )}
                </>
              )}
            </Button>

            <p className="mt-3 text-center text-[11px] text-[var(--muted)]">
              {tr(
                gateway === 'stripe'
                  ? 'Card entry opens inside this page — no redirect to external sites.'
                  : 'Prices are retrieved directly from the backend database to prevent tampering.',
                gateway === 'stripe'
                  ? 'কার্ড ফর্ম এই পেজেই খুলবে — বাইরে রিডাইরেক্ট হবে না।'
                  : 'দাম সরাসরি সার্ভার ডেটাবেস থেকে নেওয়া হয় যাতে কোনো পরিবর্তন সম্ভব না হয়।',
              )}
            </p>
          </div>
        </div>
      </form>

      <StripePaymentModal
        open={stripeModal.open}
        orderId={stripeModal.orderId}
        itemTitle={listing.title}
        itemImage={listing.images[0]}
        amount={stripeModal.amount || listing.price}
        customerName={stripeModal.customerName}
        customerEmail={stripeModal.customerEmail}
        clientSecret={stripeModal.clientSecret}
        onClose={() => {
          const closingOrderId = stripeModal.orderId;
          setStripeModal((prev) => ({ ...prev, open: false, clientSecret: null }));
          releaseHoldSilently(closingOrderId);
        }}
        onSuccess={({ orderId, transactionId }) => {
          setStripeModal((prev) => ({ ...prev, open: false, clientSecret: null }));
          router.push(
            `/checkout/success?provider=stripe&orderId=${encodeURIComponent(orderId)}&tranId=${encodeURIComponent(transactionId)}`,
          );
        }}
      />

      <SslCommerzDemoModal
        open={sslModal.open}
        orderId={sslModal.orderId}
        transactionId={sslModal.transactionId}
        amount={sslModal.amount || listing.price}
        itemTitle={listing.title}
        customerPhone={sslModal.customerPhone || phone}
        onClose={() => {
          const closingOrderId = sslModal.orderId;
          setSslModal((prev) => ({ ...prev, open: false }));
          releaseHoldSilently(closingOrderId);
        }}
        onFail={(orderId) => {
          setSslModal((prev) => ({ ...prev, open: false }));
          router.push(`/checkout/failed?provider=sslcommerz&orderId=${encodeURIComponent(orderId)}`);
        }}
        onSuccess={({ orderId, transactionId }) => {
          setSslModal((prev) => ({ ...prev, open: false }));
          router.push(
            `/checkout/success?provider=sslcommerz&orderId=${encodeURIComponent(orderId)}&tranId=${encodeURIComponent(transactionId)}`,
          );
        }}
      />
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
