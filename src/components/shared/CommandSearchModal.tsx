'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2, Search, Sparkles, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatBDTLocale } from '@/lib/i18n';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { Listing } from '@/types';

interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_CATEGORIES = [
  { label: 'Electronics', bn: 'ইলেকট্রনিক্স', slug: 'electronics' },
  { label: 'Furniture', bn: 'ফার্নিচার', slug: 'furniture' },
  { label: 'Vehicles', bn: 'যানবাহন', slug: 'vehicles' },
  { label: 'Books', bn: 'বইপত্র', slug: 'books' },
  { label: 'Fashion', bn: 'ফ্যাশন', slug: 'fashion' },
];

export function CommandSearchModal({ open, onClose }: CommandSearchModalProps) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      apiFetch<{ success: boolean; data: Listing[] }>(
        `/listings?search=${encodeURIComponent(trimmed)}&limit=6`,
      )
        .then((res) => {
          if (!cancelled) setResults(res.data || []);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    onClose();
    router.push(q ? `/listings?search=${encodeURIComponent(q)}` : '/listings');
  };

  const openAi = () => {
    onClose();
    window.dispatchEvent(new CustomEvent('bechedaw:open-ai'));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[12vh] backdrop-blur-[4px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-float)]">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-b border-[var(--border-soft)] px-4 py-3.5"
        >
          <Search className="h-[18px] w-[18px] shrink-0 text-[var(--brand-text)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('cmdPlaceholder')}
            className="w-full bg-transparent text-sm font-medium text-[var(--ink)] placeholder:text-[var(--subtle)] focus:outline-none"
          />
          {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--brand-text)]" />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </form>

        <div className="thin-scroll max-h-[60vh] overflow-y-auto p-3">
          {!query.trim() ? (
            <div className="space-y-4 p-1">
              <div>
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {t('cmdQuick')}
                </div>
                <div className="flex flex-wrap gap-2">
                  {QUICK_CATEGORIES.map((c) => (
                    <Link
                      key={c.slug}
                      href={`/categories/${c.slug}`}
                      onClick={onClose}
                      className="rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--brand)] hover:text-[var(--brand-text)]"
                    >
                      {lang === 'bn' ? c.bn : c.label}
                    </Link>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={openAi}
                className="flex w-full items-center justify-between rounded-2xl border border-[var(--brand)]/20 bg-[var(--brand-soft)] px-4 py-3 text-left transition-colors hover:border-[var(--brand)] cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-xs font-bold text-[var(--brand-text)]">
                  <Sparkles className="h-4 w-4" />
                  {t('cmdAskAi')}
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--brand-text)]" />
              </button>
            </div>
          ) : loading ? (
            <div className="py-10 text-center text-xs font-semibold text-[var(--muted)]">
              {t('aiSearching')}
            </div>
          ) : results.length === 0 ? (
            <div className="space-y-3 py-8 text-center">
              <p className="text-sm font-semibold text-[var(--ink)]">
                {t('cmdNoResults')} &ldquo;{query}&rdquo;
              </p>
              <button
                type="button"
                onClick={openAi}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--brand)] px-4 py-2 text-xs font-bold text-[var(--brand-ink)] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t('cmdAskAi')}
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item) => (
                <Link
                  key={item._id}
                  href={`/listings/${item._id}`}
                  onClick={onClose}
                  className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-[var(--surface-soft)]"
                >
                  <img
                    src={
                      item.images?.[0] ||
                      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=160&q=80'
                    }
                    alt={item.title}
                    className="h-11 w-11 shrink-0 rounded-[10px] border border-[var(--border-soft)] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[var(--ink)]">{item.title}</div>
                    <div className="truncate text-xs text-[var(--muted)]">
                      {item.location} &middot; {item.condition}
                    </div>
                  </div>
                  <div className="shrink-0 text-sm font-extrabold text-[var(--brand-text)] tabular-nums">
                    {formatBDTLocale(item.price, lang)}
                  </div>
                </Link>
              ))}

              <button
                type="button"
                onClick={handleSubmit}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-soft)] bg-[var(--surface-soft)] py-2.5 text-xs font-bold text-[var(--ink)] hover:border-[var(--brand)] hover:text-[var(--brand-text)] cursor-pointer"
              >
                {t('cmdViewAll')}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-soft)] bg-[var(--surface-soft)]/60 px-4 py-2 text-[11px] font-medium text-[var(--muted)]">
          <span>Bechedaw.com Live Search</span>
          <span>{t('cmdHint')}</span>
        </div>
      </div>
    </div>
  );
}
