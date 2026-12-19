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
      <div className="flex min-h-[65vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3.5">
          <div className="relative flex h-14 w-14 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 animate-spin rounded-full border-2 border-[var(--border)] border-t-[var(--brand)] border-r-[var(--honey)]"
            />
            <span className="h-3 w-3 animate-pulse rounded-full bg-[var(--brand)]" />
          </div>
          <p className="text-xs font-bold tracking-wide text-[var(--muted)]">
            Verifying your session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) return null;
  if (allowedRoles && !allowedRoles.includes(user.role)) return null;

  return <>{children}</>;
}
