'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Loader2, Package, ShoppingBag, Store, X } from 'lucide-react';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { VerifiedPill } from '@/components/shared/VerifiedBadge';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatDateLocale } from '@/lib/i18n';
import type { Listing, Order, User } from '@/types';

interface MemberDetailData {
  user: User;
  orders: Order[];
  listings: Listing[];
  sales: Order[];
}

export function AdminMemberDetailModal({
  userId,
  initialMode = 'orders',
  onClose,
}: {
  userId: string | null;
  initialMode?: 'orders' | 'listings' | 'sales';
  onClose: () => void;
}) {
  const { lang, tr, formatPrice } = useLanguage();
  const [data, setData] = useState<MemberDetailData | null>(null);
  const [tab, setTab] = useState<'orders' | 'listings' | 'sales'>(initialMode);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) return;
    setTab(initialMode);
    let active = true;
    setLoading(true);
    setData(null);
    apiFetch<{ success: boolean; data: MemberDetailData }>(`/users/admin/${userId}`)
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {
        if (active) setData(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, initialMode]);

  useEffect(() => {
    if (!userId) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [userId, onClose]);

  const member = data?.user;
  const isSeller = member?.role === 'seller';

  return (
    <AnimatePresence>
      {userId && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#06110E]/68 p-3 backdrop-blur-sm sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={tr('Member Activity Details', 'সদস্যের কার্যক্রম')}
            className="flex max-h-[84vh] w-full max-w-3xl flex-col overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-frame)]"
          >
            {/* Header */}
            <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-[var(--border-soft)] px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display truncate text-lg font-extrabold text-[var(--ink)]">
                    {member?.businessName || member?.name || tr('Member Details', 'সদস্যের তথ্য')}
                  </h3>
                  {member?.isIdentityVerified && <VerifiedPill variant="gold" size="xs" />}
                </div>
                {member && (
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {member.name} &middot; {member.email}
                    {member.phone ? ` · ${member.phone}` : ''}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {member && (
                  <Link
                    href={`/users/${member._id}`}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3 text-[11px] font-bold text-[var(--ink)] hover:border-[var(--brand)]/40 hover:text-[var(--brand-text)]"
                  >
                    {tr('Public Profile', 'প্রোফাইল')} <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            {data && (
              <div className="flex shrink-0 items-center gap-1.5 border-b border-[var(--border-soft)] bg-[var(--surface-soft)] px-5 py-2.5">
                {isSeller && (
                  <>
                    <button
                      type="button"
                      onClick={() => setTab('listings')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        tab === 'listings'
                          ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                          : 'text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <Package className="h-3.5 w-3.5" />
                      {tr(`Listings (${data.listings.length})`, `লিস্টিং (${data.listings.length})`)}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('sales')}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        tab === 'sales'
                          ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                          : 'text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <Store className="h-3.5 w-3.5" />
                      {tr(`Sales (${data.sales.length})`, `বিক্রি (${data.sales.length})`)}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                    tab === 'orders'
                      ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  {tr(`Orders (${data.orders.length})`, `অর্ডার (${data.orders.length})`)}
                </button>
              </div>
            )}

            {/* Content */}
            <div className="thin-scroll flex-1 overflow-y-auto p-5">
              {loading ? (
                <div className="flex flex-col items-center gap-2 py-12 text-xs font-semibold text-[var(--muted)]">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-text)]" />
                  {tr('Loading activity...', 'তথ্য লোড হচ্ছে...')}
                </div>
              ) : !data ? (
                <div className="py-10 text-center text-sm text-[var(--muted)]">
                  {tr('Could not load member details.', 'সদস্যের তথ্য লোড করা যায়নি।')}
                </div>
              ) : tab === 'listings' ? (
                data.listings.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[var(--muted)]">
                    {tr('No listings created yet.', 'কোনো লিস্টিং নেই।')}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.listings.map((item) => (
                      <div
                        key={item._id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg)] p-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          {item.images?.[0] && (
                            <img src={item.images[0]} alt="" className="h-10 w-10 rounded-lg object-cover" />
                          )}
                          <div className="min-w-0">
                            <div className="max-w-[280px] truncate text-xs font-bold text-[var(--ink)]">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[var(--muted)]">
                              {formatPrice(item.price)} &middot; {item.views} {tr('views', 'ভিউ')}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                    ))}
                  </div>
                )
              ) : (tab === 'sales' ? data.sales : data.orders).length === 0 ? (
                <p className="py-10 text-center text-xs text-[var(--muted)]">
                  {tab === 'sales'
                    ? tr('No sales received yet.', 'কোনো বিক্রি নেই।')
                    : tr('No orders placed yet.', 'কোনো অর্ডার নেই।')}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {(tab === 'sales' ? data.sales : data.orders).map((ord) => (
                    <Link
                      key={ord._id}
                      href={`/dashboard/user/orders/${ord._id}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg)] p-3 transition-colors hover:border-[var(--brand)]/35"
                    >
                      <div className="min-w-0">
                        <div className="max-w-[280px] truncate text-xs font-bold text-[var(--ink)]">
                          {ord.listingSnapshot?.title}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--muted)]">
                          #{ord._id.slice(-8).toUpperCase()} &middot; {formatDateLocale(ord.createdAt, lang)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-price text-xs font-extrabold text-[var(--brand-text)]">
                          {formatPrice(ord.amount)}
                        </span>
                        <StatusBadge status={ord.paymentStatus} />
                        <StatusBadge status={ord.status} />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
