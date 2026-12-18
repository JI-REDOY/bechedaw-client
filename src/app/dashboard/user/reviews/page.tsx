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
          <div className="rounded-2xl border border-[#C9E4DA] bg-[#E6F2EE]/60 p-5">
            <h2 className="text-sm font-extrabold text-[#0E5A46]">
              Delivered Orders Ready for Review ({pendingOrders.length})
            </h2>
            <div className="mt-3 space-y-2.5">
              {pendingOrders.map((o) => (
                <div
                  key={o._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white p-3.5"
                >
                  <div className="text-sm font-bold text-[#141917]">{o.listingSnapshot?.title}</div>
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

        <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6">
          <h2 className="text-base font-extrabold text-[#141917]">
            Submitted Reviews ({reviews.length})
          </h2>
          {loading ? (
            <p className="mt-4 text-sm text-[#5B645F]">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="mt-4 text-sm text-[#5B645F]">You haven&apos;t submitted any reviews yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {reviews.map((r) => (
                <div key={r._id} className="rounded-xl border border-[#EFECE5] bg-[#FAF9F6] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-bold text-[#141917]">
                      {r.listingId?.title || 'Purchased Item'}
                    </div>
                    <span className="font-bold text-[#C85A28]">{'★'.repeat(r.rating)}</span>
                  </div>
                  <p className="mt-2 text-sm text-[#5B645F]">{r.comment}</p>
                  <div className="mt-2 text-xs text-[#7A847E]">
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
