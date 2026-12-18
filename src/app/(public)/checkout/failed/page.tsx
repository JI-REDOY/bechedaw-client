'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

function CheckoutFailedInner() {
  const searchParams = useSearchParams();
  const cancelled = searchParams.get('cancelled') === 'true';

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="rounded-3xl border border-[#E4DFD4] bg-white p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FEE2E2] text-[#B42318]">
          <XCircle className="h-8 w-8" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-[#141917]">
          {cancelled ? 'Payment Cancelled' : 'Payment Unsuccessful'}
        </h1>
        <p className="mt-2 text-sm text-[#5B645F]">
          No charges were finalized. You can retry checkout from your orders or continue browsing.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard/user/orders">
            <Button variant="secondary">My Orders</Button>
          </Link>
          <Link href="/listings">
            <Button>Explore Listings</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutFailedPage() {
  return (
    <Suspense fallback={null}>
      <CheckoutFailedInner />
    </Suspense>
  );
}
