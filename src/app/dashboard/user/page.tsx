'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Heart, ShoppingBag, Star, Wallet } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { KpiCard, StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/components/providers/ThemeProvider';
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
  const isDark = theme === 'dark';
  const chartBrand = isDark ? '#32C2A2' : '#136656';
  const chartFill = isDark ? 'rgba(50,194,162,0.18)' : '#E6F2EE';
  const chartGrid = isDark ? '#23342F' : '#EBF1EE';
  const chartTick = isDark ? '#93A7A1' : '#5A6D67';
  const tooltipStyle = {
    backgroundColor: isDark ? '#14201D' : '#FFFFFF',
    border: `1px solid ${isDark ? '#23342F' : '#DFEAE5'}`,
    borderRadius: 12,
    color: isDark ? '#EEF4F2' : '#102521',
  };

  const [data, setData] = useState<UserAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: UserAnalyticsData }>('/analytics/user')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      roleScope="user"
      title="Buyer Dashboard Overview"
      subtitle="Track orders, spending analytics, wishlist price drops, and reviews"
    >
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Total Orders Placed"
              value={data?.summary.totalOrders ?? 0}
              sub={`${data?.summary.activeOrders ?? 0} in progress`}
              icon={<ShoppingBag className="h-4 w-4" />}
            />
            <KpiCard
              label="Total Amount Spent"
              value={formatBDT(data?.summary.totalSpent ?? 0)}
              sub={`${data?.summary.deliveredOrders ?? 0} delivered`}
              icon={<Wallet className="h-4 w-4" />}
            />
            <KpiCard
              label="Wishlist Items"
              value={data?.summary.wishlistCount ?? 0}
              sub="Price-drop alerts active"
              icon={<Heart className="h-4 w-4" />}
            />
            <KpiCard
              label="Reviews Written"
              value={data?.recentReviews?.length ?? 0}
              sub="Verified buyer feedback"
              icon={<Star className="h-4 w-4" />}
            />
          </div>

          {/* Spending Chart */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h2 className="text-base font-extrabold text-[var(--ink)]">Monthly Spending Trend</h2>
            <div className="mt-4 h-60 w-full">
              {data?.monthlySpending && data.monthlySpending.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.monthlySpending}>
                    <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: chartTick }} />
                    <YAxis tick={{ fontSize: 12, fill: chartTick }} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => formatBDT(val)} />
                    <Area
                      type="monotone"
                      dataKey="spent"
                      stroke={chartBrand}
                      strokeWidth={2.5}
                      fill={chartFill}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
                  No completed spending history yet.
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Orders */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[var(--ink)]">Recent Orders</h2>
                <Link
                  href="/dashboard/user/orders"
                  className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {!data?.recentOrders?.length ? (
                  <p className="text-sm text-[var(--muted)]">You have not placed any orders yet.</p>
                ) : (
                  data.recentOrders.map((o) => (
                    <Link
                      key={o._id}
                      href={`/dashboard/user/orders/${o._id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-soft)] p-3 hover:border-[var(--brand)]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[var(--ink)]">
                          {o.listingSnapshot?.title}
                        </div>
                        <div className="text-xs text-[var(--muted)] tabular-nums">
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
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[var(--ink)]">Recent Reviews</h2>
                <Link
                  href="/dashboard/user/reviews"
                  className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                >
                  Manage
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {!data?.recentReviews?.length ? (
                  <p className="text-sm text-[var(--muted)]">No reviews submitted yet.</p>
                ) : (
                  data.recentReviews.map((r) => (
                    <div key={r._id} className="rounded-xl border border-[var(--border-soft)] p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[var(--ink)]">
                          {r.listingId?.title || 'Purchased Item'}
                        </span>
                        <span className="font-bold text-[var(--accent)]">{'★'.repeat(r.rating)}</span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--muted)] line-clamp-2">{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
