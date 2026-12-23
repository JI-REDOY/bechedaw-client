'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Search, Star, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { toBanglaDigits, translateCategory, translateLocation } from '@/lib/i18n';
import type { Category, Listing } from '@/types';

export default function AdminListingsPage() {
  const { lang, tr, formatPrice } = useLanguage();
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadListings = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '50' });
      if (search.trim()) qs.set('search', search.trim());
      if (status) qs.set('status', status);
      if (sort) qs.set('sort', sort);
      const res = await apiFetch<{ success: boolean; data: Listing[] }>(
        `/listings/admin/all?${qs.toString()}`,
      );
      setListings(res.data || []);
    } catch {
      if (!silent) setListings([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, status, sort]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);
  useLiveRefresh(() => loadListings(true));

  const setListingStatus = async (id: string, nextStatus: 'approved' | 'rejected') => {
    setBusyId(id);
    try {
      const res = await apiFetch<{ message: string }>(`/listings/admin/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(res.message);
      void loadListings(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setBusyId(null);
    }
  };

  const toggleFeature = async (item: Listing) => {
    setBusyId(item._id);
    try {
      const res = await apiFetch<{ message: string }>(`/listings/admin/${item._id}/feature`, {
        method: 'PATCH',
        body: JSON.stringify({ isFeatured: !item.isFeatured }),
      });
      toast.success(res.message);
      void loadListings(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Feature toggle failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setBusy(true);
    try {
      await apiFetch(`/listings/${deleteId}`, { method: 'DELETE' });
      toast.success('Listing removed.');
      setDeleteId(null);
      void loadListings(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Manage Listings', 'লিস্টিং পরিচালনা')}
      subtitle={tr(
        'Moderate pending listings, feature high-quality deals, or remove inappropriate items',
        'অপেক্ষমাণ লিস্টিং অনুমোদন করুন, ফিচার্ড করুন বা অপ্রাসঙ্গিক পণ্য সরান',
      )}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('Search listings by title or location...', 'শিরোনাম বা অবস্থান দিয়ে খুঁজুন...')}
            className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
        >
          <option value="">{tr('All Statuses', 'সব স্ট্যাটাস')}</option>
          <option value="pending">{tr('Pending Review', 'রিভিউতে')}</option>
          <option value="approved">{tr('Approved', 'অনুমোদিত')}</option>
          <option value="rejected">{tr('Rejected', 'বাতিলকৃত')}</option>
          <option value="sold">{tr('Sold', 'বিক্রিত')}</option>
        </select>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort listings"
          className="h-10 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
        >
          <option value="newest">{tr('Sort: Newest', 'সাজান: নতুন')}</option>
          <option value="price_asc">{tr('Price: Low to High', 'দাম: কম থেকে বেশি')}</option>
          <option value="price_desc">{tr('Price: High to Low', 'দাম: বেশি থেকে কম')}</option>
          <option value="popular">{tr('Most Views', 'সর্বাধিক দেখা')}</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading listings...</div>
        ) : listings.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">No listings match filter.</div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-[var(--border-soft)] md:hidden">
              {listings.map((item) => {
                const cat = typeof item.categoryId === 'object' ? (item.categoryId as Category).name : '';
                return (
                  <div
                    key={item._id}
                    className={`space-y-2.5 p-4 ${item.status === 'pending' ? 'action-needed-row' : ''}`}
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={item.images[0]}
                        alt=""
                        className="h-14 w-14 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 text-sm font-bold leading-snug text-[var(--ink)]">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                          {translateCategory(cat, lang)} &middot; {translateLocation(item.location, lang)}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-price text-[15px] font-extrabold text-[var(--brand-text)]">
                            {formatPrice(item.price)}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {tr('Seller', 'সেলার')}: <strong className="text-[var(--ink)]">{item.sellerId?.businessName || item.sellerId?.name}</strong>
                      {item.featureRequested && (
                        <span className="ml-2 font-bold text-[var(--accent)]">★ {tr('Promo Requested', 'প্রমো অনুরোধ')}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {item.status !== 'approved' && item.status !== 'sold' && (
                        <Button
                          size="sm"
                          disabled={busyId === item._id}
                          onClick={() => setListingStatus(item._id, 'approved')}
                          className="flex-1"
                        >
                          <Check className="h-3.5 w-3.5" /> {busyId === item._id ? '...' : 'Approve'}
                        </Button>
                      )}
                      {item.status === 'pending' && (
                        <Button
                          variant="dangerOutline"
                          size="sm"
                          disabled={busyId === item._id}
                          onClick={() => setListingStatus(item._id, 'rejected')}
                          className="flex-1"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </Button>
                      )}
                      {item.status === 'approved' && (
                        <Button
                          variant={item.isFeatured ? 'accent' : 'secondary'}
                          size="sm"
                          disabled={busyId === item._id}
                          onClick={() => toggleFeature(item)}
                          className="flex-1"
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
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[860px] text-left text-sm tabular-nums">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">{tr('Listing', 'পণ্য')}</th>
                  <th className="px-4 py-3.5">{tr('Seller', 'সেলার')}</th>
                  <th className="px-4 py-3.5">{tr('Price', 'দাম')}</th>
                  <th className="px-4 py-3.5">{tr('Status', 'অবস্থা')}</th>
                  <th className="px-4 py-3.5 text-right">{tr('Moderation', 'মডারেশন')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {listings.map((item) => {
                  const cat = typeof item.categoryId === 'object' ? (item.categoryId as Category).name : '';
                  return (
                    <tr
                      key={item._id}
                      className={`hover:bg-[var(--surface-soft)] ${item.status === 'pending' ? 'action-needed-row' : ''}`}
                    >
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
                              {translateCategory(cat, lang)} &middot; {translateLocation(item.location, lang)}
                              {item.featureRequested && (
                                <span className="ml-2 font-bold text-[var(--accent)]">
                                  ★ {tr('Promo Requested', 'প্রমো অনুরোধ')}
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
                      <td className="font-price px-4 py-3.5 font-extrabold text-[var(--brand-text)]">
                        {formatPrice(item.price)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {item.status !== 'approved' && item.status !== 'sold' && (
                            <Button
                              size="sm"
                              disabled={busyId === item._id}
                              onClick={() => setListingStatus(item._id, 'approved')}
                            >
                              <Check className="h-3.5 w-3.5" /> {busyId === item._id ? '...' : 'Approve'}
                            </Button>
                          )}
                          {item.status === 'pending' && (
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              disabled={busyId === item._id}
                              onClick={() => setListingStatus(item._id, 'rejected')}
                            >
                              <X className="h-3.5 w-3.5" /> Reject
                            </Button>
                          )}
                          {item.status === 'approved' && (
                            <Button
                              variant={item.isFeatured ? 'accent' : 'secondary'}
                              size="sm"
                              disabled={busyId === item._id}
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
          </>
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
