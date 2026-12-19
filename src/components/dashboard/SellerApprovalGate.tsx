'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, XCircle } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { Button } from '@/components/ui/Button';

/**
 * Only sellers with sellerStatus === 'approved' (or admins) can access seller controls.
 * Pending or rejected sellers see a clear status view instead.
 */
export function SellerApprovalGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  if (!user) return null;
  if (user.role === 'admin' || (user.role === 'seller' && user.sellerStatus === 'approved')) {
    return <>{children}</>;
  }

  const isRejected = user.sellerStatus === 'rejected';

  return (
    <div className="mx-auto my-8 max-w-xl rounded-[24px] border border-[var(--border-soft)] bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-card)]">
      <div
        className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
          isRejected ? 'bg-[#FEE2E2] text-[#D92D20] dark:text-[#FCA5A5]' : 'bg-[var(--accent-soft)] text-[var(--accent)]'
        }`}
      >
        {isRejected ? <XCircle className="h-7 w-7" /> : <Clock className="h-7 w-7" />}
      </div>
      <h2 className="mt-4 text-xl font-extrabold text-[var(--ink)]">
        {isRejected ? 'Seller Account Application Rejected' : 'Seller Account Pending Approval'}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        {isRejected
          ? 'Your seller verification request was not approved. You can submit updated business details & NID documentation to reapply.'
          : 'Your seller account is currently awaiting admin verification. Once approved, you will unlock listing creation, sales analytics, and inventory management.'}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/listings">
          <Button variant="secondary">Browse Marketplace</Button>
        </Link>
        <Link href="/become-seller">
          <Button>{isRejected ? 'Reapply as Seller' : 'View Application Status'}</Button>
        </Link>
      </div>
    </div>
  );
}
