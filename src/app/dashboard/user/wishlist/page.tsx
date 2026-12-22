'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ListingCard } from '@/components/listings/ListingCard';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { Listing } from '@/types';

export default function UserWishlistPage() {
  const { tr } = useLanguage();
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
      title={tr('My Wishlist', 'আমার উইশলিস্ট')}
      subtitle={tr(
        'Saved listings — you automatically receive notifications when a seller drops the price',
        'সংরক্ষিত পণ্য — দাম কমলেই স্বয়ংক্রিয়ভাবে অ্যালার্ট পাবেন',
      )}
    >
      {loading ? (
        <div className="text-sm text-[var(--muted)]">{tr('Loading wishlist...', 'উইশলিস্ট লোড হচ্ছে...')}</div>
      ) : items.length === 0 ? (
        <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-12 text-center shadow-[var(--shadow-card)]">
          <Heart className="mx-auto h-10 w-10 text-[var(--subtle)]" />
          <h2 className="mt-3 text-base font-extrabold text-[var(--ink)]">
            {tr('No saved listings yet', 'এখনো কোনো পণ্য সেভ করেননি')}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {tr(
              'Tap the heart icon on any listing to save it and get price-drop alerts.',
              'যেকোনো পণ্যের হার্ট আইকনে ক্লিক করে সেভ করুন ও দাম কমার অ্যালার্ট পান।',
            )}
          </p>
          <Link href="/listings" className="mt-5 inline-block">
            <Button>{tr('Browse Listings', 'লিস্টিং দেখুন')}</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <ListingCard
              key={item._id}
              listing={item}
              onWishlistChange={(id, saved) => {
                if (!saved) {
                  setItems((prev) => prev.filter((x) => String(x._id) !== id));
                }
              }}
            />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
