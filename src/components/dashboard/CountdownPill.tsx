'use client';

import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits } from '@/lib/i18n';

function formatRemaining(ms: number, bn: boolean): string {
  if (ms <= 0) return bn ? 'মেয়াদ শেষ' : 'Expired';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const raw =
    days > 0
      ? `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`
      : `${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
  if (!bn) return raw;
  return toBanglaDigits(raw)
    .replace('d', 'দিন')
    .replace('h', 'ঘঃ')
    .replace('m', 'মিঃ')
    .replace('s', 'সেঃ');
}

export function CountdownPill({
  expiresAt,
  compact = false,
  className = '',
}: {
  expiresAt?: string | null;
  compact?: boolean;
  className?: string;
}) {
  const { lang } = useLanguage();
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    const endMs = new Date(expiresAt).getTime();
    if (endMs <= Date.now()) return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endMs) window.clearInterval(id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [expiresAt]);

  if (!expiresAt) {
    return (
      <span className={`inline-flex items-center rounded-full bg-[var(--band)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--muted)] ${className}`}>
        {lang === 'bn' ? 'মেয়াদ শেষ' : 'Expired'}
      </span>
    );
  }

  const remaining = new Date(expiresAt).getTime() - now;
  const isLive = remaining > 0;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-bold tabular-nums ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      } ${
        isLive
          ? 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
          : 'bg-[var(--band)] text-[var(--muted)]'
      } ${className}`}
    >
      {isLive && <Clock className={compact ? 'h-2.5 w-2.5 shrink-0' : 'h-3 w-3 shrink-0'} />}
      <span className="whitespace-nowrap">
        {isLive
          ? formatRemaining(remaining, lang === 'bn')
          : lang === 'bn'
            ? 'মেয়াদ শেষ'
            : 'Expired'}
      </span>
    </span>
  );
}
