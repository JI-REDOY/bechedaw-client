'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatDateLocale, toBanglaDigits } from '@/lib/i18n';
import type { Order, Review } from '@/types';

export default function UserReviewsPage() {
  const { lang, tr } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [reviews, setReviews] = useState<Review[]>([]);
  const [pendingOrders, setPendingOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch<{ success: boolean; data: Review[] }>('/reviews/my').catch(() => ({ data: [] })),
      apiFetch<{ success: boolean; data: Order[] }>('/orders/my-purchases').catch(() => ({
        data: [],
      })),
    ])
      .then(([revRes, ordRes]) => {
        setReviews(revRes.data || []);
        setPendingOrders(
          (ordRes.data || []).filter((o) => o.status === 'delivered' && !o.hasReviewed),
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      roleScope="user"
      title={tr('My Reviews', 'আমার রিভিউ')}
      subtitle={tr('Only delivered orders can be reviewed (1 review per order)', 'শুধুমাত্র ডেলিভার্ড অর্ডারে ১টি করে রিভিউ দেওয়া যায়')}
    >
      <div className="space-y-6">
        {pendingOrders.length > 0 && (
          <div className="rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)]/70 p-5">
            <h2 className="text-sm font-extrabold text-[var(--brand-text)]">
              {tr(`Delivered Orders Ready for Review (${pendingOrders.length})`, `রিভিউর জন্য প্রস্তুত অর্ডার (${num(pendingOrders.length)})`)}
            </h2>
            <div className="mt-3 space-y-2.5">
              {pendingOrders.map((o) => (
                <div
                  key={o._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--surface)] p-3.5"
                >
                  <div className="text-sm font-bold text-[var(--ink)]">{o.listingSnapshot?.title}</div>
                  <Link href={`/dashboard/user/orders/${o._id}#review`}>
                    <Button size="sm">
                      <Star className="h-3.5 w-3.5" /> {tr('Leave Review', 'রিভিউ দিন')}
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
          <h2 className="text-base font-extrabold text-[var(--ink)]">
            {tr(`Submitted Reviews (${reviews.length})`, `প্রদত্ত রিভিউ (${num(reviews.length)})`)}
          </h2>
          {loading ? (
            <p className="mt-4 text-sm text-[var(--muted)]">{tr('Loading reviews...', 'রিভিউ লোড হচ্ছে...')}</p>
          ) : reviews.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              {tr("You haven't submitted any reviews yet.", 'আপনি এখনো কোনো রিভিউ দেননি।')}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {reviews.map((r) => (
                <div key={r._id} className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[var(--ink)]">
                      {r.listingId?.title || tr('Purchased Item', 'কেনা পণ্য')}
                    </div>
                    <span className="font-bold text-[var(--accent)]">{'★'.repeat(r.rating)}</span>
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted)]">{r.comment}</p>
                  <div className="mt-2 text-xs text-[var(--subtle)]">
                    {tr('Seller', 'সেলার')}: {r.sellerId?.businessName || r.sellerId?.name} &middot;{' '}
                    {formatDateLocale(r.createdAt, lang)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
