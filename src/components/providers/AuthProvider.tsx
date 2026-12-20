'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { authClient, fetchAndStoreJwt, setStoredJwt } from '@/lib/auth-client';
import { apiFetch } from '@/lib/api';
import type { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isLoggingOut: boolean;
  refreshUser: () => Promise<User | null>;
  updateWishlist: (wishlist: string[]) => void;
  logout: () => Promise<void>;
  getDashboardPath: () => string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      // Refresh JWT silently if an active BetterAuth session cookie exists
      const token = await fetchAndStoreJwt();
      const res = await apiFetch<{ success: boolean; data: User }>('/auth/me', {
        cache: 'no-store',
        ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      });
      setIsLoggingOut(false);
      setUser(res.data);
      return res.data;
    } catch {
      setStoredJwt(null);
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // Clear logging-out guard once the browser has navigated away from protected routes
  useEffect(() => {
    if (
      isLoggingOut &&
      pathname &&
      !pathname.startsWith('/dashboard') &&
      !pathname.startsWith('/checkout')
    ) {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, pathname]);

  const updateWishlist = useCallback((wishlist: string[]) => {
    setUser((prev) => (prev ? { ...prev, wishlist: wishlist.map(String) } : prev));
  }, []);

  const logout = useCallback(async () => {
    setIsLoggingOut(true);
    try {
      await authClient.signOut();
    } catch {
      // Ignore signout network errors
    } finally {
      setStoredJwt(null);
      setUser(null);
    }
  }, []);

  const getDashboardPath = useCallback(() => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/dashboard/admin';
    if (user.role === 'seller') return '/dashboard/seller';
    return '/dashboard/user';
  }, [user]);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, isLoggingOut, refreshUser, updateWishlist, logout, getDashboardPath }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
