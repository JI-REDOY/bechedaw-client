'use client';

import { useEffect } from 'react';
import { API_BASE_URL } from '@/lib/auth-client';

const VISIT_KEY = 'bechedaw-visit-notified';

/**
 * Lightweight, non-blocking visitor alert ping.
 * Fires once per browser tab session; backend skips bots, deduplicates per IP,
 * and sends a Telegram notification if TELEGRAM_BOT_TOKEN & TELEGRAM_CHAT_ID are set.
 */
export function VisitNotifier() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    // Skip local dev reloads unless explicitly enabled
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return;
    }
    try {
      if (window.sessionStorage.getItem(VISIT_KEY) === '1') return;
      window.sessionStorage.setItem(VISIT_KEY, '1');
    } catch {
      // ignore storage errors
    }

    const theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    const lang = document.documentElement.lang === 'bn' ? 'bn' : 'en';
    const payload = {
      path: `${window.location.pathname || '/'}${window.location.search || ''}`.slice(0, 240),
      referrer: document.referrer ? document.referrer.slice(0, 300) : '',
      lang,
      theme,
      screen: `${window.innerWidth}x${window.innerHeight}`,
    };

    const timer = window.setTimeout(() => {
      void fetch(`${API_BASE_URL}/analytics/visit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {
        // Silent — never affect user experience
      });
    }, 900);

    return () => window.clearTimeout(timer);
  }, []);

  return null;
}
