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
          <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6">
            <h2 className="text-base font-extrabold text-[#141917]">Monthly Spending Trend</h2>
            <div className="mt-4 h-60 w-full">
              {data?.monthlySpending && data.monthlySpending.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.monthlySpending}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFECE5" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#5B645F' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#5B645F' }} />
                    <Tooltip formatter={(val: number) => formatBDT(val)} />
                    <Area
                      type="monotone"
                      dataKey="spent"
                      stroke="#0E5A46"
                      strokeWidth={2.5}
                      fill="#E6F2EE"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#5B645F]">
                  No completed spending history yet.
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Orders */}
            <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#141917]">Recent Orders</h2>
                <Link
                  href="/dashboard/user/orders"
                  className="text-xs font-bold text-[#0E5A46] hover:underline"
                >
                  View all
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {!data?.recentOrders?.length ? (
                  <p className="text-sm text-[#5B645F]">You have not placed any orders yet.</p>
                ) : (
                  data.recentOrders.map((o) => (
                    <Link
                      key={o._id}
                      href={`/dashboard/user/orders/${o._id}`}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#EFECE5] p-3 hover:border-[#0E5A46]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[#141917]">
                          {o.listingSnapshot?.title}
                        </div>
                        <div className="text-xs text-[#5B645F] tabular-nums">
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
            <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#141917]">Recent Reviews</h2>
                <Link
                  href="/dashboard/user/reviews"
                  className="text-xs font-bold text-[#0E5A46] hover:underline"
                >
                  Manage
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {!data?.recentReviews?.length ? (
                  <p className="text-sm text-[#5B645F]">No reviews submitted yet.</p>
                ) : (
                  data.recentReviews.map((r) => (
                    <div key={r._id} className="rounded-xl border border-[#EFECE5] p-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#141917]">
                          {r.listingId?.title || 'Purchased Item'}
                        </span>
                        <span className="font-bold text-[#C85A28]">{'★'.repeat(r.rating)}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#5B645F] line-clamp-2">{r.comment}</p>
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
