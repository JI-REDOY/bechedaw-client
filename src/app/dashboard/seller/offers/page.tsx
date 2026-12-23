'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Handshake, MessageSquare, X } from 'lucide-react';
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

export default function SellerOffersPage() {
  const { lang, tr, formatPrice } = useLanguage();
  const num = (v: number | string) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [counterTarget, setCounterTarget] = useState<Offer | null>(null);
  const [counterPrice, setCounterPrice] = useState('');
  const [sellerNote, setSellerNote] = useState('');
  const [actingId, setActingId] = useState<string | null>(null);
  const highlightId = useHighlightParam(!loading);

  const loadOffers = useCallback(async () => {
    try {
      const res = await apiFetch<{ success: boolean; data: Offer[] }>('/offers/my-received');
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

  const respond = async (
    offerId: string,
    action: 'accept' | 'counter' | 'decline',
    extra?: { counterPrice?: number; sellerNote?: string },
  ) => {
    setActingId(offerId);
    try {
      await apiFetch(`/offers/${offerId}/respond`, {
        method: 'PATCH',
        body: JSON.stringify({ action, ...extra }),
      });
      toast.success(
        action === 'accept'
          ? tr('Offer accepted! Buyer notified.', 'অফার গ্রহণ করা হয়েছে! ক্রেতাকে জানানো হয়েছে।')
          : action === 'counter'
            ? tr('Counter offer sent!', 'কাউন্টার অফার পাঠানো হয়েছে!')
            : tr('Offer declined.', 'অফার প্রত্যাখ্যান করা হয়েছে।'),
      );
      setCounterTarget(null);
      setCounterPrice('');
      setSellerNote('');
      await loadOffers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Action failed', 'ব্যর্থ হয়েছে'));
    } finally {
      setActingId(null);
    }
  };

  return (
    <DashboardShell
      roleScope="seller"
      title={tr('Incoming Buyer Offers', 'ক্রেতাদের অফার (দামাদামি)')}
      subtitle={tr(
        'Both seller & buyer can send up to 5 counter offers per product.',
        'একটি পণ্যে সেলার ও বায়ার দুজনই সর্বোচ্চ ৫ বার করে কাউন্টার অফার দিতে পারবেন।',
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
            {tr('No buyer offers yet', 'এখনো কোনো অফার আসেনি')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {offers.map((offer) => {
            const listing = offer.listingId;
            const buyer = offer.buyerId;
            const isHl = highlightId === offer._id;
            const needsAction = offer.status === 'pending';
            const sellerUsed = offer.sellerCounterCount || 0;
            const sellerLeft = Math.max(0, MAX_COUNTERS - sellerUsed);
            const buyerUsed = offer.buyerCounterCount || 0;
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
                          `Counters left: ${sellerLeft}/${MAX_COUNTERS} · Buyer ${buyerUsed}/${MAX_COUNTERS}`,
                          `বাকি কাউন্টার: ${num(sellerLeft)}/${num(MAX_COUNTERS)} · বায়ার ${num(buyerUsed)}/${num(MAX_COUNTERS)}`,
                        )}
                      </span>
                    </div>
                    <div className="font-price mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--muted)] tabular-nums">
                      <span>
                        {tr('Buyer:', 'ক্রেতা:')} <strong className="text-[var(--ink)]">{buyer?.name || 'Buyer'}</strong>
                      </span>
                      <span>
                        {tr('Asking:', 'আসল দাম:')} <strong>{formatPrice(offer.listingPriceSnapshot)}</strong>
                      </span>
                      <span className="text-[var(--brand-text)]">
                        {tr('Offered:', 'অফার:')} <strong>{formatPrice(offer.offeredPrice)}</strong>
                      </span>
                      {offer.counterPrice && (
                        <span>
                          {tr('Your counter:', 'আপনার কাউন্টার:')} <strong>{formatPrice(offer.counterPrice)}</strong>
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
                                h.by === 'seller'
                                  ? 'bg-[#E6F2EE] text-[#0D4B3F] dark:bg-[#193A31] dark:text-[#5CE0C1]'
                                  : 'bg-[#FFF5DD] text-[#6B4300] dark:bg-[#312510] dark:text-[#F6CA70]'
                              }`}
                            >
                              {h.by === 'seller' ? tr('You', 'আপনি') : tr('Buyer', 'ক্রেতা')} {formatPrice(h.price)}
                            </span>
                          </React.Fragment>
                        ))}
                      </div>
                    )}

                    {offer.buyerNote && (
                      <p className="mt-1 text-[11.5px] text-[var(--muted)]">
                        &ldquo;{offer.buyerNote}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                {offer.status === 'pending' && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      disabled={actingId === offer._id}
                      onClick={() => void respond(offer._id, 'accept')}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {tr('Accept', 'গ্রহণ')}
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={actingId === offer._id || sellerLeft <= 0}
                      title={
                        sellerLeft <= 0
                          ? tr('Maximum 5 counter offers reached', 'সর্বোচ্চ ৫ বার কাউন্টার শেষ')
                          : undefined
                      }
                      onClick={() => {
                        setCounterTarget(offer);
                        const mid = Math.round((offer.offeredPrice + offer.listingPriceSnapshot) / 2);
                        setCounterPrice(String(mid));
                        setSellerNote('');
                      }}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      {sellerLeft > 0
                        ? tr(`Counter (${sellerLeft} left)`, `কাউন্টার (${num(sellerLeft)} বাকি)`)
                        : tr('5/5 Limit Reached', '৫/৫ শেষ')}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={actingId === offer._id}
                      onClick={() => void respond(offer._id, 'decline')}
                    >
                      <X className="h-3.5 w-3.5" />
                      {tr('Decline', 'বাতিল')}
                    </Button>
                  </div>
                )}
                {offer.status === 'countered' && (
                  <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--band)] px-3 py-1.5 text-[11px] font-bold text-[var(--muted)]">
                    {tr('Waiting for buyer reply…', 'বায়ারের উত্তরের অপেক্ষায়…')}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Counter Offer Modal */}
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
              {tr('Send Counter Offer', 'কাউন্টার অফার পাঠান')}
            </h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {tr(
                `Buyer offered ${formatPrice(counterTarget.offeredPrice)} on asking price ${formatPrice(counterTarget.listingPriceSnapshot)}. You have ${Math.max(0, MAX_COUNTERS - (counterTarget.sellerCounterCount || 0))}/${MAX_COUNTERS} counters left.`,
                `ক্রেতা ${formatPrice(counterTarget.listingPriceSnapshot)} পণ্যে ${formatPrice(counterTarget.offeredPrice)} অফার করেছেন। আপনার ${num(Math.max(0, MAX_COUNTERS - (counterTarget.sellerCounterCount || 0)))}/${num(MAX_COUNTERS)}টি কাউন্টার বাকি আছে।`,
              )}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Your Counter Price (৳)', 'কাউন্টার দাম (৳)')}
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
                  value={sellerNote}
                  onChange={(e) => setSellerNote(e.target.value)}
                  placeholder={tr('e.g. Final best price with original charger.', 'যেমন: অরিজিনাল চার্জারসহ ফাইনাল দাম।')}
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
                  void respond(counterTarget._id, 'counter', {
                    counterPrice: Number(counterPrice),
                    sellerNote,
                  })
                }
              >
                {tr('Send Counter', 'পাঠান')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
