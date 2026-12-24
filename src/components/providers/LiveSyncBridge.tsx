'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { io, type Socket } from 'socket.io-client';
import { toast } from 'sonner';
import { useAuth } from '@/components/providers/AuthProvider';
import { prewarmServer } from '@/lib/api';
import { getStoredJwt } from '@/lib/auth-client';

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL ||
  (process.env.NEXT_PUBLIC_API_URL
    ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '')
    : 'http://localhost:5000');

let globalLiveConnected = false;

export function isLiveSocketConnected(): boolean {
  return globalLiveConnected;
}

function broadcastLiveStatus(connected: boolean) {
  globalLiveConnected = connected;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('bechedaw:live-status', { detail: connected }));
  }
}

/**
 * Global single-connection real-time bridge mounted once in RootLayout.
 * Keeps Navbar bell notifications, Dashboard sidebar badges, and live views
 * synchronized instantly across EVERY page (public + dashboard) without refreshing.
 */
export function LiveSyncBridge() {
  const { user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  // Wake up Render immediately on first page load (even before auth resolves)
  useEffect(() => {
    prewarmServer();
  }, []);

  useEffect(() => {
    if (!user?._id) {
      broadcastLiveStatus(false);
      return;
    }

    const userId = user._id;
    let socket: Socket | null = null;

    socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      auth: (cb) => cb({ token: getStoredJwt() }),
    });

    const onConnect = () => {
      broadcastLiveStatus(true);
      socket?.emit('user:join', userId);
    };

    const onDisconnect = () => {
      broadcastLiveStatus(false);
    };

    const onConnectError = () => {
      broadcastLiveStatus(false);
    };

    const onDataUpdated = (payload: {
      id?: string;
      type?: string;
      title?: string;
      message?: string;
      link?: string;
      at?: number;
    }) => {
      window.dispatchEvent(new CustomEvent('bechedaw:data-updated', { detail: payload }));

      // Show a crisp clickable toast on any actionable real-time notification
      const insideMessages = pathnameRef.current?.startsWith('/dashboard/messages');
      if (payload?.title && !(payload.type === 'new_message' && insideMessages)) {
        const showToast =
          payload.type === 'violation_warning' || payload.type === 'buyer_violation'
            ? toast.warning
            : toast.info;
        showToast(payload.title, {
          description: payload.message ? payload.message.slice(0, 95) : undefined,
          action: payload.link
            ? {
                label: 'Open',
                onClick: () => {
                  router.push(payload.link!);
                  window.dispatchEvent(new CustomEvent('bechedaw:notif-navigate'));
                },
              }
            : undefined,
        });
      }
    };

    const onChatNotif = (payload: { conversationId?: string }) => {
      window.dispatchEvent(new CustomEvent('bechedaw:data-updated', { detail: { type: 'new_message', ...payload } }));
    };

    const onListingUpdated = (payload: { listingId?: string; status?: string }) => {
      window.dispatchEvent(new CustomEvent('bechedaw:listing-updated', { detail: payload }));
    };

    if (socket.connected) onConnect();
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.on('data:updated', onDataUpdated);
    socket.on('chat:notification', onChatNotif);
    socket.on('marketplace:listing-updated', onListingUpdated);

    // Lightweight visibility-aware fallback tick (covers temporary WS drops / mobile sleep)
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        window.dispatchEvent(new CustomEvent('bechedaw:sync-tick'));
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    const tickTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        window.dispatchEvent(new CustomEvent('bechedaw:sync-tick'));
      }
    }, 15_000);

    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(tickTimer);
      socket?.off('connect', onConnect);
      socket?.off('disconnect', onDisconnect);
      socket?.off('connect_error', onConnectError);
      socket?.off('data:updated', onDataUpdated);
      socket?.off('chat:notification', onChatNotif);
      socket?.off('marketplace:listing-updated', onListingUpdated);
      socket?.disconnect();
      broadcastLiveStatus(false);
    };
  }, [user?._id, router]);

  return null;
}
