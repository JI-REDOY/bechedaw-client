'use client';

import { useEffect, useState } from 'react';

const HIGHLIGHT_MS = 4000;

/**
 * Reads ?highlight=<id> (or custom param like ?ticket=<id>) or #hash from the current URL,
 * smoothly scrolls the visible matching [data-highlight-id="<id>"] element into center view,
 * and returns the active highlightId for ~4s so pages can apply the .notif-highlight pulse.
 */
export function useHighlightParam(
  ready: boolean,
  paramNames: string[] = ['highlight', 'ticket'],
): string | null {
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const onNav = () => setTick((t) => t + 1);
    window.addEventListener('bechedaw:notif-navigate', onNav);
    window.addEventListener('hashchange', onNav);
    window.addEventListener('popstate', onNav);
    return () => {
      window.removeEventListener('bechedaw:notif-navigate', onNav);
      window.removeEventListener('hashchange', onNav);
      window.removeEventListener('popstate', onNav);
    };
  }, []);

  useEffect(() => {
    if (!ready || typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    let target: string | null = null;
    for (const key of paramNames) {
      const val = params.get(key);
      if (val && val.trim()) {
        target = val.trim();
        break;
      }
    }
    if (!target && window.location.hash) {
      target = window.location.hash.replace(/^#/, '').trim() || null;
    }
    if (!target) return;

    setHighlightId(target);

    const scrollTimer = window.setTimeout(() => {
      // Pick the currently visible element (handles separate mobile card & desktop table row!)
      const matches = Array.from(
        document.querySelectorAll<HTMLElement>(`[data-highlight-id="${CSS.escape(target!)}"]`),
      );
      const visible = matches.find((el) => el.offsetParent !== null) || matches[0];
      if (visible) {
        visible.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 160);

    const clearTimer = window.setTimeout(() => {
      setHighlightId((cur) => (cur === target ? null : cur));
    }, HIGHLIGHT_MS);

    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, tick]);

  return highlightId;
}
