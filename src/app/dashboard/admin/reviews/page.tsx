'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { Review } from '@/types';

export default function AdminReviewsPage() {
  const { tr } = useLanguage();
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
      title={tr('Manage Reviews', 'রিভিউ পরিচালনা')}
      subtitle={tr(
        'Monitor buyer ratings and remove abusive or fraudulent reviews',
        'ক্রেতাদের রেটিং পর্যবেক্ষণ করুন ও ভুয়া রিভিউ সরান',
      )}
    >
      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading reviews...</div>
        ) : reviews.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">No reviews found.</div>
        ) : (
          <div className="divide-y divide-[var(--border-soft)]">
            {reviews.map((r) => (
              <div
                key={r._id}
                className="flex flex-wrap items-start justify-between gap-4 p-5 hover:bg-[var(--surface-soft)]"
              >
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-extrabold text-[var(--ink)]">
                      {r.reviewerId?.name || 'Buyer'}
                    </span>
                    <span className="text-[var(--muted)]">
                      reviewed <strong>{r.sellerId?.businessName || r.sellerId?.name}</strong>
                    </span>
                    <span className="font-bold text-[var(--accent)]">{'★'.repeat(r.rating)}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[var(--brand-text)]">
                    Item: {r.listingId?.title || 'Listing'}
                  </div>
                  <p className="mt-2 text-sm text-[var(--muted)]">{r.comment}</p>
                  <div className="mt-1.5 text-[11px] text-[var(--subtle)]">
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
