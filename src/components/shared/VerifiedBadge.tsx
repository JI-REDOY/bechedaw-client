'use client';

import React from 'react';
import { BadgeCheck, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { cn } from '@/lib/utils';

/**
 * Compact emerald + honey-gold verified crest pill (for cards, headers, tables, navbars).
 */
export function VerifiedPill({
  label,
  size = 'sm',
  variant = 'emerald',
  className,
}: {
  label?: string;
  size?: 'xs' | 'sm';
  variant?: 'emerald' | 'gold' | 'dark';
  className?: string;
}) {
  const { tr } = useLanguage();
  const text = label || tr('NID Verified', 'NID ভেরিফায়েড');

  const styles =
    variant === 'gold'
      ? 'border-[#F2B142]/55 bg-[#FFF5E0] text-[#6B4300] dark:bg-[#312510] dark:text-[#F6CA70]'
      : variant === 'dark'
        ? 'border-[#F2B142]/45 bg-[#F2B142]/15 text-[#F6CA70]'
        : 'border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[var(--brand-text)]';

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full border font-extrabold tracking-tight',
        size === 'xs' ? 'px-2 py-[2px] text-[9.5px]' : 'px-2.5 py-0.5 text-[10.5px]',
        styles,
        className,
      )}
    >
      <ShieldCheck className={size === 'xs' ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} />
      <span>{text}</span>
    </span>
  );
}

/**
 * Tiny circular check icon pinned next to a verified user/seller name or avatar corner.
 */
export function VerifiedAvatarMark({
  className,
  size = 'md',
}: {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';
  const iconDims =
    size === 'sm' ? 'h-2.5 w-2.5' : size === 'lg' ? 'h-4 w-4' : 'h-3 w-3';

  return (
    <span
      title="NID Verified Identity"
      className={cn(
        'inline-flex items-center justify-center rounded-full border-2 border-[var(--surface)] bg-gradient-to-br from-[#1B9E83] to-[#0E594A] text-[#F6CA70] shadow-sm',
        dims,
        className,
      )}
    >
      <BadgeCheck className={iconDims} />
    </span>
  );
}

/**
 * Official engraved rosette SVG Trust Seal displayed on verified profiles & public profile pages.
 */
export function VerifiedSeal({
  className,
  size = 76,
}: {
  className?: string;
  size?: number;
}) {
  const { tr } = useLanguage();
  return (
    <div
      className={cn('inline-flex select-none flex-col items-center', className)}
      title={tr('NID Verified Official Identity Seal', 'NID যাচাইকৃত অফিসিয়াল সিল')}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        aria-label="Verified Identity Seal"
        className="drop-shadow-[0_6px_16px_rgba(242,177,66,0.28)]"
      >
        <defs>
          <linearGradient id="bchdSealGold" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FBE094" />
            <stop offset="50%" stopColor="#F2B142" />
            <stop offset="100%" stopColor="#C98A1B" />
          </linearGradient>
          <linearGradient id="bchdSealEmerald" x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1D9C82" />
            <stop offset="100%" stopColor="#0C4A3E" />
          </linearGradient>
        </defs>
        {/* Outer Scalloped Rosette */}
        <path
          d="M50 4 L58 11 L69 9 L74 19 L85 21 L86 32 L95 39 L91 50 L95 61 L86 68 L85 79 L74 81 L69 91 L58 89 L50 96 L42 89 L31 91 L26 81 L15 79 L14 68 L5 61 L9 50 L5 39 L14 32 L15 21 L26 19 L31 9 L42 11 Z"
          fill="url(#bchdSealGold)"
        />
        {/* Inner Emerald Core */}
        <circle cx="50" cy="50" r="35" fill="url(#bchdSealEmerald)" stroke="#FFF5D6" strokeWidth="1.8" />
        {/* Dashed Gold Precision Ring */}
        <circle
          cx="50"
          cy="50"
          r="29"
          stroke="#F6CA70"
          strokeWidth="1.2"
          strokeDasharray="2.5 2.5"
          opacity="0.9"
        />
        {/* Shield Check Icon */}
        <path
          d="M50 28 L65 34.5 V48 C65 58.2 58.4 66.8 50 70 C41.6 66.8 35 58.2 35 48 V34.5 L50 28 Z"
          fill="#0B2E27"
          fillOpacity="0.45"
          stroke="#FBE094"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M42.5 49 L47.8 54.3 L58.5 43"
          stroke="#5CE0C1"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="-mt-2 whitespace-nowrap rounded-full border border-[#F2B142]/70 bg-[#0D2E27] px-2.5 py-[2px] text-[8.5px] font-black uppercase tracking-[0.12em] text-[#FBE094] shadow-sm">
        {tr('Verified Seal', 'ভেরিফায়েড সিল')}
      </span>
    </div>
  );
}
