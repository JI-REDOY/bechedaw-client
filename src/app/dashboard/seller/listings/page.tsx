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
import { formatDateLocale, toBanglaDigits } from '@/lib/i18n';
import type { Listing } from '@/types';

export default function SellerListingsPage() {
  const { lang, tr, formatPrice } = useLanguage();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: Listing[] }>('/listings/seller/mine');
      setListings(res.data || []);
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setBusy(true);
    try {
      await apiFetch(`/listings/${deleteId}`, { method: 'DELETE' });
      toast.success('Listing deleted.');
      setDeleteId(null);
      void loadListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  const handlePromote = async (id: string) => {
    try {
      const res = await apiFetch<{ message: string }>(`/listings/${id}/promote`, {
        method: 'POST',
      });
      toast.success(res.message);
      void loadListings();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Promotion request failed');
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
            <div className="overflow-x-auto">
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
                                onClick={() => handlePromote(item._id)}
                              >
                                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" /> Promote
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
