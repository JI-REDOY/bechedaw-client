'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--ink)] transition-all duration-150 hover:border-[var(--brand)] hover:text-[var(--brand-text)] cursor-pointer',
        className,
      )}
    >
      {theme === 'dark' ? (
        <Sun className="h-[15px] w-[15px] transition-transform duration-200 hover:rotate-12" />
      ) : (
        <Moon className="h-[15px] w-[15px] transition-transform duration-200 hover:-rotate-12" />
      )}
    </button>
  );
}
