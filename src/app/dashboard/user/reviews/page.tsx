'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import type { Order, Review } from '@/types';

export default function UserReviewsPage() {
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
      title="My Reviews"
      subtitle="Only delivered orders can be reviewed (1 review per order)"
    >
      <div className="space-y-6">
        {pendingOrders.length > 0 && (
          <div className="rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)]/70 p-5">
            <h2 className="text-sm font-extrabold text-[var(--brand-text)]">
              Delivered Orders Ready for Review ({pendingOrders.length})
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
                      <Star className="h-3.5 w-3.5" /> Leave Review
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6">
          <h2 className="text-base font-extrabold text-[var(--ink)]">
            Submitted Reviews ({reviews.length})
          </h2>
          {loading ? (
            <p className="mt-4 text-sm text-[var(--muted)]">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">You haven&apos;t submitted any reviews yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {reviews.map((r) => (
                <div key={r._id} className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[var(--ink)]">
                      {r.listingId?.title || 'Purchased Item'}
                    </div>
                    <span className="font-bold text-[var(--accent)]">{'★'.repeat(r.rating)}</span>
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted)]">{r.comment}</p>
                  <div className="mt-2 text-xs text-[var(--subtle)]">
                    Seller: {r.sellerId?.businessName || r.sellerId?.name} &middot;{' '}
                    {new Date(r.createdAt).toLocaleDateString()}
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
