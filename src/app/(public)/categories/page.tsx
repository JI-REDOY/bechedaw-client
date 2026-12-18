'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Category } from '@/types';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Category[] }>('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="border-b border-[var(--border)] pb-6">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--brand-text)]">
          Structured Marketplace
        </div>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--ink)]">
          Browse by Category
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Explore verified pre-owned items organized into moderated categories across Bangladesh.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat._id}
              href={`/categories/${cat.slug}`}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-all hover:-translate-y-0.5 hover:border-[var(--brand)] hover:shadow-md"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--surface-soft)]">
                <img
                  src={
                    cat.image ||
                    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80'
                  }
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-[var(--ink)] group-hover:text-[var(--brand-text)]">
                    {cat.name}
                  </h2>
                  <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--brand-text)] tabular-nums">
                    {cat.listingCount ?? 0} items
                  </span>
                </div>
                <p className="mt-2 flex-1 text-sm text-[var(--muted)] line-clamp-2">
                  {cat.description || `Browse verified pre-owned ${cat.name.toLowerCase()} listings.`}
                </p>
                <div className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-text)]">
                  Explore {cat.name} <ArrowRight className="h-3.5 w-3.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
