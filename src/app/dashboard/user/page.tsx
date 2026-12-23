'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Heart, ShoppingBag, Sparkles, Star, Store, Wallet } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { KpiCard, StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { apiFetch } from '@/lib/api';
import { formatDateLocale, toBanglaDigits } from '@/lib/i18n';
import type { Order, Review } from '@/types';

interface UserAnalyticsData {
  summary: {
    totalOrders: number;
    totalSpent: number;
    deliveredOrders: number;
    activeOrders: number;
    wishlistCount: number;
  };
  monthlySpending: { label: string; spent: number; orders: number }[];
  recentOrders: Order[];
  recentReviews: Review[];
}

export default function UserDashboardPage() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { lang, tr, formatPrice } = useLanguage();
  const num = (v: number | string) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const isDark = theme === 'dark';
  const chartBrand = isDark ? '#32C2A2' : '#136656';
  const chartHoney = isDark ? '#F5BC56' : '#E09A25';
  const chartGrid = isDark ? '#23342F' : '#EBF1EE';
  const chartTick = isDark ? '#93A7A1' : '#5A6D67';
  const tooltipStyle = {
    backgroundColor: isDark ? '#14201D' : '#FFFFFF',
    border: `1px solid ${isDark ? '#23342F' : '#DFEAE5'}`,
    borderRadius: 14,
    color: isDark ? '#EEF4F2' : '#102521',
    boxShadow: '0 10px 28px -12px rgba(10,30,25,0.22)',
    fontSize: 12,
  };

  const [data, setData] = useState<UserAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    apiFetch<{ success: boolean; data: UserAnalyticsData }>('/analytics/user')
      .then((res) => setData(res.data))
      .catch(() => {
        if (!silent) setData(null);
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);
  useLiveRefresh(() => loadOverview(true));

  const isApprovedSeller = user?.role === 'seller' && user?.sellerStatus === 'approved';

  return (
    <DashboardShell
      roleScope="user"
      title={tr('Buyer Dashboard Overview', 'ক্রেতা ড্যাশবোর্ড সারসংক্ষেপ')}
      subtitle={tr(
        'Track orders, spending analytics, wishlist price drops & verified reviews',
        'অর্ডার, খরচের হিসাব, উইশলিস্ট ও ভেরিফায়েড রিভিউ দেখুন',
      )}
    >
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[108px] rounded-[20px]" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Skeleton className="h-[360px] rounded-[22px] lg:col-span-7" />
            <div className="space-y-4 lg:col-span-5">
              <Skeleton className="h-[180px] rounded-[22px]" />
              <Skeleton className="h-[164px] rounded-[22px]" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Skeleton className="h-[88px] rounded-[20px]" />
            <Skeleton className="h-[88px] rounded-[20px]" />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 lg:h-full">
          {/* 4 KPI Cards — 2-col on mobile, 4-col desktop */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-3.5">
            <KpiCard
              label={tr('Total Orders', 'মোট অর্ডার')}
              value={num(data?.summary.totalOrders ?? 0)}
              sub={tr(`${data?.summary.activeOrders ?? 0} in progress`, `${num(data?.summary.activeOrders ?? 0)}টি চলমান`)}
              icon={<ShoppingBag className="h-4 w-4" />}
            />
            <KpiCard
              label={tr('Total Spent', 'মোট খরচ')}
              value={formatPrice(data?.summary.totalSpent ?? 0)}
              sub={tr(`${data?.summary.deliveredOrders ?? 0} delivered`, `${num(data?.summary.deliveredOrders ?? 0)}টি ডেলিভার্ড`)}
              icon={<Wallet className="h-4 w-4" />}
            />
            <KpiCard
              label={tr('Wishlist Saved', 'উইশলিস্ট')}
              value={num(data?.summary.wishlistCount ?? 0)}
              sub={tr('Price-drop alerts on', 'দাম কমলে অ্যালার্ট পাবেন')}
              icon={<Heart className="h-4 w-4" />}
            />
            <KpiCard
              label={tr('Reviews Written', 'মোট রিভিউ')}
              value={num(data?.recentReviews?.length ?? 0)}
              sub={tr('Verified buyer scores', 'ভেরিফায়েড ক্রেতা রিভিউ')}
              icon={<Star className="h-4 w-4" />}
            />
          </div>

          {/* Balanced 2-Col Mid Grid */}
          <div className="grid grid-cols-1 gap-4 lg:flex-1 lg:grid-cols-12">
            <div className="flex flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--muted)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--honey)]" />
                    {tr('Spending History', 'খরচের ইতিহাস')}
                  </div>
                  <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)] sm:text-base">
                    {tr('Monthly Spending Trend', 'মাসিক খরচের ট্রেন্ড')}
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-[10.5px] font-bold tabular-nums">
                  <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[var(--brand-text)]">
                    {num(data?.summary.deliveredOrders ?? 0)} {tr('Delivered', 'ডেলিভার্ড')}
                  </span>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[var(--accent)]">
                    {num(data?.summary.activeOrders ?? 0)} {tr('Active', 'চলমান')}
                  </span>
                </div>
              </div>

              <div className="mt-3 min-h-[240px] w-full flex-1">
                {data?.monthlySpending && data.monthlySpending.length >= 2 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.monthlySpending} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="buyerSpendGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chartBrand} stopOpacity={isDark ? 0.34 : 0.24} />
                          <stop offset="95%" stopColor={chartBrand} stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => formatPrice(val)} />
                      <Area
                        type="monotone"
                        dataKey="spent"
                        name={tr('Spent', 'খরচ')}
                        stroke={chartBrand}
                        strokeWidth={2.5}
                        fill="url(#buyerSpendGrad)"
                        activeDot={{ r: 5, fill: chartHoney, stroke: chartBrand, strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : data?.monthlySpending && data.monthlySpending.length === 1 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.monthlySpending} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="buyerSingleBar" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={isDark ? '#5CE0C1' : '#1D8B74'} stopOpacity={1} />
                          <stop offset="100%" stopColor={chartBrand} stopOpacity={0.8} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => formatPrice(val)} />
                      <Bar dataKey="spent" name={tr('Spent', 'খরচ')} fill="url(#buyerSingleBar)" radius={[12, 12, 0, 0]} maxBarSize={68} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-2xl bg-[var(--band)] p-6 text-center text-xs font-medium text-[var(--muted)]">
                    {tr(
                      'No completed spending history yet. Place your first order to unlock trends!',
                      'এখনো কোনো খরচের ইতিহাস নেই। প্রথম অর্ডার করলে গ্রাফ এখানে দেখা যাবে!',
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:col-span-5">
              {/* Recent Orders */}
              <div className="flex flex-1 flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)]">
                    {tr('Recent Orders', 'সাম্প্রতিক অর্ডার')}
                  </h2>
                  <Link
                    href="/dashboard/user/orders"
                    className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                  >
                    {tr('View all →', 'সব দেখুন →')}
                  </Link>
                </div>
                <div className="mt-2.5 flex-1 space-y-2 overflow-y-auto thin-scroll">
                  {!data?.recentOrders?.length ? (
                    <div className="flex h-full min-h-[100px] items-center justify-center rounded-xl bg-[var(--band)] px-4 text-center text-xs text-[var(--muted)]">
                      {tr('You have not placed any orders yet.', 'আপনি এখনো কোনো অর্ডার করেননি।')}
                    </div>
                  ) : (
                    data.recentOrders.slice(0, 3).map((o) => (
                      <Link
                        key={o._id}
                        href={`/dashboard/user/orders/${o._id}`}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-2.5 transition-all hover:border-[var(--brand)]"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[var(--ink)]">
                            {o.listingSnapshot?.title}
                          </div>
                          <div className="font-price text-[10.5px] text-[var(--muted)]">
                            {formatPrice(o.amount)} &middot; {formatDateLocale(o.createdAt, lang)}
                          </div>
                        </div>
                        <StatusBadge status={o.status} />
                      </Link>
                    ))
                  )}
                </div>
              </div>

              {/* Recent Reviews */}
              <div className="flex flex-1 flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)]">
                    {tr('Recent Reviews', 'সাম্প্রতিক রিভিউ')}
                  </h2>
                  <Link
                    href="/dashboard/user/reviews"
                    className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                  >
                    {tr('Manage →', 'দেখুন →')}
                  </Link>
                </div>
                <div className="mt-2.5 flex-1 space-y-2 overflow-y-auto thin-scroll">
                  {!data?.recentReviews?.length ? (
                    <div className="flex h-full min-h-[96px] items-center justify-center rounded-xl bg-[var(--band)] px-4 text-center text-xs text-[var(--muted)]">
                      {tr('Delivered orders can be reviewed here.', 'ডেলিভার্ড অর্ডারগুলোর রিভিউ এখানে থাকবে।')}
                    </div>
                  ) : (
                    data.recentReviews.slice(0, 2).map((r) => (
                      <div
                        key={r._id}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-bold text-[var(--ink)]">
                            {r.listingId?.title || tr('Purchased Item', 'কেনা পণ্য')}
                          </span>
                          <span className="shrink-0 font-bold text-[var(--honey)]">
                            {'★'.repeat(r.rating)}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--muted)]">
                          {r.comment}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Action Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-3.5">
            <Link
              href={isApprovedSeller ? '/dashboard/seller' : '/dashboard/user/become-seller'}
              className="panel-forest group flex items-center justify-between gap-3 rounded-[20px] p-4 text-white shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#32C2A2]/18 text-[#5CE0C1]">
                  <Store className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#F6CA70]">
                    {isApprovedSeller ? tr('Seller Studio', 'সেলার স্টুডিও') : tr('Start Earning', 'আয় শুরু করুন')}
                  </div>
                  <div className="font-display truncate text-sm font-extrabold">
                    {isApprovedSeller
                      ? tr('Switch to Seller Dashboard', 'সেলার ড্যাশবোর্ডে যান')
                      : tr('Upgrade to Verified Seller', 'ভেরিফায়েড সেলার হোন')}
                  </div>
                </div>
              </div>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F2B142] text-[#2B1C03] transition-transform group-hover:translate-x-0.5">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>

            <Link
              href="/listings"
              className="group flex items-center justify-between gap-3 rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[var(--brand)]/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
                  <Sparkles className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                    {tr('Marketplace', 'মার্কেটপ্লেস')}
                  </div>
                  <div className="font-display truncate text-sm font-extrabold text-[var(--ink)]">
                    {tr('Browse Verified Local Deals', 'ভেরিফায়েড লোকাল ডিল দেখুন')}
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[var(--brand-text)] transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
