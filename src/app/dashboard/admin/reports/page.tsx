'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Ban, CheckCircle2, EyeOff, Flag } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useHighlightParam } from '@/hooks/useHighlightParam';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { apiFetch } from '@/lib/api';
import type { ListingReport } from '@/types';

const REASON_LABELS: Record<string, string> = {
  fake: 'Fake / Counterfeit',
  scam: 'Suspected Scam',
  wrong_condition: 'Wrong Condition',
  overpriced: 'Misleading Price',
  prohibited: 'Prohibited Item',
  accepted_offer_cancelled: 'Accepted Offer Cancelled',
  other: 'Other',
};

export default function AdminReportsPage() {
  const { tr, formatPrice } = useLanguage();
  const [tab, setTab] = useState<'open' | 'action_taken' | 'dismissed'>('open');
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [counts, setCounts] = useState({ open: 0, action_taken: 0, dismissed: 0 });
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const highlightId = useHighlightParam(!loading);

  const loadReports = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        data: ListingReport[];
        meta?: { open: number; action_taken: number; dismissed: number };
      }>(`/reports/admin?status=${tab}`);
      setReports(res.data || []);
      if (res.meta) setCounts(res.meta);
    } catch {
      if (!silent) setReports([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);
  useLiveRefresh(() => loadReports(true));

  useEffect(() => {
    if (!highlightId || loading) return;
    const el = document.getElementById(`report-${highlightId}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [highlightId, loading]);

  const resolve = async (
    id: string,
    action: 'dismiss' | 'reject_listing' | 'ban_seller' | 'warn_buyer' | 'ban_buyer',
  ) => {
    if (
      action === 'ban_seller' &&
      !window.confirm('Ban this seller and hide all their active listings?')
    ) {
      return;
    }
    if (action === 'ban_buyer' && !window.confirm('Ban this buyer account due to policy violations?')) {
      return;
    }
    setActingId(id);
    try {
      await apiFetch(`/reports/admin/${id}/resolve`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      toast.success(
        action === 'dismiss'
          ? tr('Report dismissed.', 'রিপোর্ট বাতিল করা হয়েছে।')
          : action === 'reject_listing'
            ? tr('Listing hidden after review.', 'লিস্টিং লুকানো হয়েছে।')
            : action === 'warn_buyer'
              ? tr('Official warning sent to buyer.', 'বায়ারের কাছে অফিশিয়াল সতর্কবার্তা পাঠানো হয়েছে।')
              : action === 'ban_buyer'
                ? tr('Buyer account banned.', 'বায়ার অ্যাকাউন্ট নিষিদ্ধ করা হয়েছে।')
                : tr('Seller banned & listings removed.', 'সেলার নিষিদ্ধ করা হয়েছে।'),
      );
      await loadReports();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Action failed', 'ব্যর্থ হয়েছে'));
    } finally {
      setActingId(null);
    }
  };

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Reported Listings Queue', 'রিপোর্ট করা লিস্টিং কিউ')}
      subtitle={tr(
        'Review community-flagged listings and take safety actions cleanly.',
        'কমিউনিটি থেকে রিপোর্ট করা লিস্টিং যাচাই করে ব্যবস্থা নিন।',
      )}
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {(
          [
            { key: 'open', label: tr(`Open (${counts.open})`, `ওপেন (${counts.open})`) },
            { key: 'action_taken', label: tr(`Action Taken (${counts.action_taken})`, `ব্যবস্থা নেওয়া (${counts.action_taken})`) },
            { key: 'dismissed', label: tr(`Dismissed (${counts.dismissed})`, `বাতিলকৃত (${counts.dismissed})`) },
          ] as const
        ).map((tItem) => (
          <button
            key={tItem.key}
            type="button"
            onClick={() => setTab(tItem.key)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === tItem.key
                ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-12 text-center shadow-[var(--shadow-card)]">
          <Flag className="mx-auto h-9 w-9 text-[var(--muted)] opacity-60" />
          <p className="mt-3 text-base font-extrabold text-[var(--ink)]">
            {tr('No reports in this queue', 'এই তালিকায় কোনো রিপোর্ট নেই')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((rep) => {
            const listing = rep.listingId;
            const isBuyerViolation = rep.reportType === 'buyer_violation';
            const isHl = highlightId === rep._id;
            const needsAction = rep.status === 'open';
            return (
              <div
                key={rep._id}
                id={`report-${rep._id}`}
                data-highlight-id={rep._id}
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
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {isBuyerViolation && (
                        <Badge tone="accent">
                          <AlertTriangle className="h-3 w-3" />
                          {tr('BUYER VIOLATION', 'বায়ার ভায়োলেশন')}
                        </Badge>
                      )}
                      {listing?._id ? (
                        <Link
                          href={`/listings/${listing._id}`}
                          className="truncate text-sm font-extrabold text-[var(--ink)] hover:text-[var(--brand-text)]"
                        >
                          {listing.title}
                        </Link>
                      ) : (
                        <span className="text-sm font-extrabold text-[var(--muted)]">Removed listing</span>
                      )}
                      <Badge tone="danger">{REASON_LABELS[rep.reason] || rep.reason}</Badge>
                      {listing?.price !== undefined && (
                        <span className="font-price text-xs font-bold text-[var(--brand-text)]">
                          {formatPrice(listing.price)}
                        </span>
                      )}
                    </div>
                    {isBuyerViolation ? (
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--muted)]">
                        <span>
                          {tr('Reported Buyer:', 'অভিযুক্ত বায়ার:')}{' '}
                          <strong className="text-[#C84D31] dark:text-[#F07D62]">
                            {rep.reportedUserId?.name || 'Buyer'}
                          </strong>
                          {rep.reportedUserId?.email ? ` (${rep.reportedUserId.email})` : ''}
                        </span>
                        {(rep.reportedUserId?.violationCount || 0) > 0 && (
                          <span className="rounded-full bg-[#FCECE5] px-2 py-0.5 text-[10px] font-extrabold text-[#C84D31] dark:bg-[#3A1E17] dark:text-[#F07D62]">
                            {tr(
                              `Violations: ${rep.reportedUserId?.violationCount}`,
                              `ভায়োলেশন: ${rep.reportedUserId?.violationCount}`,
                            )}
                          </span>
                        )}
                        <span>
                          · {tr('Seller affected:', 'ক্ষতিগ্রস্ত সেলার:')}{' '}
                          <strong>{rep.sellerId?.businessName || rep.sellerId?.name || 'Seller'}</strong>
                        </span>
                      </p>
                    ) : (
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {tr('Reporter:', 'রিপোর্টকারী:')} <strong>{rep.reporterId?.name || 'User'}</strong> ·{' '}
                        {tr('Seller:', 'সেলার:')} <strong>{rep.sellerId?.businessName || rep.sellerId?.name || 'Seller'}</strong>
                      </p>
                    )}
                    {rep.details && (
                      <p className="mt-1 rounded-lg bg-[var(--band)] px-2.5 py-1.5 text-xs text-[var(--ink)]">
                        &ldquo;{rep.details}&rdquo;
                      </p>
                    )}
                    {rep.resolutionNote && rep.status !== 'open' && (
                      <p className="mt-1 text-[11px] font-semibold text-[var(--brand-text)]">
                        {rep.resolutionNote}
                      </p>
                    )}
                  </div>
                </div>

                {rep.status === 'open' && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={actingId === rep._id}
                      onClick={() => void resolve(rep._id, 'dismiss')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {tr('Dismiss', 'খারিজ')}
                    </Button>
                    {isBuyerViolation ? (
                      <>
                        <Button
                          size="sm"
                          variant="honey"
                          disabled={actingId === rep._id}
                          onClick={() => void resolve(rep._id, 'warn_buyer')}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {tr('Send Warning', 'সতর্ক করুন')}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={actingId === rep._id}
                          onClick={() => void resolve(rep._id, 'ban_buyer')}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {tr('Ban Buyer', 'বায়ার ব্যান')}
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={actingId === rep._id}
                          onClick={() => void resolve(rep._id, 'reject_listing')}
                        >
                          <EyeOff className="h-3.5 w-3.5" />
                          {tr('Hide Listing', 'লুকান')}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={actingId === rep._id}
                          onClick={() => void resolve(rep._id, 'ban_seller')}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {tr('Ban Seller', 'সেলার ব্যান')}
                        </Button>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
