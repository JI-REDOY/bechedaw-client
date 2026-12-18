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
import { Package, ShoppingBag, Store, TrendingUp, Users } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { KpiCard } from '@/components/dashboard/DashboardWidgets';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/components/providers/ThemeProvider';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/utils';

interface AdminAnalytics {
  summary: {
    totalUsers: number;
    totalBuyers: number;
    totalSellers: number;
    approvedSellers: number;
    pendingSellers: number;
    listings: { total: number; active: number; pending: number; sold: number; rejected: number };
    totalOrders: number;
    totalRevenue: number;
    paidTransactions: number;
    sellerApplications: { pending: number; approved: number; rejected: number };
  };
  popularCategories: { name: string; listingCount: number; avgPrice: number }[];
  monthlyTrends: { label: string; orders: number; revenue: number; listings: number }[];
  topSellers: { sellerId: string; name: string; email: string; totalRevenue: number; orderCount: number }[];
}

export default function AdminOverviewPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const chartBrand = isDark ? '#32C2A2' : '#136656';
  const chartFill = isDark ? 'rgba(50,194,162,0.18)' : '#E6F2EE';
  const chartGrid = isDark ? '#23342F' : '#EBF1EE';
  const chartTick = isDark ? '#93A7A1' : '#5A6D67';
  const chartLabel = isDark ? '#EEF4F2' : '#102521';
  const tooltipStyle = {
    backgroundColor: isDark ? '#14201D' : '#FFFFFF',
    border: `1px solid ${isDark ? '#23342F' : '#DFEAE5'}`,
    borderRadius: 12,
    color: chartLabel,
  };

  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: AdminAnalytics }>('/analytics/admin')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const s = data?.summary;

  return (
    <DashboardShell
      roleScope="admin"
      title="Platform Overview & Analytics"
      subtitle="Real-time metrics aggregated via MongoDB Pipelines ($match, $group, $lookup, $project, $sort)"
    >
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard
              label="Total Revenue"
              value={formatBDT(s?.totalRevenue ?? 0)}
              sub={`${s?.paidTransactions ?? 0} verified payments`}
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <KpiCard
              label="Total Users"
              value={s?.totalUsers ?? 0}
              sub={`${s?.totalBuyers ?? 0} buyers`}
              icon={<Users className="h-4 w-4" />}
            />
            <KpiCard
              label="Sellers"
              value={s?.totalSellers ?? 0}
              sub={`${s?.approvedSellers ?? 0} approved · ${s?.pendingSellers ?? 0} pending`}
              tone={s?.pendingSellers ? 'accent' : 'brand'}
              icon={<Store className="h-4 w-4" />}
            />
            <KpiCard
              label="Listings"
              value={s?.listings.total ?? 0}
              sub={`${s?.listings.active ?? 0} active · ${s?.listings.pending ?? 0} pending · ${s?.listings.sold ?? 0} sold`}
              tone={s?.listings.pending ? 'accent' : 'brand'}
              icon={<Package className="h-4 w-4" />}
            />
            <KpiCard
              label="Total Orders"
              value={s?.totalOrders ?? 0}
              sub={`${s?.sellerApplications.pending ?? 0} apps awaiting review`}
              icon={<ShoppingBag className="h-4 w-4" />}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Monthly Revenue & Order Trends */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[var(--ink)]">
                  Monthly Revenue &amp; Listing Trends
                </h2>
                <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-text)]">
                  $group + $sort
                </span>
              </div>
              <div className="mt-4 h-72 w-full">
                {data?.monthlyTrends && data.monthlyTrends.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.monthlyTrends}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: chartTick }} />
                      <YAxis tick={{ fontSize: 12, fill: chartTick }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name="Revenue (BDT)"
                        stroke={chartBrand}
                        strokeWidth={2.5}
                        fill={chartFill}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
                    No monthly trend data yet.
                  </div>
                )}
              </div>
            </div>

            {/* Popular Categories */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[var(--ink)]">Popular Categories</h2>
                <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-text)]">
                  $lookup
                </span>
              </div>
              <div className="mt-4 h-72 w-full">
                {data?.popularCategories && data.popularCategories.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.popularCategories} layout="vertical" margin={{ left: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
                      <XAxis type="number" tick={{ fontSize: 12, fill: chartTick }} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={96}
                        tick={{ fontSize: 12, fill: chartLabel }}
                      />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Bar dataKey="listingCount" name="Listings" fill={chartBrand} radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
                    No categories data yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Quick Moderation Action Strip & Top Sellers */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-5">
              <h2 className="text-base font-extrabold text-[var(--ink)]">Moderation Shortcuts</h2>
              <div className="mt-4 space-y-2.5">
                <Link
                  href="/dashboard/admin/listings"
                  className="flex items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-bold hover:border-[var(--brand)]"
                >
                  <span>Pending Listings Moderation</span>
                  <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs text-white tabular-nums">
                    {s?.listings.pending ?? 0}
                  </span>
                </Link>
                <Link
                  href="/dashboard/admin/sellers"
                  className="flex items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-bold hover:border-[var(--brand)]"
                >
                  <span>Pending Seller Applications</span>
                  <span className="rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs text-white tabular-nums">
                    {s?.sellerApplications.pending ?? 0}
                  </span>
                </Link>
                <Link
                  href="/dashboard/admin/orders"
                  className="flex items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-3 text-sm font-bold hover:border-[var(--brand)]"
                >
                  <span>Manage Orders &amp; Refunds</span>
                  <span className="text-xs font-extrabold text-[var(--brand-text)] tabular-nums">
                    {s?.totalOrders ?? 0} total
                  </span>
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-7">
              <h2 className="text-base font-extrabold text-[var(--ink)]">Top Performing Sellers</h2>
              <div className="mt-4 overflow-x-auto">
                {!data?.topSellers?.length ? (
                  <p className="text-sm text-[var(--muted)]">No paid seller sales yet.</p>
                ) : (
                  <table className="w-full text-left text-sm tabular-nums">
                    <thead className="border-b border-[var(--border)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                      <tr>
                        <th className="py-2">Seller</th>
                        <th className="py-2">Orders</th>
                        <th className="py-2 text-right">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-soft)]">
                      {data.topSellers.map((ts) => (
                        <tr key={ts.sellerId}>
                          <td className="py-2.5">
                            <div className="font-bold text-[var(--ink)]">{ts.name}</div>
                            <div className="text-xs text-[var(--muted)]">{ts.email}</div>
                          </td>
                          <td className="py-2.5 font-semibold">{ts.orderCount}</td>
                          <td className="py-2.5 text-right font-extrabold text-[var(--brand-text)]">
                            {formatBDT(ts.totalRevenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
