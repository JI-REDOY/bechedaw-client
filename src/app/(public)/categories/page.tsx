'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits, translateCategory } from '@/lib/i18n';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Category } from '@/types';

export default function CategoriesPage() {
  const { lang, tr } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Category[] }>('/categories')
      .then((res) => setCategories(res.data || []))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-6 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:flex-col lg:overflow-hidden lg:px-8 lg:py-5">
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-2 border-b border-[var(--border-soft)] pb-3.5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
            {tr('Structured Marketplace', 'সাজানো মার্কেটপ্লেস')}
          </div>
          <h1 className="font-display mt-0.5 text-2xl font-extrabold tracking-tight text-[var(--ink)] sm:text-[28px]">
            {tr('Browse by Category', 'ক্যাটাগরি অনুযায়ী দেখুন')}
          </h1>
        </div>
        <p className="text-xs font-medium text-[var(--muted)] sm:text-sm">
          {tr(
            'Verified pre-owned goods organized into moderated departments.',
            'মডারেটেড বিভাগ অনুযায়ী সাজানো ভেরিফায়েড পুরোনো পণ্য।',
          )}
        </p>
      </div>

      {loading ? (
        <div className="mt-4 grid flex-1 grid-cols-2 gap-3 lg:min-h-0 lg:grid-cols-3 lg:grid-rows-2 lg:gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-[22px] lg:h-full" />
          ))}
        </div>
      ) : (
        <div className="thin-scroll mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:grid-rows-2 lg:overflow-y-auto">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat._id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.04, ease: 'easeOut' }}
              className="h-[155px] sm:h-[200px] lg:h-full lg:min-h-0"
            >
              <Link
                href={`/categories/${cat.slug}`}
                className="group relative flex h-full w-full flex-col justify-end overflow-hidden rounded-[20px] border border-[var(--border-soft)] bg-[var(--surface-tint)] shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-float)] sm:rounded-[22px]"
              >
                <img
                  src={
                    cat.image ||
                    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80'
                  }
                  alt={cat.name}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1412]/88 via-[#0A1412]/35 to-transparent" />
                <div className="relative z-10 flex items-end justify-between gap-2 p-3.5 text-white sm:p-5">
                  <div className="min-w-0">
                    <div className="mb-1 inline-flex rounded-full border border-white/25 bg-[#0A1C18]/65 px-2 py-0.5 text-[10px] font-bold text-[#5CE0C1] backdrop-blur-md tabular-nums">
                      {lang === 'bn'
                        ? `${toBanglaDigits(cat.listingCount ?? 0)}টি পণ্য`
                        : `${cat.listingCount ?? 0} items`}
                    </div>
                    <h2 className="font-display truncate text-base font-extrabold leading-tight sm:text-xl">
                      {translateCategory(cat.name, lang)}
                    </h2>
                    <p className="mt-0.5 hidden line-clamp-1 text-xs text-white/80 sm:block">
                      {lang === 'bn'
                        ? `${translateCategory(cat.name, lang)}-এর ভেরিফায়েড লিস্টিং দেখুন।`
                        : cat.description || `Explore verified ${cat.name.toLowerCase()} listings.`}
                    </p>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/18 backdrop-blur-md transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:h-9 sm:w-9">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
