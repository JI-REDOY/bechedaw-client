import React from 'react';
import { Badge } from '@/components/ui/Badge';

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
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
        <span>{label}</span>
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-text)]">
            {icon}
          </span>
        )}
      </div>
      <div className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--ink)] tabular-nums">
        {value}
      </div>
      {sub && (
        <div
          className={`mt-1 text-xs font-bold ${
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
  const s = (status || '').toLowerCase();
  if (['approved', 'active', 'paid', 'delivered', 'confirmed'].includes(s)) {
    return <Badge tone="success">{s.toUpperCase()}</Badge>;
  }
  if (['pending', 'shipped'].includes(s)) {
    return <Badge tone="accent">{s.toUpperCase()}</Badge>;
  }
  if (['rejected', 'cancelled', 'failed', 'refunded'].includes(s)) {
    return <Badge tone="danger">{s.toUpperCase()}</Badge>;
  }
  if (s === 'sold') {
    return <Badge tone="dark">SOLD</Badge>;
  }
  return <Badge tone="neutral">{s.toUpperCase()}</Badge>;
}
