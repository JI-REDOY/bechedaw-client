'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Check, Handshake, MessageSquare, ShoppingBag, X } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useHighlightParam } from '@/hooks/useHighlightParam';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { apiFetch } from '@/lib/api';
import { toBanglaDigits } from '@/lib/i18n';
import type { Offer } from '@/types';

const MAX_COUNTERS = 5;

const STATUS_TONE: Record<string, 'brand' | 'accent' | 'danger' | 'neutral'> = {
  accepted: 'brand',
  countered: 'accent',
  pending: 'neutral',
  declined: 'danger',
  cancelled: 'neutral',
  used: 'brand',
};

export default function BuyerOffersPage() {
  const { lang, tr, formatPrice } = useLanguage();
  const num = (v: number | string) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [counterTarget, setCounterTarget] = useState<Offer | null>(null);
  const [cancelWarnTarget, setCancelWarnTarget] = useState<Offer | null>(null);
  const [counterPrice, setCounterPrice] = useState('');
  const [buyerNote, setBuyerNote] = useState('');
  const highlightId = useHighlightParam(!loading);

  const loadOffers = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; data: Offer[] }>('/offers/my-sent');
      setOffers(res.data || []);
    } catch {
      setOffers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers]);
  useLiveRefresh(loadOffers);

  const handleAction = async (
    id: string,
    action: 'accept_counter' | 'counter' | 'cancel',
    extra?: { counterPrice?: number; buyerNote?: string },
  ) => {
    setActingId(id);
    try {
      const res = await apiFetch<{
        success: boolean;
        message?: string;
        violationWarning?: boolean;
        violationCount?: number;
      }>(`/offers/${id}/buyer-respond`, {
        method: 'PATCH',
        body: JSON.stringify({ action, ...extra }),
      });
      if (action === 'cancel' && res.violationWarning) {
        toast.warning(
          tr(
            `Accepted offer cancelled. Violation warning (#${res.violationCount || 1}) sent and reported to Admin.`,
            `অনুমোদিত অফার বাতিল হয়েছে। আপনার বিরুদ্ধে ভায়োলেশন ওয়ার্নিং (#${num(res.violationCount || 1)}) ও অ্যাডমিন রিপোর্ট পাঠানো হয়েছে।`,
          ),
          { duration: 6500 },
        );
      } else {
        toast.success(
          action === 'accept_counter'
            ? tr('Counter offer accepted! Checkout within 24h.', 'কাউন্টার অফার গ্রহণ করা হয়েছে! ২৪ ঘণ্টার মধ্যে পেমেন্ট করুন।')
            : action === 'counter'
              ? tr('Counter offer sent to seller!', 'সেলারের কাছে কাউন্টার অফার পাঠানো হয়েছে!')
              : tr('Offer cancelled.', 'অফার বাতিল করা হয়েছে।'),
        );
      }
      setCounterTarget(null);
      setCancelWarnTarget(null);
      setCounterPrice('');
      setBuyerNote('');
      await loadOffers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Action failed', 'ব্যর্থ হয়েছে'));
    } finally {
      setActingId(null);
    }
  };

  return (
    <DashboardShell
      roleScope="user"
      title={tr('My Offers (দামাদামি)', 'আমার অফার (দামাদামি)')}
      subtitle={tr(
        'Both buyer & seller can send up to 5 counter offers per product. Accepted offers lock checkout for 24h.',
        'একটি পণ্যে বায়ার ও সেলার দুজনই সর্বোচ্চ ৫ বার করে কাউন্টার অফার দিতে পারবেন। অনুমোদিত অফারে ২৪ ঘণ্টা কেনা যাবে।',
      )}
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      ) : offers.length === 0 ? (
        <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-12 text-center shadow-[var(--shadow-card)]">
          <Handshake className="mx-auto h-9 w-9 text-[var(--muted)] opacity-60" />
          <p className="mt-3 text-base font-extrabold text-[var(--ink)]">
            {tr('No offers sent yet', 'এখনো কোনো অফার পাঠানো হয়নি')}
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {tr('Open any listing and click Make Offer to negotiate politely with sellers.', 'যেকোনো লিস্টিং খুলে Offer বাটনে ক্লিক করে দামাদামি করুন।')}
          </p>
          <Link href="/listings" className="mt-5 inline-block">
            <Button>{tr('Browse Listings', 'পণ্য দেখুন')}</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {offers.map((offer) => {
            const listing = offer.listingId;
            const isHl = highlightId === offer._id;
            const needsAction = ['countered', 'accepted'].includes(offer.status);
            const buyerUsed = offer.buyerCounterCount || 0;
            const buyerLeft = Math.max(0, MAX_COUNTERS - buyerUsed);
            const sellerUsed = offer.sellerCounterCount || 0;
            const finalDealPrice = offer.agreedPrice || offer.counterPrice || offer.offeredPrice;
            const history = offer.history || [];

            return (
              <div
                key={offer._id}
                data-highlight-id={offer._id}
                className={`flex flex-col justify-between gap-4 rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] lg:flex-row lg:items-center ${
                  needsAction ? 'action-needed-card' : ''
                } ${isHl ? 'notif-highlight' : ''}`}
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <img
                    src={listing?.images?.[0] || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&q=80'}
                    alt={listing?.title || 'Item'}
                    className="h-16 w-16 shrink-0 rounded-xl bg-[var(--surface-soft)] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {listing?._id ? (
                        <Link
                          href={`/listings/${listing._id}`}
                          className="truncate text-sm font-extrabold text-[var(--ink)] hover:text-[var(--brand-text)]"
                        >
                          {listing.title || 'Listing'}
                        </Link>
                      ) : (
                        <span className="truncate text-sm font-extrabold text-[var(--muted)]">
                          {tr('Removed Listing', 'মুছে ফেলা লিস্টিং')}
                        </span>
                      )}
                      <Badge tone={STATUS_TONE[offer.status] || 'neutral'}>
                        {offer.status.toUpperCase()}
                      </Badge>
                      <span className="rounded-full border border-[var(--border)] bg-[var(--band)] px-2 py-0.5 text-[10px] font-bold text-[var(--muted)] tabular-nums">
                        {tr(
                          `Counters left: ${buyerLeft}/${MAX_COUNTERS} · Seller ${sellerUsed}/${MAX_COUNTERS}`,
                          `বাকি কাউন্টার: ${num(buyerLeft)}/${num(MAX_COUNTERS)} · সেলার ${num(sellerUsed)}/${num(MAX_COUNTERS)}`,
                        )}
                      </span>
                    </div>

                    <div className="font-price mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted)] tabular-nums">
                      <span>
                        {tr('Asking:', 'আসল দাম:')}{' '}
                        <strong className="line-through">{formatPrice(offer.listingPriceSnapshot)}</strong>
                      </span>
                      <span>
                        {tr('Your latest:', 'আপনার অফার:')}{' '}
                        <strong className="text-[var(--ink)]">{formatPrice(offer.offeredPrice)}</strong>
                      </span>
                      {offer.counterPrice && (
                        <span>
                          {tr('Seller counter:', 'সেলার কাউন্টার:')}{' '}
                          <strong className="text-[#9A6506] dark:text-[#F6CA70]">{formatPrice(offer.counterPrice)}</strong>
                        </span>
                      )}
                      {offer.agreedPrice && (
                        <span className="text-[var(--brand-text)]">
                          {tr('Agreed:', 'চূড়ান্ত:')} <strong>{formatPrice(offer.agreedPrice)}</strong>
                        </span>
                      )}
                    </div>

                    {/* Compact Bargain Trail */}
                    {history.length > 1 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1 text-[10px] font-semibold text-[var(--muted)]">
                        {history.slice(-6).map((h, i) => (
                          <React.Fragment key={`${h.at}-${i}`}>
                            {i > 0 && <span className="opacity-50">→</span>}
                            <span
                              className={`font-price rounded-full px-2 py-0.5 tabular-nums ${
                                h.by === 'buyer'
                                  ? 'bg-[#E6F2EE] text-[#0D4B3F] dark:bg-[#193A31] dark:text-[#5CE0C1]'
                                  : 'bg-[#FFF5DD] text-[#6B4300] dark:bg-[#312510] dark:text-[#F6CA70]'
                              }`}
                            >
                              {h.by === 'buyer' ? tr('You', 'আপনি') : tr('Seller', 'সেলার')} {formatPrice(h.price)}
                            </span>
                          </React.Fragment>
                        ))}
                      </div>
                    )}

                    {(offer.sellerNote || offer.buyerNote) && (
                      <p className="mt-1 text-[11.5px] text-[var(--muted)]">
                        {offer.sellerNote
                          ? `${tr('Seller note:', 'সেলার নোট:')} "${offer.sellerNote}"`
                          : `${tr('Your note:', 'আপনার নোট:')} "${offer.buyerNote}"`}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {offer.status === 'accepted' && listing?._id && listing.status !== 'sold' && (
                    <Link href={`/checkout/${listing._id}`}>
                      <Button size="sm">
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {tr(`Buy @ ${formatPrice(finalDealPrice)}`, `${formatPrice(finalDealPrice)} এ কিনুন`)}
                      </Button>
                    </Link>
                  )}
                  {offer.status === 'countered' && (
                    <>
                      <Button
                        size="sm"
                        disabled={actingId === offer._id}
                        onClick={() => void handleAction(offer._id, 'accept_counter')}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {tr('Accept Counter', 'গ্রহণ করুন')}
                      </Button>
                      <Button
                        size="sm"
                        variant="honey"
                        disabled={actingId === offer._id || buyerLeft <= 0}
                        title={
                          buyerLeft <= 0
                            ? tr('Maximum 5 counter offers reached', 'সর্বোচ্চ ৫ বার কাউন্টার শেষ')
                            : undefined
                        }
                        onClick={() => {
                          setCounterTarget(offer);
                          const upper = offer.counterPrice || offer.listingPriceSnapshot;
                          const suggested = Math.max(
                            offer.offeredPrice + 1,
                            Math.round((offer.offeredPrice + upper) / 2),
                          );
                          setCounterPrice(String(Math.min(upper - 1, suggested)));
                          setBuyerNote('');
                        }}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        {buyerLeft > 0
                          ? tr(`Counter (${buyerLeft} left)`, `কাউন্টার (${num(buyerLeft)} বাকি)`)
                          : tr('5/5 Limit Reached', '৫/৫ শেষ')}
                      </Button>
                    </>
                  )}
                  {(['pending', 'countered'].includes(offer.status) ||
                    (offer.status === 'accepted' && listing?.status !== 'sold')) && (
                    <Button
                      size="sm"
                      variant={offer.status === 'accepted' ? 'dangerOutline' : 'secondary'}
                      disabled={actingId === offer._id}
                      onClick={() => {
                        if (offer.status === 'accepted') {
                          setCancelWarnTarget(offer);
                        } else {
                          void handleAction(offer._id, 'cancel');
                        }
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                      {tr('Cancel', 'বাতিল')}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Accepted Offer Cancellation Violation Warning Modal */}
      {cancelWarnTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06110E]/65 p-4 backdrop-blur-xs"
          onClick={() => setCancelWarnTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[22px] border border-[#C84D31]/40 bg-[var(--surface)] p-5 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FCECE5] text-[#C84D31] dark:bg-[#3A1E17] dark:text-[#F07D62]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-lg font-extrabold text-[var(--ink)]">
                  {tr('Cancel Accepted Offer?', 'অনুমোদিত অফার বাতিল করবেন?')}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  {tr(
                    `The seller already accepted your deal at ${formatPrice(cancelWarnTarget.agreedPrice || cancelWarnTarget.counterPrice || cancelWarnTarget.offeredPrice)} for "${cancelWarnTarget.listingId?.title || 'this item'}".`,
                    `সেলার ইতিমধ্যেই "${cancelWarnTarget.listingId?.title || 'এই পণ্যের'}" জন্য ${formatPrice(cancelWarnTarget.agreedPrice || cancelWarnTarget.counterPrice || cancelWarnTarget.offeredPrice)} দামে অফারটি গ্রহণ করেছেন।`,
                  )}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[#C84D31]/25 bg-[#FCECE5]/75 p-3 text-xs leading-relaxed text-[#7D2917] dark:border-[#C84D31]/35 dark:bg-[#341A15] dark:text-[#F5B09E]">
              <p className="font-extrabold">
                {tr('Marketplace Violation Warning:', 'মার্কেটপ্লেস নীতিমালা সতর্কবার্তা:')}
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  {tr(
                    'An automatic bad report will be sent to Admin under your account.',
                    'আপনার অ্যাকাউন্টের বিরুদ্ধে অ্যাডমিনের কাছে স্বয়ংক্রিয়ভাবে একটি রিপোর্ট পাঠানো হবে।',
                  )}
                </li>
                <li>
                  {tr(
                    'A policy violation warning will be recorded on your profile.',
                    'আপনার প্রোফাইলে একটি ভায়োলেশন ওয়ার্নিং যুক্ত হবে।',
                  )}
                </li>
                <li>
                  {tr(
                    'Repeated cancellations after acceptance may lead to account suspension.',
                    'বারবার অনুমোদিত অফার বাতিল করলে অ্যাকাউন্ট স্থগিত হতে পারে।',
                  )}
                </li>
              </ul>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setCancelWarnTarget(null)}>
                {tr('Keep Offer', 'অফার রাখুন')}
              </Button>
              <Button
                variant="danger"
                disabled={actingId === cancelWarnTarget._id}
                onClick={() => void handleAction(cancelWarnTarget._id, 'cancel')}
              >
                {tr('Cancel & Accept Warning', 'বাতিল করুন ও ওয়ার্নিং মেনে নিন')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Buyer Counter Offer Modal */}
      {counterTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06110E]/60 p-4 backdrop-blur-xs"
          onClick={() => setCounterTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-2xl"
          >
            <h3 className="font-display text-lg font-extrabold text-[var(--ink)]">
              {tr('Counter Back to Seller', 'সেলারকে কাউন্টার অফার দিন')}
            </h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {tr(
                `Seller countered ${formatPrice(counterTarget.counterPrice || counterTarget.listingPriceSnapshot)}. You have ${Math.max(0, MAX_COUNTERS - (counterTarget.buyerCounterCount || 0))}/${MAX_COUNTERS} counters left on this item.`,
                `সেলার কাউন্টার করেছেন ${formatPrice(counterTarget.counterPrice || counterTarget.listingPriceSnapshot)}। আপনার ${num(Math.max(0, MAX_COUNTERS - (counterTarget.buyerCounterCount || 0)))}/${num(MAX_COUNTERS)}টি কাউন্টার বাকি আছে।`,
              )}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Your Counter Price (৳)', 'আপনার কাউন্টার দাম (৳)')}
                </label>
                <input
                  type="number"
                  value={counterPrice}
                  onChange={(e) => setCounterPrice(e.target.value)}
                  className="font-price mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm font-bold text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Note (optional)', 'নোট (ঐচ্ছিক)')}
                </label>
                <input
                  type="text"
                  maxLength={250}
                  value={buyerNote}
                  onChange={(e) => setBuyerNote(e.target.value)}
                  placeholder={tr('e.g. Can pick up today with cash/Stripe.', 'যেমন: আজই নিতে পারবো, এটাই আমার শেষ বাজেট।')}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setCounterTarget(null)}>
                {tr('Cancel', 'বাতিল')}
              </Button>
              <Button
                disabled={actingId === counterTarget._id}
                onClick={() =>
                  void handleAction(counterTarget._id, 'counter', {
                    counterPrice: Number(counterPrice),
                    buyerNote,
                  })
                }
              >
                {tr('Send Counter', 'কাউন্টার পাঠান')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
