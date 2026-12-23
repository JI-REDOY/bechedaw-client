'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Edit, PlusCircle, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SellerApprovalGate } from '@/components/dashboard/SellerApprovalGate';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useHighlightParam } from '@/hooks/useHighlightParam';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { formatDateLocale, toBanglaDigits } from '@/lib/i18n';
import type { Listing } from '@/types';

export default function SellerListingsPage() {
  const { lang, tr, formatPrice } = useLanguage();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const highlightId = useHighlightParam(!loading && listings.length > 0);

  const loadListings = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Listing[] }>('/listings/seller/mine');
      setListings(res.data || []);
    } catch {
      if (!silent) setListings([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);
  useLiveRefresh(() => loadListings(true));

  const handleDelete = async () => {
    if (!deleteId) return;
    setBusy(true);
    try {
      await apiFetch(`/listings/${deleteId}`, { method: 'DELETE' });
      toast.success('Listing deleted.');
      setDeleteId(null);
      void loadListings(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  const handlePromote = async (id: string) => {
    setPromotingId(id);
    try {
      const res = await apiFetch<{ message: string }>(`/listings/${id}/promote`, {
        method: 'POST',
      });
      toast.success(res.message);
      void loadListings(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Promotion request failed');
    } finally {
      setPromotingId(null);
    }
  };

  return (
    <DashboardShell
      roleScope="seller"
      title={tr('My Listings', 'আমার লিস্টিং')}
      subtitle={tr(
        'Manage your inventory, monitor approval status, or request Featured promotion',
        'ইনভেন্টরি পরিচালনা করুন, অনুমোদন অবস্থা দেখুন ও ফিচার্ড প্রমোশনের আবেদন করুন',
      )}
      actions={
        <Link href="/dashboard/seller/listings/create">
          <Button size="sm">
            <PlusCircle className="h-4 w-4" /> {tr('Create Listing', 'নতুন লিস্টিং')}
          </Button>
        </Link>
      }
    >
      <SellerApprovalGate>
        <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--muted)]">Loading listings...</div>
          ) : listings.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-bold text-[var(--ink)]">No listings created yet</p>
              <Link href="/dashboard/seller/listings/create" className="mt-4 inline-block">
                <Button>Create Your First Listing</Button>
              </Link>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="divide-y divide-[var(--border-soft)] md:hidden">
                {listings.map((item) => (
                  <div
                    key={item._id}
                    data-highlight-id={item._id}
                    className={`space-y-3 p-4 transition-colors ${['pending', 'rejected'].includes(item.status) ? 'action-needed-row' : ''} ${highlightId === item._id ? 'notif-highlight' : ''}`}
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
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                          <span className="font-price text-[15px] font-extrabold text-[var(--brand-text)]">
                            {formatPrice(item.price)}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--muted)]">
                          <span>{lang === 'bn' ? toBanglaDigits(item.views) : item.views} {tr('views', 'ভিউ')}</span>
                          <span>&middot;</span>
                          <span>{formatDateLocale(item.createdAt, lang)}</span>
                          {item.isFeatured && (
                            <span className="font-extrabold text-[var(--brand-text)]">★ Featured</span>
                          )}
                          {!item.isFeatured && item.featureRequested && (
                            <span className="font-bold text-[var(--accent)]">Promo Requested</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['approved', 'active'].includes(item.status) &&
                        !item.isFeatured &&
                        !item.featureRequested && (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={promotingId === item._id}
                            onClick={() => handlePromote(item._id)}
                            className="flex-1"
                          >
                            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />{' '}
                            {promotingId === item._id ? '...' : tr('Promote', 'প্রমোট')}
                          </Button>
                        )}
                      <Link href={`/dashboard/seller/listings/${item._id}/edit`} className="flex-1">
                        <Button variant="secondary" size="sm" className="w-full">
                          <Edit className="h-3.5 w-3.5" /> {tr('Edit', 'এডিট')}
                        </Button>
                      </Link>
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        onClick={() => setDeleteId(item._id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[780px] text-left text-sm tabular-nums">
                <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3.5">{tr('Product', 'পণ্য')}</th>
                    <th className="px-4 py-3.5">{tr('Price', 'দাম')}</th>
                    <th className="px-4 py-3.5">{tr('Status', 'অবস্থা')}</th>
                    <th className="px-4 py-3.5">{tr('Views', 'ভিউ')}</th>
                    <th className="px-4 py-3.5">{tr('Created', 'তারিখ')}</th>
                    <th className="px-4 py-3.5 text-right">{tr('Actions', 'অ্যাকশন')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {listings.map((item) => (
                    <tr
                      key={item._id}
                      data-highlight-id={item._id}
                      className={`hover:bg-[var(--surface-soft)] transition-colors ${['pending', 'rejected'].includes(item.status) ? 'action-needed-row' : ''} ${highlightId === item._id ? 'notif-highlight' : ''}`}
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
                            {item.isFeatured && (
                              <span className="text-[10px] font-extrabold text-[var(--brand-text)]">
                                ★ Featured
                              </span>
                            )}
                            {!item.isFeatured && item.featureRequested && (
                              <span className="text-[10px] font-bold text-[var(--accent)]">
                                Feature Requested
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="font-price px-4 py-3.5 font-extrabold text-[var(--brand-text)]">
                        {formatPrice(item.price)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3.5 text-[var(--muted)]">
                        {lang === 'bn' ? toBanglaDigits(item.views) : item.views}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--muted)]">
                        {formatDateLocale(item.createdAt, lang)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {['approved', 'active'].includes(item.status) &&
                            !item.isFeatured &&
                            !item.featureRequested && (
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={promotingId === item._id}
                                onClick={() => handlePromote(item._id)}
                              >
                                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />{' '}
                                {promotingId === item._id ? '...' : 'Promote'}
                              </Button>
                            )}
                          <Link href={`/dashboard/seller/listings/${item._id}/edit`}>
                            <Button variant="secondary" size="sm">
                              <Edit className="h-3.5 w-3.5" /> Edit
                            </Button>
                          </Link>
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
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>

        <ConfirmDialog
          open={Boolean(deleteId)}
          title="Delete this listing?"
          description="Historical order records remain safely preserved, but this listing will be removed from the marketplace."
          confirmLabel="Delete Listing"
          loading={busy}
          onConfirm={handleDelete}
          onCancel={() => setDeleteId(null)}
        />
      </SellerApprovalGate>
    </DashboardShell>
  );
}
