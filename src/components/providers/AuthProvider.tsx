'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authClient, fetchAndStoreJwt, setStoredJwt } from '@/lib/auth-client';
import { apiFetch } from '@/lib/api';
import type { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  refreshUser: () => Promise<User | null>;
  logout: () => Promise<void>;
  getDashboardPath: () => string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      // Refresh JWT silently if an active BetterAuth session cookie exists
      const token = await fetchAndStoreJwt();
      const res = await apiFetch<{ success: boolean; data: User }>('/auth/me', {
        cache: 'no-store',
        ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      });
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

  const logout = useCallback(async () => {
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
    <AuthContext.Provider value={{ user, isLoading, refreshUser, logout, getDashboardPath }}>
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
