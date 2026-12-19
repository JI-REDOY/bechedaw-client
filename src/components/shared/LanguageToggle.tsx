'use client';

import React from 'react';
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
  const isBn = lang === 'bn';

  return (
    <div
      role="group"
      aria-label="Language switcher: English or Bangla"
      title="Switch language: English / বাংলা"
      className={cn(
        'relative inline-grid shrink-0 grid-cols-2 items-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] p-[3px]',
        compact ? 'h-8 w-[66px]' : 'h-9 w-[78px]',
        className,
      )}
    >
      {/* Pure CSS sliding thumb — immune to sticky-header scroll projection */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-full bg-[var(--brand)] shadow-xs transition-transform duration-200 ease-out',
          isBn ? 'translate-x-full' : 'translate-x-0',
        )}
      />

      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={!isBn}
        className={cn(
          'relative z-10 inline-flex h-full items-center justify-center rounded-full font-bold leading-none transition-colors duration-150 cursor-pointer',
          compact ? 'text-[10px]' : 'text-[11px]',
          !isBn ? 'text-[var(--brand-ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]',
        )}
      >
        EN
      </button>

      <button
        type="button"
        onClick={() => setLang('bn')}
        aria-pressed={isBn}
        className={cn(
          'font-bn relative z-10 inline-flex h-full items-center justify-center rounded-full font-bold leading-none transition-colors duration-150 cursor-pointer',
          compact ? 'text-[11px]' : 'text-[12px]',
          isBn ? 'text-[var(--brand-ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]',
        )}
      >
        বাং
      </button>
    </div>
  );
}
