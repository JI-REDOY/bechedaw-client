'use client';

import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { useTheme } from '@/components/providers/ThemeProvider';
import { cn } from '@/lib/utils';

const SPRING = { type: 'spring', stiffness: 360, damping: 24, mass: 0.7 } as const;

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const maskId = useId();

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      whileHover={{ scale: 1.07 }}
      whileTap={{ scale: 0.9 }}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'group relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-colors duration-300',
        isDark
          ? 'border-[#3B311B] bg-[#1D180F] text-[#F6CA70] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_4px_14px_-6px_rgba(242,177,66,0.5)] hover:border-[#F2B142]/60'
          : 'border-[var(--border)] bg-[var(--surface-soft)] text-[#136656] shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] hover:border-[var(--brand)]',
        className,
      )}
    >
      {/* Subtle ambient inner halo */}
      <motion.span
        aria-hidden="true"
        animate={{
          opacity: isDark ? 0.55 : 0.25,
          scale: isDark ? 1 : 0.65,
        }}
        transition={SPRING}
        className={cn(
          'pointer-events-none absolute inset-0 rounded-full blur-[6px]',
          isDark
            ? 'bg-[radial-gradient(circle_at_center,rgba(242,177,66,0.55),transparent_70%)]'
            : 'bg-[radial-gradient(circle_at_center,rgba(19,102,86,0.35),transparent_70%)]',
        )}
      />

      {/* Morphing Sun <-> Crescent Moon SVG + twinkling micro-stars */}
      <motion.svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{ rotate: isDark ? 0 : 40 }}
        transition={SPRING}
        className="relative z-10 overflow-visible"
      >
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          <motion.circle
            initial={false}
            animate={{
              cx: isDark ? 30 : 12.2,
              cy: isDark ? 0 : 4.2,
              r: isDark ? 2 : 7.5,
            }}
            transition={SPRING}
            fill="black"
          />
        </mask>

        {/* Core disc / carved crescent moon */}
        <motion.circle
          cx="12"
          cy="12"
          initial={false}
          animate={{ r: isDark ? 5.2 : 8.2 }}
          transition={SPRING}
          fill="currentColor"
          stroke="none"
          mask={`url(#${maskId})`}
        />

        {/* 8 Solar rays fan out smoothly in dark mode (showing Sun to switch light) */}
        <motion.g
          initial={false}
          animate={{
            opacity: isDark ? 1 : 0,
            scale: isDark ? 1 : 0.45,
          }}
          transition={SPRING}
          style={{ transformOrigin: '12px 12px' }}
          stroke="currentColor"
          strokeWidth="2"
        >
          <line x1="12" y1="2" x2="12" y2="4.2" />
          <line x1="12" y1="19.8" x2="12" y2="22" />
          <line x1="4.93" y1="4.93" x2="6.49" y2="6.49" />
          <line x1="17.51" y1="17.51" x2="19.07" y2="19.07" />
          <line x1="2" y1="12" x2="4.2" y2="12" />
          <line x1="19.8" y1="12" x2="22" y2="12" />
          <line x1="4.93" y1="19.07" x2="6.49" y2="17.51" />
          <line x1="17.51" y1="6.49" x2="19.07" y2="4.93" />
        </motion.g>
      </motion.svg>

      {/* Two subtle twinkling micro-stars when showing Moon */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: isDark ? 0 : 1,
          scale: isDark ? 0 : 1,
        }}
        transition={{ duration: 0.28, delay: isDark ? 0 : 0.08 }}
        className="pointer-events-none absolute right-[6.5px] top-[6.5px] z-10 h-[3px] w-[3px] rounded-full bg-[#F2B142]"
      />
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: isDark ? 0 : 0.85,
          scale: isDark ? 0 : 1,
        }}
        transition={{ duration: 0.28, delay: isDark ? 0 : 0.14 }}
        className="pointer-events-none absolute right-[11px] top-[4.5px] z-10 h-[2px] w-[2px] rounded-full bg-[#136656]"
      />
    </motion.button>
  );
}
