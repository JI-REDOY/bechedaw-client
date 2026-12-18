'use client';

import { createAuthClient } from 'better-auth/react';

export const AUTH_BASE_URL = process.env.NEXT_PUBLIC_AUTH_URL || 'http://localhost:5000';
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const authClient = createAuthClient({
  baseURL: AUTH_BASE_URL,
  fetchOptions: {
    credentials: 'include',
  },
});

const JWT_STORAGE_KEY = 'bechedaw_jwt';

export function getStoredJwt(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(JWT_STORAGE_KEY);
}

export function setStoredJwt(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem(JWT_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(JWT_STORAGE_KEY);
  }
}

/**
 * Fetches a fresh BetterAuth JWT from /api/auth/token (enabled by BetterAuth's JWT plugin)
 * so every protected Express API call sends Authorization: Bearer <jwt>.
 */
export async function fetchAndStoreJwt(): Promise<string | null> {
  try {
    const res = await fetch(`${AUTH_BASE_URL}/api/auth/token`, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        setStoredJwt(null);
      }
      return null;
    }
    const json = (await res.json()) as { token?: string };
    if (json?.token) {
      setStoredJwt(json.token);
      return json.token;
    }
    setStoredJwt(null);
    return null;
  } catch {
    return null;
  }
}
