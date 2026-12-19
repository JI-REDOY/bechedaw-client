'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ListingCard } from '@/components/listings/ListingCard';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import type { Listing } from '@/types';

export default function UserWishlistPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Listing[] }>('/users/wishlist')
      .then((res) => setItems(res.data || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      roleScope="user"
      title="My Wishlist"
      subtitle="Saved listings — you automatically receive notifications when a seller drops the price"
    >
      {loading ? (
        <div className="text-sm text-[var(--muted)]">Loading wishlist...</div>
      ) : items.length === 0 ? (
        <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-12 text-center shadow-[var(--shadow-card)]">
          <Heart className="mx-auto h-10 w-10 text-[var(--subtle)]" />
          <h2 className="mt-3 text-base font-extrabold text-[var(--ink)]">No saved listings yet</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Tap the heart icon on any listing to save it and get price-drop alerts.
          </p>
          <Link href="/listings" className="mt-5 inline-block">
            <Button>Browse Listings</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <ListingCard key={item._id} listing={item} compact />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
