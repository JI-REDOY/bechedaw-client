'use client';

import React from 'react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { cn } from '@/lib/utils';

export function LanguageToggle({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { lang, setLang } = useLanguage();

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
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={cn(
          'inline-flex items-center justify-center rounded-full font-bold leading-none transition-all duration-150 cursor-pointer',
          compact ? 'h-6 px-2 text-[10px]' : 'h-7 px-2.5 text-[11px]',
          lang === 'en'
            ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
            : 'text-[var(--muted)] hover:text-[var(--ink)]',
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('bn')}
        aria-pressed={lang === 'bn'}
        className={cn(
          'font-bn inline-flex items-center justify-center rounded-full font-bold leading-none transition-all duration-150 cursor-pointer',
          compact ? 'h-6 px-2 text-[11px]' : 'h-7 px-2.5 text-[12px]',
          lang === 'bn'
            ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
            : 'text-[var(--muted)] hover:text-[var(--ink)]',
        )}
      >
        বাং
      </button>
    </div>
  );
}
