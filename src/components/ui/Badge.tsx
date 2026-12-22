import * as React from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'brand' | 'accent' | 'neutral' | 'success' | 'danger' | 'dark' | 'honey';

const TONE_CLASSES: Record<BadgeTone, string> = {
  brand:
    'bg-[var(--brand-soft)] text-[var(--brand-text)] border-[var(--brand)]/20',
  accent:
    'bg-[var(--terra-soft)] text-[var(--terra)] border-[var(--terra)]/25',
  honey:
    'bg-[var(--honey-soft)] text-[#9A650A] dark:text-[var(--honey)] border-[var(--honey)]/30',
  neutral:
    'bg-[var(--surface-soft)] text-[var(--muted)] border-[var(--border)]',
  success:
    'bg-[#E6F4EF] text-[#0D4B3F] border-[#BFE2D6] dark:bg-[#12332B] dark:text-[#46D2B2] dark:border-[#235246]',
  danger:
    'bg-[#FEE2E2] text-[#B42318] border-[#FECACA] dark:bg-[#3A1714] dark:text-[#FCA5A5] dark:border-[#6B2620]',
  dark:
    'bg-[#102B26] text-[#5CE0C1] border-[#1E443C]',
};

export function Badge({
  children,
  tone = 'brand',
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-tight',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
