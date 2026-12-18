import * as React from 'react';
import { cn } from '@/lib/utils';

type BadgeTone = 'brand' | 'accent' | 'neutral' | 'success' | 'danger' | 'dark';

const TONE_CLASSES: Record<BadgeTone, string> = {
  brand: 'bg-[#E6F2EE] text-[#0E5A46] border-[#C9E4DA]',
  accent: 'bg-[#FBECE4] text-[#C85A28] border-[#F3D1BF]',
  neutral: 'bg-[#EFECE5] text-[#5B645F] border-[#E4DFD4]',
  success: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]',
  danger: 'bg-[#FEE2E2] text-[#B42318] border-[#FECACA]',
  dark: 'bg-[#10211B] text-[#6EE7B7] border-[#1E3B31]',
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
        'inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-[11px] font-bold tracking-tight',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
