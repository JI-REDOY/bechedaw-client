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
import { ArrowRight, Package, ShieldCheck, ShoppingBag, Store, TrendingUp, Users } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { KpiCard } from '@/components/dashboard/DashboardWidgets';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { apiFetch } from '@/lib/api';
import { toBanglaDigits, translateCategory } from '@/lib/i18n';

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
    orderRevenue?: number;
    promoRevenue?: number;
    promoCount?: number;
    activePromos?: number;
    paidTransactions: number;
    sellerApplications: { pending: number; approved: number; rejected: number };
  };
  popularCategories: { name: string; listingCount: number; avgPrice: number }[];
  monthlyTrends: { label: string; orders: number; revenue: number; listings: number }[];
  topSellers: { sellerId: string; name: string; email: string; totalRevenue: number; orderCount: number }[];
}

export default function AdminOverviewPage() {
  const { theme } = useTheme();
  const { lang, tr, formatPrice } = useLanguage();
  const num = (v: number | string) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const isDark = theme === 'dark';
  const chartBrand = isDark ? '#32C2A2' : '#136656';
  const chartHoney = isDark ? '#F5BC56' : '#E09A25';
  const chartGrid = isDark ? '#23342F' : '#EBF1EE';
  const chartTick = isDark ? '#93A7A1' : '#5A6D67';
  const chartLabel = isDark ? '#EEF4F2' : '#102521';
  const tooltipStyle = {
    backgroundColor: isDark ? '#14201D' : '#FFFFFF',
    border: `1px solid ${isDark ? '#23342F' : '#DFEAE5'}`,
    borderRadius: 14,
    color: chartLabel,
    boxShadow: '0 10px 28px -12px rgba(10,30,25,0.22)',
    fontSize: 12,
  };

  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAllCats, setShowAllCats] = useState(false);

  const loadOverview = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    apiFetch<{ success: boolean; data: AdminAnalytics }>('/analytics/admin')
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

  const s = data?.summary;
  const totalListingBar = Math.max(s?.listings.total ?? 0, 1);

  const catChartData = (data?.popularCategories || []).map((c) => ({
    ...c,
    displayName: translateCategory(c.name, lang),
  }));
  const maxCatCount = Math.max(...catChartData.map((c) => c.listingCount), 1);
  const visibleCats = showAllCats ? catChartData : catChartData.slice(0, 5);

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Platform Overview & Analytics', 'প্ল্যাটফর্ম সারসংক্ষেপ ও অ্যানালিটিক্স')}
      subtitle={tr(
        'Live MongoDB aggregation pipelines — revenue, moderation queue & category insights',
        'লাইভ MongoDB অ্যানালিটিক্স — আয়, মডারেশন কিউ ও ক্যাটাগরি বিশ্লেষণ',
      )}
    >
      {loading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton
                key={i}
                className={`h-[104px] rounded-[20px] ${i === 4 ? 'col-span-2 lg:col-span-1' : ''}`}
              />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Skeleton className="h-[290px] rounded-[22px] lg:col-span-7" />
            <Skeleton className="h-[290px] rounded-[22px] lg:col-span-5" />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Skeleton className="h-[220px] rounded-[22px] lg:col-span-5" />
            <Skeleton className="h-[220px] rounded-[22px] lg:col-span-7" />
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 lg:h-full">
          {/* 5 KPI Cards — 2-col mobile (last spans 2 cols cleanly), 5-col desktop */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5 lg:gap-3.5">
            <KpiCard
              label={tr('Total Revenue', 'মোট আয়')}
              value={formatPrice(s?.totalRevenue ?? 0)}
              sub={
                (s?.promoRevenue ?? 0) > 0
                  ? tr(
                      `Orders ${formatPrice(s?.orderRevenue ?? 0)} · Promos ${formatPrice(s?.promoRevenue ?? 0)}`,
                      `অর্ডার ${formatPrice(s?.orderRevenue ?? 0)} · প্রমো ${formatPrice(s?.promoRevenue ?? 0)}`,
                    )
                  : tr(`${s?.paidTransactions ?? 0} verified payments`, `${num(s?.paidTransactions ?? 0)}টি যাচাইকৃত পেমেন্ট`)
              }
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <KpiCard
              label={tr('Total Users', 'মোট ইউজার')}
              value={num(s?.totalUsers ?? 0)}
              sub={tr(`${s?.totalBuyers ?? 0} active buyers`, `${num(s?.totalBuyers ?? 0)} জন সক্রিয় ক্রেতা`)}
              icon={<Users className="h-4 w-4" />}
            />
            <KpiCard
              label={tr('Sellers', 'সেলার')}
              value={num(s?.totalSellers ?? 0)}
              sub={tr(
                `${s?.approvedSellers ?? 0} approved · ${s?.pendingSellers ?? 0} pending`,
                `${num(s?.approvedSellers ?? 0)} অনুমোদিত · ${num(s?.pendingSellers ?? 0)} অপেক্ষমাণ`,
              )}
              tone={s?.pendingSellers ? 'accent' : 'brand'}
              icon={<Store className="h-4 w-4" />}
            />
            <KpiCard
              label={tr('Listings', 'লিস্টিং')}
              value={num(s?.listings.total ?? 0)}
              sub={tr(
                `${s?.listings.active ?? 0} active · ${s?.listings.pending ?? 0} pending`,
                `${num(s?.listings.active ?? 0)} সক্রিয় · ${num(s?.listings.pending ?? 0)} অপেক্ষমাণ`,
              )}
              tone={s?.listings.pending ? 'accent' : 'brand'}
              icon={<Package className="h-4 w-4" />}
            />
            <div className="col-span-2 lg:col-span-1">
              <KpiCard
                label={tr('Total Orders', 'মোট অর্ডার')}
                value={num(s?.totalOrders ?? 0)}
                sub={tr(
                  `${s?.sellerApplications.pending ?? 0} ${(s?.sellerApplications.pending ?? 0) === 1 ? 'app' : 'apps'} in queue`,
                  `${num(s?.sellerApplications.pending ?? 0)}টি আবেদন অপেক্ষায়`,
                )}
                icon={<ShoppingBag className="h-4 w-4" />}
              />
            </div>
          </div>

          {/* Charts Row — Balanced 7/5 Split */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--muted)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--honey)]" />
                    {tr('Revenue Pipeline', 'আয়ের ধারা')}
                  </div>
                  <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)] sm:text-base">
                    {tr('Monthly Revenue & Listing Trends', 'মাসিক আয় ও লিস্টিং ট্রেন্ড')}
                  </h2>
                </div>
                <span className="rounded-full border border-[var(--brand)]/20 bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--brand-text)]">
                  $group + $sort
                </span>
              </div>
              <div className="mt-3 h-52 w-full sm:h-[220px]">
                {data?.monthlyTrends && data.monthlyTrends.length >= 2 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.monthlyTrends} margin={{ top: 6, right: 8, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="adminRevGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chartBrand} stopOpacity={isDark ? 0.34 : 0.24} />
                          <stop offset="95%" stopColor={chartBrand} stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatPrice(v)} />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name={tr('Revenue', 'আয়')}
                        stroke={chartBrand}
                        strokeWidth={2.5}
                        fill="url(#adminRevGrad)"
                        activeDot={{ r: 5, fill: chartHoney, stroke: chartBrand, strokeWidth: 2 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : data?.monthlyTrends && data.monthlyTrends.length === 1 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.monthlyTrends} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                      <defs>
                        <linearGradient id="adminSingleBar" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={isDark ? '#5CE0C1' : '#1D8B74'} stopOpacity={1} />
                          <stop offset="100%" stopColor={chartBrand} stopOpacity={0.8} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={chartGrid} vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: chartTick }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => formatPrice(v)} />
                      <Bar dataKey="revenue" name={tr('Revenue', 'আয়')} fill="url(#adminSingleBar)" radius={[12, 12, 0, 0]} maxBarSize={68} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-2xl bg-[var(--band)] text-xs font-medium text-[var(--muted)]">
                    {tr('No monthly trend data yet.', 'এখনো কোনো মাসিক ডেটা নেই।')}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--muted)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand)]" />
                    {tr('Inventory Mix', 'পণ্যের বিন্যাস')}
                  </div>
                  <h2 className="font-display truncate text-[15px] font-extrabold text-[var(--ink)] sm:text-base">
                    {tr('Popular Categories', 'জনপ্রিয় ক্যাটাগরি')}
                  </h2>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {catChartData.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCats((prev) => !prev)}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--ink)] transition-colors hover:border-[var(--brand)]/40 hover:text-[var(--brand-text)] cursor-pointer"
                    >
                      {showAllCats
                        ? tr('Top 5', 'শীর্ষ ৫')
                        : tr(`All (${catChartData.length})`, `সব (${num(catChartData.length)})`)}
                    </button>
                  )}
                  <span className="rounded-full border border-[var(--brand)]/20 bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--brand-text)]">
                    $lookup
                  </span>
                </div>
              </div>

              <div className="thin-scroll mt-3 flex-1 overflow-y-auto pr-1 sm:max-h-[188px]">
                {visibleCats.length > 0 ? (
                  <div className="space-y-2.5 py-0.5">
                    {visibleCats.map((cat, idx) => {
                      const pct = Math.max((cat.listingCount / maxCatCount) * 100, 6);
                      return (
                        <div
                          key={cat.name}
                          title={`${cat.displayName} — ${cat.listingCount} ${tr('listings', 'লিস্টিং')}${
                            cat.avgPrice ? ` · Avg ${formatPrice(Math.round(cat.avgPrice))}` : ''
                          }`}
                          className="group grid grid-cols-[minmax(122px,152px)_1fr_auto] items-center gap-2.5 rounded-lg px-1 py-0.5 transition-colors hover:bg-[var(--surface-soft)]"
                        >
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span className="w-3.5 shrink-0 text-[10px] font-extrabold text-[var(--subtle)] tabular-nums">
                              {num(idx + 1)}
                            </span>
                            <span className="truncate text-[12px] font-semibold text-[var(--ink)]">
                              {cat.displayName}
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--band)]">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                idx === 0
                                  ? 'bg-gradient-to-r from-[var(--brand)] to-[#1F9E83] dark:to-[#5CE0C1]'
                                  : 'bg-[var(--brand)]/85 group-hover:bg-[var(--brand)]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-price w-6 text-right text-[12px] font-extrabold text-[var(--ink)] tabular-nums">
                            {num(cat.listingCount)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex h-full min-h-[140px] items-center justify-center rounded-2xl bg-[var(--band)] text-xs font-medium text-[var(--muted)]">
                    {tr('No categories data yet.', 'এখনো কোনো ক্যাটাগরি ডেটা নেই।')}
                  </div>
                )}
              </div>

              {/* Listing Status Micro Bar */}
              <div className="mt-3 space-y-1.5 border-t border-[var(--border-soft)] pt-2.5">
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--band)]">
                  <div
                    className="bg-[var(--brand)]"
                    style={{ width: `${((s?.listings.active ?? 0) / totalListingBar) * 100}%` }}
                  />
                  <div
                    className="bg-[var(--honey)]"
                    style={{ width: `${((s?.listings.pending ?? 0) / totalListingBar) * 100}%` }}
                  />
                  <div
                    className="bg-[var(--accent)]"
                    style={{ width: `${((s?.listings.sold ?? 0) / totalListingBar) * 100}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-bold text-[var(--muted)] tabular-nums">
                  <span>● {num(s?.listings.active ?? 0)} {tr('Active', 'সক্রিয়')}</span>
                  <span className="text-[#B87300] dark:text-[#F6CA70]">
                    ● {num(s?.listings.pending ?? 0)} {tr('Pending', 'অপেক্ষমাণ')}
                  </span>
                  <span className="text-[var(--accent)]">● {num(s?.listings.sold ?? 0)} {tr('Sold', 'বিক্রিত')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Row — Forest Moderation Spotlight + Top Sellers Table */}
          <div className="grid grid-cols-1 gap-4 lg:flex-1 lg:grid-cols-12">
            <div className="panel-forest flex flex-col justify-between rounded-[22px] p-4 text-white shadow-[var(--shadow-card)] sm:p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.09em] text-[#F6CA70]">
                    <ShieldCheck className="h-3.5 w-3.5" /> {tr('Moderation Queue', 'মডারেশন কিউ')}
                  </div>
                  <h2 className="font-display mt-0.5 text-[15px] font-extrabold text-white sm:text-base">
                    {tr('Pending Actions', 'অপেক্ষমাণ কাজ')}
                  </h2>
                </div>
                <span className="rounded-full bg-[#32C2A2]/18 px-2.5 py-0.5 text-[10.5px] font-bold text-[#5CE0C1] tabular-nums">
                  {num((s?.listings.pending ?? 0) + (s?.sellerApplications.pending ?? 0))} {tr('open', 'টি বাকি')}
                </span>
              </div>

              <div className="mt-3 space-y-2">
                <Link
                  href="/dashboard/admin/listings"
                  className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-xs font-bold text-white transition-all hover:border-[#32C2A2]/50 hover:bg-white/[0.11]"
                >
                  <span>{tr('Pending Listings Moderation', 'অপেক্ষমাণ লিস্টিং অনুমোদন')}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B142] px-2.5 py-0.5 text-[11px] font-extrabold text-[#2B1C03] tabular-nums">
                    {num(s?.listings.pending ?? 0)} <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
                <Link
                  href="/dashboard/admin/sellers"
                  className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-xs font-bold text-white transition-all hover:border-[#32C2A2]/50 hover:bg-white/[0.11]"
                >
                  <span>{tr('Seller NID Applications', 'সেলার এনআইডি আবেদন')}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B142] px-2.5 py-0.5 text-[11px] font-extrabold text-[#2B1C03] tabular-nums">
                    {num(s?.sellerApplications.pending ?? 0)} <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
                <Link
                  href="/dashboard/admin/orders"
                  className="group flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-xs font-bold text-white transition-all hover:border-[#32C2A2]/50 hover:bg-white/[0.11]"
                >
                  <span>{tr('Orders & Refund Requests', 'অর্ডার ও রিফান্ড অনুরোধ')}</span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#5CE0C1] tabular-nums">
                    {num(s?.totalOrders ?? 0)} {tr('total', 'মোট')} <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </div>
            </div>

            <div className="flex flex-col rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] sm:p-5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-[var(--muted)]">
                    {tr('Leaderboard', 'লিডারবোর্ড')}
                  </div>
                  <h2 className="font-display text-[15px] font-extrabold text-[var(--ink)] sm:text-base">
                    {tr('Top Performing Sellers', 'শীর্ষ বিক্রেতারা')}
                  </h2>
                </div>
                <Link
                  href="/dashboard/admin/sellers"
                  className="text-xs font-bold text-[var(--brand-text)] hover:underline"
                >
                  {tr('All sellers →', 'সব সেলার →')}
                </Link>
              </div>

              <div className="mt-2.5 flex-1 overflow-x-auto">
                {!data?.topSellers?.length ? (
                  <div className="flex h-full min-h-[120px] items-center justify-center rounded-2xl bg-[var(--band)] text-xs font-medium text-[var(--muted)]">
                    {tr('No paid seller sales yet.', 'এখনো কোনো পেইড বিক্রি নেই।')}
                  </div>
                ) : (
                  <>
                    {/* Mobile Compact Cards */}
                    <div className="divide-y divide-[var(--border-soft)] sm:hidden">
                      {data.topSellers.slice(0, 4).map((ts) => (
                        <div key={ts.sellerId} className="flex items-center justify-between gap-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[10.5px] font-extrabold text-[var(--brand-text)]">
                              {ts.name.slice(0, 2).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-[var(--ink)]">{ts.name}</div>
                              <div className="text-[10.5px] text-[var(--muted)]">
                                {num(ts.orderCount)} {tr('orders', 'টি অর্ডার')}
                              </div>
                            </div>
                          </div>
                          <span className="font-price shrink-0 text-xs font-extrabold text-[var(--brand-text)]">
                            {formatPrice(ts.totalRevenue)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table */}
                    <table className="hidden w-full min-w-[380px] text-left text-xs tabular-nums sm:table sm:text-sm">
                    <thead className="border-b border-[var(--border-soft)] text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                      <tr>
                        <th className="py-2">{tr('Seller', 'সেলার')}</th>
                        <th className="py-2">{tr('Orders', 'অর্ডার')}</th>
                        <th className="py-2 text-right">{tr('Revenue', 'আয়')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-soft)]">
                      {data.topSellers.slice(0, 4).map((ts) => (
                        <tr key={ts.sellerId} className="transition-colors hover:bg-[var(--surface-soft)]">
                          <td className="py-2">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[10.5px] font-extrabold text-[var(--brand-text)]">
                                {ts.name.slice(0, 2).toUpperCase()}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-bold text-[var(--ink)] sm:text-[13px]">
                                  {ts.name}
                                </div>
                                <div className="truncate text-[10.5px] text-[var(--muted)]">{ts.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-2 text-xs font-bold text-[var(--ink)]">{num(ts.orderCount)}</td>
                          <td className="font-price py-2 text-right text-xs font-extrabold text-[var(--brand-text)] sm:text-[13px]">
                            {formatPrice(ts.totalRevenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
