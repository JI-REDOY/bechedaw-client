'use client';

import React from 'react';
import { Badge } from '@/components/ui/Badge';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { translateStatus } from '@/lib/i18n';

export function KpiCard({
  label,
  value,
  sub,
  tone = 'brand',
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  tone?: 'brand' | 'accent';
  icon?: React.ReactNode;
}) {
  return (
    <div className="group flex h-full flex-col justify-between rounded-[18px] border border-[var(--border-soft)] bg-[var(--surface)] p-3.5 shadow-[var(--shadow-card)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--brand)]/35 hover:shadow-[var(--shadow-float)] sm:rounded-[20px] sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-bold text-[var(--muted)] sm:text-xs">
          {label}
        </span>
        {icon && (
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[10px] transition-colors sm:h-8 sm:w-8 ${
              tone === 'accent'
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
            }`}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="font-price mt-1.5 text-[20px] font-extrabold leading-tight text-[var(--ink)] sm:mt-2 sm:text-[23px]">
        {value}
      </div>
      {sub && (
        <div
          className={`mt-1 truncate text-[10.5px] font-bold sm:text-[11px] ${
            tone === 'accent' ? 'text-[var(--accent)]' : 'text-[var(--brand-text)]'
          }`}
        >
          {sub}
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { lang } = useLanguage();
  const s = (status || '').toLowerCase();
  const label = translateStatus(s, lang);
  if (['approved', 'active', 'paid', 'delivered', 'confirmed'].includes(s)) {
    return <Badge tone="success">{label}</Badge>;
  }
  if (['pending', 'shipped'].includes(s)) {
    return <Badge tone="accent">{label}</Badge>;
  }
  if (['rejected', 'cancelled', 'failed', 'refunded'].includes(s)) {
    return <Badge tone="danger">{label}</Badge>;
  }
  if (s === 'sold') {
    return <Badge tone="dark">{label}</Badge>;
  }
  return <Badge tone="neutral">{label}</Badge>;
}
