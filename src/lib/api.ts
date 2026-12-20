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

function isCacheablePublicGet(path: string, method: string): boolean {
  if (method !== 'GET' || path.startsWith('http')) return false;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return (
    normalized === '/listings' ||
    PUBLIC_GET_PREFIXES.some((prefix) => normalized.startsWith(prefix))
  );
}

export function clearApiCache(): void {
  getCache.clear();
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${normalizedPath}`;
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
    } else if (method !== 'GET') {
      getCache.clear();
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
