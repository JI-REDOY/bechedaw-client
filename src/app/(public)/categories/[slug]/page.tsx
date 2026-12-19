'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { translateCategory } from '@/lib/i18n';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import type { Category, Listing, PaginatedResponse } from '@/types';

export default function CategoryDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const { lang, tr } = useLanguage();

  const [category, setCategory] = useState<Category | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    Promise.all([
      apiFetch<{ success: boolean; data: Category }>(`/categories/${slug}`).catch(() => ({
        data: null,
      })),
      apiFetch<PaginatedResponse<Listing>>(`/listings?category=${slug}&limit=24`).catch(() => ({
        data: [],
      })),
    ])
      .then(([catRes, listRes]) => {
        setCategory(catRes.data);
        setListings(listRes.data || []);
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const displayName = translateCategory(
    category?.name || String(slug || '').replace(/-/g, ' '),
    lang,
  );

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/categories"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--muted)] hover:text-[var(--brand-text)]"
      >
        <ArrowLeft className="h-4 w-4" /> {tr('All Categories', 'সব ক্যাটাগরি')}
      </Link>

      <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--brand-text)]">
          {tr('Category Department', 'ক্যাটাগরি বিভাগ')}
        </div>
        <h1 className="mt-1 text-3xl font-extrabold text-[var(--ink)]">{displayName}</h1>
        {category?.description && (
          <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">{category.description}</p>
        )}
      </div>

      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <ListingCardSkeleton key={i} />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-12 text-center shadow-[var(--shadow-card)]">
            <p className="font-bold text-[var(--ink)]">
              {tr('No approved listings in this category yet.', 'এই ক্যাটাগরিতে এখনো কোনো পণ্য নেই।')}
            </p>
            <Link href="/listings" className="mt-4 inline-block">
              <Button>{tr('Browse All Listings', 'সব লিস্টিং দেখুন')}</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-5 lg:grid-cols-4">
            {listings.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
