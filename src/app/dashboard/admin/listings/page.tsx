'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Search, Star, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/utils';
import type { Category, Listing } from '@/types';

export default function AdminListingsPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '50' });
      if (search.trim()) qs.set('search', search.trim());
      if (status) qs.set('status', status);
      const res = await apiFetch<{ success: boolean; data: Listing[] }>(
        `/listings/admin/all?${qs.toString()}`,
      );
      setListings(res.data || []);
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const setListingStatus = async (id: string, nextStatus: 'approved' | 'rejected') => {
    try {
      const res = await apiFetch<{ message: string }>(`/listings/admin/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(res.message);
      void loadListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const toggleFeature = async (item: Listing) => {
    try {
      const res = await apiFetch<{ message: string }>(`/listings/admin/${item._id}/feature`, {
        method: 'PATCH',
        body: JSON.stringify({ isFeatured: !item.isFeatured }),
      });
      toast.success(res.message);
      void loadListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Feature toggle failed');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setBusy(true);
    try {
      await apiFetch(`/listings/${deleteId}`, { method: 'DELETE' });
      toast.success('Listing removed.');
      setDeleteId(null);
      void loadListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      roleScope="admin"
      title="Manage Listings"
      subtitle="Moderate pending listings, feature high-quality deals, or remove inappropriate items"
    >
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search listings by title or location..."
            className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="sold">Sold</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading listings...</div>
        ) : listings.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">No listings match filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm tabular-nums">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">Listing</th>
                  <th className="px-4 py-3.5">Seller</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {listings.map((item) => {
                  const cat = typeof item.categoryId === 'object' ? (item.categoryId as Category).name : '';
                  return (
                    <tr key={item._id} className="hover:bg-[var(--surface-soft)]">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.images[0]}
                            alt=""
                            className="h-11 w-11 rounded-lg object-cover"
                          />
                          <div className="min-w-0">
                            <div className="max-w-[260px] truncate font-bold text-[var(--ink)]">
                              {item.title}
                            </div>
                            <div className="text-xs text-[var(--muted)]">
                              {cat} &middot; {item.location}
                              {item.featureRequested && (
                                <span className="ml-2 font-bold text-[var(--accent)]">
                                  ★ Promo Requested
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-bold text-[var(--ink)]">
                          {item.sellerId?.businessName || item.sellerId?.name}
                        </div>
                        <div className="text-[var(--muted)]">{item.sellerId?.email}</div>
                      </td>
                      <td className="px-4 py-3.5 font-extrabold text-[var(--brand-text)]">
                        {formatBDT(item.price)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {item.status !== 'approved' && item.status !== 'sold' && (
                            <Button
                              size="sm"
                              onClick={() => setListingStatus(item._id, 'approved')}
                            >
                              <Check className="h-3.5 w-3.5" /> Approve
                            </Button>
                          )}
                          {item.status === 'pending' && (
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              onClick={() => setListingStatus(item._id, 'rejected')}
                            >
                              <X className="h-3.5 w-3.5" /> Reject
                            </Button>
                          )}
                          {item.status === 'approved' && (
                            <Button
                              variant={item.isFeatured ? 'accent' : 'secondary'}
                              size="sm"
                              onClick={() => toggleFeature(item)}
                            >
                              <Star className="h-3.5 w-3.5" />
                              {item.isFeatured ? 'Featured' : 'Feature'}
                            </Button>
                          )}
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => setDeleteId(item._id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Remove this listing permanently?"
        description="This listing will be removed from the marketplace immediately."
        confirmLabel="Remove Listing"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </DashboardShell>
  );
}
