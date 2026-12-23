'use client';

import React, { useCallback, useEffect, useState } from 'react';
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
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { apiFetch } from '@/lib/api';
import { formatNumberLocale, toBanglaDigits } from '@/lib/i18n';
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
  const { lang, tr, formatPrice } = useLanguage();
  const num = (v: number | string) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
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

  const loadOverview = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    apiFetch<{ success: boolean; data: SellerAnalytics }>('/analytics/seller')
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

  const totalItems = Math.max(data?.summary.listings.total ?? 0, 1);

  return (
    <DashboardShell
      roleScope="seller"
      title={tr('Seller Dashboard Overview', 'সেলার ড্যাশবোর্ড সারসংক্ষেপ')}
      subtitle={tr(
        'Inventory status, sales revenue, shipments & quick listing tools',
        'ইনভেন্টরি অবস্থা, বিক্রয় আয়, শিপমেন্ট ও দ্রুত লিস্টিং টুলস',
      )}
      actions={
        <Link href="/dashboard/seller/listings/create" className="hidden sm:inline-flex">
          <Button size="sm">
            <PlusCircle className="h-4 w-4" /> {tr('New Listing', 'নতুন লিস্টিং')}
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
                label={tr('Sales Revenue', 'মোট বিক্রি')}
                value={formatPrice(data?.summary.totalSalesRevenue ?? 0)}
                sub={tr(
                  `Rating ${data?.summary.avgRating || 'New'} ★ (${data?.summary.totalReviews ?? 0})`,
                  `রেটিং ${data?.summary.avgRating ? num(data.summary.avgRating) : 'নতুন'} ★ (${num(data?.summary.totalReviews ?? 0)})`,
                )}
                icon={<TrendingUp className="h-4 w-4" />}
              />
              <KpiCard
                label={tr('Total Listings', 'মোট লিস্টিং')}
                value={num(data?.summary.listings.total ?? 0)}
                sub={tr(
                  `${data?.summary.listings.active ?? 0} active · ${data?.summary.listings.pending ?? 0} pending · ${data?.summary.listings.sold ?? 0} sold`,
                  `${num(data?.summary.listings.active ?? 0)} সক্রিয় · ${num(data?.summary.listings.pending ?? 0)} অপেক্ষমাণ · ${num(data?.summary.listings.sold ?? 0)} বিক্রিত`,
                )}
                icon={<Package className="h-4 w-4" />}
              />
              <KpiCard
                label={tr('Orders Received', 'প্রাপ্ত অর্ডার')}
                value={num(data?.summary.totalOrdersReceived ?? 0)}
                sub={tr(
                  `${(data?.summary.listings.totalViews ?? 0).toLocaleString()} listing views`,
                  `${formatNumberLocale(data?.summary.listings.totalViews ?? 0, lang)} বার দেখা হয়েছে`,
                )}
                icon={<ShoppingBag className="h-4 w-4" />}
              />
              <KpiCard
                label={tr('Pending Dispatch', 'পাঠানোর বাকি')}
                value={num(data?.summary.pendingShipments ?? 0)}
                sub={tr('Paid orders awaiting ship', 'পেইড অর্ডার পাঠানোর অপেক্ষায়')}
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
                      {tr('Performance', 'পারফরম্যান্স')}
                    </div>
                    <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)] sm:text-base">
                      {tr('Monthly Sales Revenue', 'মাসিক বিক্রয় আয়')}
                    </h2>
                  </div>
                  <span className="rounded-full border border-[var(--brand)]/20 bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--brand-text)] tabular-nums">
                    {formatNumberLocale(data?.summary.listings.totalViews ?? 0, lang)} {tr('views', 'ভিউ')}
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
                        <Tooltip contentStyle={tooltipStyle} formatter={(val: number) => formatPrice(val)} />
                        <Bar dataKey="revenue" name={tr('Revenue', 'আয়')} fill="url(#sellerBarGrad)" radius={[10, 10, 0, 0]} maxBarSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-2xl bg-[var(--band)] text-xs font-medium text-[var(--muted)]">
                      {tr('Completed sales revenue will appear here.', 'বিক্রি সম্পন্ন হলে আয় এখানে দেখাবে।')}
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
                    <span>● {num(data?.summary.listings.active ?? 0)} {tr('Active', 'সক্রিয়')}</span>
                    <span className="text-[var(--honey)]">● {num(data?.summary.listings.pending ?? 0)} {tr('Pending Review', 'রিভিউতে')}</span>
                    <span className="text-[var(--accent)]">● {num(data?.summary.listings.sold ?? 0)} {tr('Sold', 'বিক্রিত')}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--muted)]">
                      {tr('Fulfillment', 'ডেলিভারি')}
                    </div>
                    <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)] sm:text-base">
                      {tr('Recent Sales Orders', 'সাম্প্রতিক বিক্রয় অর্ডার')}
                    </h2>
                  </div>
                  <Link
                    href="/dashboard/seller/sales"
                    className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                  >
                    {tr('Manage all →', 'সব দেখুন →')}
                  </Link>
                </div>

                <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto thin-scroll">
                  {!data?.recentOrders?.length ? (
                    <div className="flex h-full min-h-[180px] flex-col items-center justify-center rounded-2xl bg-[var(--band)] p-6 text-center">
                      <ShoppingBag className="h-7 w-7 text-[var(--subtle)]" />
                      <p className="mt-2 text-xs font-semibold text-[var(--muted)]">
                        {tr('No sales orders received yet.', 'এখনো কোনো বিক্রয় অর্ডার আসেনি।')}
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
                            <div className="font-price truncate text-[11px] text-[var(--muted)]">
                              {formatPrice(o.amount)} &middot;{' '}
                              {typeof o.buyerId === 'object' ? o.buyerId.name : tr('Buyer', 'ক্রেতা')}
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

            {/* Bottom Quick Seller Actions Strip */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-3.5">
              <Link
                href="/dashboard/seller/listings/create"
                className="panel-forest group flex items-center justify-between rounded-[20px] p-4 text-white shadow-[var(--shadow-card)] transition-transform hover:-translate-y-0.5"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#F6CA70]">
                    {tr('Publish Item', 'পণ্য দিন')}
                  </div>
                  <div className="font-display mt-0.5 truncate text-sm font-extrabold">
                    {tr('Create Listing', 'নতুন লিস্টিং')}
                  </div>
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
                    {tr('Inventory', 'ইনভেন্টরি')}
                  </div>
                  <div className="font-display mt-0.5 truncate text-sm font-extrabold text-[var(--ink)]">
                    {tr('My Listings', 'আমার লিস্টিং')}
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
                    {tr('Orders', 'অর্ডার')}
                  </div>
                  <div className="font-display mt-0.5 truncate text-sm font-extrabold text-[var(--ink)]">
                    {tr('Manage Sales', 'বিক্রি পরিচালনা')}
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
                    {tr('Identity', 'পরিচিতি')}
                  </div>
                  <div className="font-display mt-0.5 truncate text-sm font-extrabold text-[var(--ink)]">
                    {tr('Store Profile', 'স্টোর প্রোফাইল')}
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
