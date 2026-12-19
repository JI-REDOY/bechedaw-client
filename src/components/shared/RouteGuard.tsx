'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/components/providers/AuthProvider';
import type { UserRole } from '@/types';

interface RouteGuardProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

/**
 * Protects private routes cleanly without redirecting logged-in users on page refresh:
 * waits until AuthProvider finishes resolving session/JWT before making any redirect decision.
 */
export function RouteGuard({ children, allowedRoles }: RouteGuardProps) {
  const { user, isLoading, isLoggingOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const rolesKey = allowedRoles ? allowedRoles.join(',') : '';

  useEffect(() => {
    if (isLoading || isLoggingOut) return;

    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }

    if (rolesKey) {
      const allowed = rolesKey.split(',') as UserRole[];
      if (!allowed.includes(user.role)) {
        router.replace('/unauthorized');
      }
    }
  }, [user, isLoading, isLoggingOut, rolesKey, router, pathname]);

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-[var(--brand)] border-t-transparent" />
          <p className="text-sm font-medium text-[var(--muted)]">Verifying your session...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;
  if (allowedRoles && !allowedRoles.includes(user.role)) return null;

  return <>{children}</>;
}
