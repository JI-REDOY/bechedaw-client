'use client';

import React, { useEffect, useState } from 'react';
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
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/utils';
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

  useEffect(() => {
    apiFetch<{ success: boolean; data: UserAnalyticsData }>('/analytics/user')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const isApprovedSeller = user?.role === 'seller' && user?.sellerStatus === 'approved';

  return (
    <DashboardShell
      roleScope="user"
      title="Buyer Dashboard Overview"
      subtitle="Track orders, spending analytics, wishlist price drops & verified reviews"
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
              label="Total Orders"
              value={data?.summary.totalOrders ?? 0}
              sub={`${data?.summary.activeOrders ?? 0} in progress`}
              icon={<ShoppingBag className="h-4 w-4" />}
            />
            <KpiCard
              label="Total Spent"
              value={formatBDT(data?.summary.totalSpent ?? 0)}
              sub={`${data?.summary.deliveredOrders ?? 0} delivered`}
              icon={<Wallet className="h-4 w-4" />}
            />
            <KpiCard
              label="Wishlist Saved"
              value={data?.summary.wishlistCount ?? 0}
              sub="Price-drop alerts on"
              icon={<Heart className="h-4 w-4" />}
            />
            <KpiCard
              label="Reviews Written"
              value={data?.recentReviews?.length ?? 0}
              sub="Verified buyer scores"
              icon={<Star className="h-4 w-4" />}
            />
          </div>

          {/* Balanced 2-Col Mid Grid — Spending Trend Left + Orders/Reviews Stacked Right */}
          <div className="grid grid-cols-1 gap-4 lg:flex-1 lg:grid-cols-12">
            <div className="flex flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--muted)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--honey)]" />
                    Spending History
                  </div>
                  <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)] sm:text-base">
                    Monthly Spending Trend
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-[10.5px] font-bold tabular-nums">
                  <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[var(--brand-text)]">
                    {data?.summary.deliveredOrders ?? 0} Delivered
                  </span>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[var(--accent)]">
                    {data?.summary.activeOrders ?? 0} Active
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
                      <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => formatBDT(val)} />
                      <Area
                        type="monotone"
                        dataKey="spent"
                        name="Spent"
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
                      <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => formatBDT(val)} />
                      <Bar dataKey="spent" name="Spent" fill="url(#buyerSingleBar)" radius={[12, 12, 0, 0]} maxBarSize={68} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-2xl bg-[var(--band)] p-6 text-center text-xs font-medium text-[var(--muted)]">
                    No completed spending history yet. Place your first order to unlock trends!
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:col-span-5">
              {/* Recent Orders */}
              <div className="flex flex-1 flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)]">
                    Recent Orders
                  </h2>
                  <Link
                    href="/dashboard/user/orders"
                    className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                  >
                    View all &rarr;
                  </Link>
                </div>
                <div className="mt-2.5 flex-1 space-y-2 overflow-y-auto thin-scroll">
                  {!data?.recentOrders?.length ? (
                    <div className="flex h-full min-h-[100px] items-center justify-center rounded-xl bg-[var(--band)] px-4 text-center text-xs text-[var(--muted)]">
                      You have not placed any orders yet.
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
                          <div className="text-[10.5px] text-[var(--muted)] tabular-nums">
                            {formatBDT(o.amount)} &middot; {new Date(o.createdAt).toLocaleDateString()}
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
                    Recent Reviews
                  </h2>
                  <Link
                    href="/dashboard/user/reviews"
                    className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                  >
                    Manage &rarr;
                  </Link>
                </div>
                <div className="mt-2.5 flex-1 space-y-2 overflow-y-auto thin-scroll">
                  {!data?.recentReviews?.length ? (
                    <div className="flex h-full min-h-[96px] items-center justify-center rounded-xl bg-[var(--band)] px-4 text-center text-xs text-[var(--muted)]">
                      Delivered orders can be reviewed here.
                    </div>
                  ) : (
                    data.recentReviews.slice(0, 2).map((r) => (
                      <div
                        key={r._id}
                        className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-bold text-[var(--ink)]">
                            {r.listingId?.title || 'Purchased Item'}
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
                    {isApprovedSeller ? 'Seller Studio' : 'Start Earning'}
                  </div>
                  <div className="font-display truncate text-sm font-extrabold">
                    {isApprovedSeller ? 'Switch to Seller Dashboard' : 'Upgrade to Verified Seller'}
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
                    Marketplace
                  </div>
                  <div className="font-display truncate text-sm font-extrabold text-[var(--ink)]">
                    Browse Verified Local Deals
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
