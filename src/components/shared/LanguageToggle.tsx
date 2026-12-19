'use client';

import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { cn } from '@/lib/utils';

export function LanguageToggle({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { lang, setLang } = useLanguage();
  const pillId = useId();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        'inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] p-[3px]',
        compact ? 'h-8' : 'h-9',
        className,
      )}
    >
      {(
        [
          { code: 'en', label: 'EN', isBn: false },
          { code: 'bn', label: 'বাং', isBn: true },
        ] as const
      ).map((opt) => {
        const active = lang === opt.code;
        return (
          <motion.button
            key={opt.code}
            type="button"
            onClick={() => setLang(opt.code)}
            whileTap={{ scale: 0.94 }}
            aria-pressed={active}
            className={cn(
              'relative inline-flex items-center justify-center rounded-full font-bold leading-none transition-colors duration-150 cursor-pointer',
              opt.isBn && 'font-bn',
              compact
                ? opt.isBn
                  ? 'h-6 px-2 text-[11px]'
                  : 'h-6 px-2 text-[10px]'
                : opt.isBn
                  ? 'h-7 px-2.5 text-[12px]'
                  : 'h-7 px-2.5 text-[11px]',
              active
                ? 'text-[var(--brand-ink)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]',
            )}
          >
            {active && (
              <motion.span
                layoutId={`lang-pill-${pillId}`}
                transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[var(--brand)] shadow-xs"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
