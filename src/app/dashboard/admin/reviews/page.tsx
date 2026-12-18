'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import type { Review } from '@/types';

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Review[] }>('/reviews/admin');
      setReviews(res.data || []);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setBusy(true);
    try {
      await apiFetch(`/reviews/admin/${deleteId}`, { method: 'DELETE' });
      toast.success('Review removed.');
      setDeleteId(null);
      void loadReviews();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove review');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      roleScope="admin"
      title="Manage Reviews"
      subtitle="Monitor buyer ratings and remove abusive or fraudulent reviews"
    >
      <div className="overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#5B645F]">Loading reviews...</div>
        ) : reviews.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#5B645F]">No reviews found.</div>
        ) : (
          <div className="divide-y divide-[#EFECE5]">
            {reviews.map((r) => (
              <div
                key={r._id}
                className="flex flex-wrap items-start justify-between gap-4 p-5 hover:bg-[#FAF9F6]"
              >
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-[#141917]">
                      {r.reviewerId?.name || 'Buyer'}
                    </span>
                    <span className="text-[#5B645F]">
                      reviewed <strong>{r.sellerId?.businessName || r.sellerId?.name}</strong>
                    </span>
                    <span className="font-bold text-[#C85A28]">{'★'.repeat(r.rating)}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#0E5A46]">
                    Item: {r.listingId?.title || 'Listing'}
                  </div>
                  <p className="mt-2 text-sm text-[#47524D]">{r.comment}</p>
                  <div className="mt-1.5 text-[11px] text-[#7A847E]">
                    {new Date(r.createdAt).toLocaleString()}
                  </div>
                </div>
                <Button variant="dangerOutline" size="sm" onClick={() => setDeleteId(r._id)}>
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Remove this review?"
        description="Abusive or fraudulent reviews will be permanently deleted from the seller's profile."
        confirmLabel="Delete Review"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </DashboardShell>
  );
}
