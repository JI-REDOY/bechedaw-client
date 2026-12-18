'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Package, PlusCircle, ShoppingBag, TrendingUp, Truck } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SellerApprovalGate } from '@/components/dashboard/SellerApprovalGate';
import { KpiCard, StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/components/providers/ThemeProvider';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/utils';
import type { Order } from '@/types';

interface SellerAnalytics {
  summary: {
    listings: { active: number; pending: number; sold: number; total: number; totalViews: number };
    totalOrdersReceived: number;
    totalSalesRevenue: number;
    pendingShipments: number;
    avgRating: number;
    totalReviews: number;
  };
  monthlyTrends: { label: string; revenue: number; orders: number }[];
  recentOrders: Order[];
}

export default function SellerOverviewPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const chartBrand = isDark ? '#32C2A2' : '#136656';
  const chartGrid = isDark ? '#23342F' : '#EBF1EE';
  const chartTick = isDark ? '#93A7A1' : '#5A6D67';
  const tooltipStyle = {
    backgroundColor: isDark ? '#14201D' : '#FFFFFF',
    border: `1px solid ${isDark ? '#23342F' : '#DFEAE5'}`,
    borderRadius: 12,
    color: isDark ? '#EEF4F2' : '#102521',
  };

  const [data, setData] = useState<SellerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: SellerAnalytics }>('/analytics/seller')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      roleScope="seller"
      title="Seller Dashboard Overview"
      subtitle="Inventory status, sales revenue, shipments, and aggregation analytics"
      actions={
        <Link href="/dashboard/seller/listings/create">
          <Button size="sm">
            <PlusCircle className="h-4 w-4" /> New Listing
          </Button>
        </Link>
      }
    >
      <SellerApprovalGate>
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
                label="Total Sales Revenue"
                value={formatBDT(data?.summary.totalSalesRevenue ?? 0)}
                sub={`Rating: ${data?.summary.avgRating || 'New'} ★ (${data?.summary.totalReviews ?? 0})`}
                icon={<TrendingUp className="h-4 w-4" />}
              />
              <KpiCard
                label="Total Listings"
                value={data?.summary.listings.total ?? 0}
                sub={`${data?.summary.listings.active ?? 0} active · ${data?.summary.listings.pending ?? 0} pending · ${data?.summary.listings.sold ?? 0} sold`}
                icon={<Package className="h-4 w-4" />}
              />
              <KpiCard
                label="Orders Received"
                value={data?.summary.totalOrdersReceived ?? 0}
                sub={`${data?.summary.listings.totalViews ?? 0} total listing views`}
                icon={<ShoppingBag className="h-4 w-4" />}
              />
              <KpiCard
                label="Pending Shipments"
                value={data?.summary.pendingShipments ?? 0}
                sub="Paid orders awaiting dispatch"
                tone={data?.summary.pendingShipments ? 'accent' : 'brand'}
                icon={<Truck className="h-4 w-4" />}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-7">
                <h2 className="text-base font-extrabold text-[var(--ink)]">
                  Monthly Sales Revenue Trend
                </h2>
                <div className="mt-4 h-64 w-full">
                  {data?.monthlyTrends && data.monthlyTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.monthlyTrends}>
                        <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: chartTick }} />
                        <YAxis tick={{ fontSize: 12, fill: chartTick }} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => formatBDT(val)} />
                        <Bar dataKey="revenue" fill={chartBrand} radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
                      Completed sales revenue will appear here.
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[var(--ink)]">Recent Orders</h2>
                  <Link
                    href="/dashboard/seller/sales"
                    className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                  >
                    Manage sales
                  </Link>
                </div>
                <div className="mt-4 space-y-3">
                  {!data?.recentOrders?.length ? (
                    <p className="text-sm text-[var(--muted)]">No sales orders received yet.</p>
                  ) : (
                    data.recentOrders.map((o) => (
                      <div
                        key={o._id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-soft)] p-3"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-[var(--ink)]">
                            {o.listingSnapshot?.title}
                          </div>
                          <div className="text-xs text-[var(--muted)] tabular-nums">
                            {formatBDT(o.amount)} &middot;{' '}
                            {typeof o.buyerId === 'object' ? o.buyerId.name : 'Buyer'}
                          </div>
                        </div>
                        <StatusBadge status={o.status} />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </SellerApprovalGate>
    </DashboardShell>
  );
}
