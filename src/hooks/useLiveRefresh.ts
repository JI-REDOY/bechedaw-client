'use client';

import { useEffect, useRef } from 'react';

/**
 * Automatically re-runs `onRefresh` whenever a real-time Socket.IO `data:updated`
 * event fires or when the browser tab becomes visible again (debounced).
 */
export function useLiveRefresh(onRefresh: () => void | Promise<void>, debounceMs = 300) {
  const cbRef = useRef(onRefresh);
  cbRef.current = onRefresh;

  useEffect(() => {
    let timer: number | null = null;
    const trigger = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void cbRef.current();
      }, debounceMs);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') trigger();
    };

    window.addEventListener('bechedaw:data-updated', trigger);
    window.addEventListener('bechedaw:sync-tick', trigger);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener('bechedaw:data-updated', trigger);
      window.removeEventListener('bechedaw:sync-tick', trigger);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [debounceMs]);
}
