import { API_BASE_URL, getStoredJwt } from './auth-client';

export class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const PUBLIC_CACHE_TTL_MS = 20_000;
const PERSIST_CACHE_PREFIX = 'bechedaw_swr_v1:';
const PERSIST_TTL_MS = 24 * 60 * 60 * 1000; // 24h stale-while-revalidate preview window
const MAX_PERSIST_ENTRIES = 24;
const PUBLIC_GET_PREFIXES = [
  '/categories',
  '/listings/featured',
  '/listings/locations',
  '/listings?',
  '/reviews/testimonials',
  '/brand-promotions/active',
  '/brand-promotions/plans',
];

const getCache = new Map<string, { value: unknown; expiresAt: number }>();
const inflightGets = new Map<string, Promise<unknown>>();
let prewarmedOnce = false;

function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return path.startsWith('http') ? path : `${API_BASE_URL}${normalizedPath}`;
}

function isCacheablePublicGet(path: string, method: string): boolean {
  if (method !== 'GET' || path.startsWith('http')) return false;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return (
    normalized === '/listings' ||
    PUBLIC_GET_PREFIXES.some((prefix) => normalized.startsWith(prefix))
  );
}

function clearPersistCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(PERSIST_CACHE_PREFIX)) keysToRemove.push(k);
    }
    for (const k of keysToRemove) window.localStorage.removeItem(k);
  } catch {
    // ignore storage errors (private browsing / disabled storage)
  }
}

function writePersistEntry(url: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    const key = `${PERSIST_CACHE_PREFIX}${url}`;
    const payload = JSON.stringify({ value, savedAt: Date.now() });
    if (payload.length > 350_000) return; // avoid blowing localStorage quota

    // Keep storage bounded to the newest entries
    const existing: { key: string; savedAt: number }[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(PERSIST_CACHE_PREFIX) || k === key) continue;
      try {
        const parsed = JSON.parse(window.localStorage.getItem(k) || '{}') as { savedAt?: number };
        existing.push({ key: k, savedAt: parsed.savedAt || 0 });
      } catch {
        existing.push({ key: k, savedAt: 0 });
      }
    }
    if (existing.length >= MAX_PERSIST_ENTRIES) {
      existing.sort((a, b) => a.savedAt - b.savedAt);
      for (const old of existing.slice(0, existing.length - MAX_PERSIST_ENTRIES + 1)) {
        window.localStorage.removeItem(old.key);
      }
    }
    window.localStorage.setItem(key, payload);
  } catch {
    // ignore quota / privacy errors
  }
}

/**
 * Reads a safe public GET snapshot (memory first, then 24h localStorage SWR cache)
 * so pages paint real catalog data immediately while a cold-starting backend wakes up.
 * Never call for private/authenticated endpoints.
 */
export function readPublicSnapshot<T = unknown>(path: string): T | null {
  if (!isCacheablePublicGet(path, 'GET')) return null;
  const url = resolveApiUrl(path);
  const mem = getCache.get(url);
  if (mem) return mem.value as T;
  if (typeof window === 'undefined') return null;

  try {
    const key = `${PERSIST_CACHE_PREFIX}${url}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { value?: T; savedAt?: number };
    if (!parsed.savedAt || Date.now() - parsed.savedAt > PERSIST_TTL_MS) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed.value ?? null;
  } catch {
    return null;
  }
}

/**
 * Fires a single lightweight /health ping on first visit to wake Render immediately,
 * even for logged-out visitors landing on static routes.
 */
export function prewarmServer(): void {
  if (typeof window === 'undefined' || prewarmedOnce) return;
  prewarmedOnce = true;
  fetch(`${API_BASE_URL}/health`, {
    method: 'GET',
    cache: 'no-store',
    keepalive: true,
  }).catch(() => {
    // silent background wake-up only
  });
}

export function clearApiCache(): void {
  getCache.clear();
  clearPersistCache();
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = resolveApiUrl(path);
  const canCache = isCacheablePublicGet(normalizedPath, method);

  if (canCache) {
    const cached = getCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }
    const existing = inflightGets.get(url);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const run = (async () => {
    const token = getStoredJwt();
    const isFormData = options.body instanceof FormData;

    const headers: Record<string, string> = {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...((options.headers as Record<string, string>) || {}),
    };

    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json() : await res.text();

    if (!res.ok) {
      const msg =
        typeof data === 'object' && data !== null && 'message' in data
          ? String((data as { message: string }).message)
          : `Request failed (${res.status})`;
      throw new ApiError(res.status, msg, data);
    }

    if (canCache) {
      getCache.set(url, { value: data, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS });
      writePersistEntry(url, data);
    } else if (method !== 'GET') {
      getCache.clear();
      clearPersistCache();
    }

    return data as T;
  })();

  if (canCache) {
    inflightGets.set(url, run);
    try {
      return await run;
    } finally {
      inflightGets.delete(url);
    }
  }

  return run;
}

export async function uploadFileToServer(file: File, folder = 'bechedaw/uploads'): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);

  const res = await apiFetch<{ success: boolean; data: { url: string } }>('/upload', {
    method: 'POST',
    body: formData,
  });
  return res.data.url;
}
