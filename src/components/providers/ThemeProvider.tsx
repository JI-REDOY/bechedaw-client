'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export type ThemeMode = 'light' | 'dark';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: (origin?: ThemeTransitionOrigin) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('light');

  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setThemeState(isDark ? 'dark' : 'light');
  }, []);

  const commitThemeDom = (next: ThemeMode) => {
    setThemeState(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem('bechedaw-theme', next);
    } catch {
      // ignore storage quota errors
    }
  };

  const toggleTheme = (origin?: ThemeTransitionOrigin) => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (docWithVT.startViewTransition && !prefersReduced) {
      const x = origin?.x ?? window.innerWidth - 80;
      const y = origin?.y ?? 32;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      root.style.setProperty('--theme-vt-x', `${x}px`);
      root.style.setProperty('--theme-vt-y', `${y}px`);
      root.style.setProperty('--theme-vt-r', `${maxRadius}px`);

      const transition = docWithVT.startViewTransition(() => {
        flushSync(() => {
          commitThemeDom(next);
        });
      });

      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 520,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {
          // graceful fallback if transition interrupted
        });
      return;
    }

    // Smooth CSS fallback for browsers without View Transitions API
    root.classList.add('theme-transitioning');
    commitThemeDom(next);
    window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 320);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme: commitThemeDom, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
