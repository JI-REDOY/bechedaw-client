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
import {
  ArrowUpRight,
  Package,
  PlusCircle,
  Settings,
  ShoppingBag,
  TrendingUp,
  Truck,
} from 'lucide-react';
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
  const chartBrandTop = isDark ? '#5CE0C1' : '#1D8B74';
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

  const [data, setData] = useState<SellerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: SellerAnalytics }>('/analytics/seller')
      .then((res) => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const totalItems = Math.max(data?.summary.listings.total ?? 0, 1);

  return (
    <DashboardShell
      roleScope="seller"
      title="Seller Dashboard Overview"
      subtitle="Inventory status, sales revenue, shipments & quick listing tools"
      actions={
        <Link href="/dashboard/seller/listings/create" className="hidden sm:inline-flex">
          <Button size="sm">
            <PlusCircle className="h-4 w-4" /> New Listing
          </Button>
        </Link>
      }
    >
      <SellerApprovalGate>
        {loading ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[108px] rounded-[20px]" />
              ))}
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <Skeleton className="h-[340px] rounded-[22px] lg:col-span-7" />
              <Skeleton className="h-[340px] rounded-[22px] lg:col-span-5" />
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[92px] rounded-[20px]" />
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 lg:h-full">
            {/* 4 KPI Cards — 2-col on mobile, 4-col on desktop */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-3.5">
              <KpiCard
                label="Sales Revenue"
                value={formatBDT(data?.summary.totalSalesRevenue ?? 0)}
                sub={`Rating ${data?.summary.avgRating || 'New'} ★ (${data?.summary.totalReviews ?? 0})`}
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
                sub={`${(data?.summary.listings.totalViews ?? 0).toLocaleString()} listing views`}
                icon={<ShoppingBag className="h-4 w-4" />}
              />
              <KpiCard
                label="Pending Dispatch"
                value={data?.summary.pendingShipments ?? 0}
                sub="Paid orders awaiting ship"
                tone={data?.summary.pendingShipments ? 'accent' : 'brand'}
                icon={<Truck className="h-4 w-4" />}
              />
            </div>

            {/* Chart + Recent Orders — fills mid viewport */}
            <div className="grid grid-cols-1 gap-4 lg:flex-1 lg:grid-cols-12">
              <div className="flex flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--muted)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--honey)]" />
                      Performance
                    </div>
                    <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)] sm:text-base">
                      Monthly Sales Revenue
                    </h2>
                  </div>
                  <span className="rounded-full border border-[var(--brand)]/20 bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--brand-text)] tabular-nums">
                    {(data?.summary.listings.totalViews ?? 0).toLocaleString()} views
                  </span>
                </div>

                <div className="mt-3 min-h-[220px] w-full flex-1">
                  {data?.monthlyTrends && data.monthlyTrends.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.monthlyTrends} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="sellerBarGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={chartBrandTop} stopOpacity={1} />
                            <stop offset="100%" stopColor={chartBrand} stopOpacity={0.78} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => formatBDT(val)} />
                        <Bar dataKey="revenue" name="Revenue" fill="url(#sellerBarGrad)" radius={[10, 10, 0, 0]} maxBarSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-2xl bg-[var(--band)] text-xs font-medium text-[var(--muted)]">
                      Completed sales revenue will appear here.
                    </div>
                  )}
                </div>

                {/* Inventory Health Strip */}
                <div className="mt-3 space-y-1.5 border-t border-[var(--border-soft)] pt-3">
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--band)]">
                    <div
                      className="bg-[var(--brand)]"
                      style={{ width: `${((data?.summary.listings.active ?? 0) / totalItems) * 100}%` }}
                    />
                    <div
                      className="bg-[var(--honey)]"
                      style={{ width: `${((data?.summary.listings.pending ?? 0) / totalItems) * 100}%` }}
                    />
                    <div
                      className="bg-[var(--accent)]"
                      style={{ width: `${((data?.summary.listings.sold ?? 0) / totalItems) * 100}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[var(--muted)] tabular-nums">
                    <span>● {data?.summary.listings.active ?? 0} Active</span>
                    <span className="text-[var(--honey)]">● {data?.summary.listings.pending ?? 0} Pending Review</span>
                    <span className="text-[var(--accent)]">● {data?.summary.listings.sold ?? 0} Sold</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--muted)]">
                      Fulfillment
                    </div>
                    <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)] sm:text-base">
                      Recent Sales Orders
                    </h2>
                  </div>
                  <Link
                    href="/dashboard/seller/sales"
                    className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                  >
                    Manage all &rarr;
                  </Link>
                </div>

                <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto thin-scroll">
                  {!data?.recentOrders?.length ? (
                    <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-2xl bg-[var(--band)] p-6 text-center">
                      <ShoppingBag className="h-7 w-7 text-[var(--subtle)]" />
                      <p className="mt-2 text-xs font-semibold text-[var(--muted)]">
                        No sales orders received yet.
                      </p>
                    </div>
                  ) : (
                    data.recentOrders.slice(0, 5).map((o) => (
                      <Link
                        key={o._id}
                        href={`/dashboard/user/orders/${o._id}`}
                        className="flex items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-3 transition-all hover:border-[var(--brand)]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {o.listingSnapshot?.image ? (
                            <img
                              src={o.listingSnapshot.image}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
                              <Package className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[var(--ink)] sm:text-[13px]">
                              {o.listingSnapshot?.title}
                            </div>
                            <div className="truncate text-[11px] text-[var(--muted)] tabular-nums">
                              {formatBDT(o.amount)} &middot;{' '}
                              {typeof o.buyerId === 'object' ? o.buyerId.name : 'Buyer'}
                            </div>
                          </div>
                        </div>
                        <StatusBadge status={o.status} />
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Quick Seller Actions Strip — Zero Empty Gap */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-3.5">
              <Link
                href="/dashboard/seller/listings/create"
                className="panel-forest group flex items-center justify-between rounded-[20px] p-4 text-white shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#F6CA70]">
                    Publish Item
                  </div>
                  <div className="font-display mt-0.5 truncate text-sm font-extrabold">Create Listing</div>
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F2B142] text-[#2B1C03] transition-transform group-hover:scale-105">
                  <PlusCircle className="h-4 w-4" />
                </span>
              </Link>

              <Link
                href="/dashboard/seller/listings"
                className="group flex items-center justify-between rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[var(--brand)]/40"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                    Inventory
                  </div>
                  <div className="font-display mt-0.5 truncate text-sm font-extrabold text-[var(--ink)]">
                    My Listings
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--brand-text)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>

              <Link
                href="/dashboard/seller/sales"
                className="group flex items-center justify-between rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[var(--brand)]/40"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                    Orders
                  </div>
                  <div className="font-display mt-0.5 truncate text-sm font-extrabold text-[var(--ink)]">
                    Manage Sales
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--brand-text)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>

              <Link
                href="/dashboard/seller/profile"
                className="group flex items-center justify-between rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] transition-all hover:-translate-y-0.5 hover:border-[var(--brand)]/40"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                    Identity
                  </div>
                  <div className="font-display mt-0.5 truncate text-sm font-extrabold text-[var(--ink)]">
                    Store Profile
                  </div>
                </div>
                <Settings className="h-4 w-4 shrink-0 text-[var(--brand-text)] transition-transform group-hover:rotate-45" />
              </Link>
            </div>
          </div>
        )}
      </SellerApprovalGate>
    </DashboardShell>
  );
}
