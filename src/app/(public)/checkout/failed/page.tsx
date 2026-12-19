'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/components/providers/LanguageProvider';

function CheckoutFailedInner() {
  const searchParams = useSearchParams();
  const { tr } = useLanguage();
  const cancelled = searchParams.get('cancelled') === 'true';

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow-card)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FEE2E2] text-[#D92D20] dark:bg-[#451A1A] dark:text-[#FCA5A5]">
          <XCircle className="h-8 w-8" />
        </div>
        <h1 className="font-display mt-4 text-2xl font-extrabold text-[var(--ink)]">
          {cancelled
            ? tr('Payment Cancelled', 'পেমেন্ট বাতিল হয়েছে')
            : tr('Payment Unsuccessful', 'পেমেন্ট সম্পন্ন হয়নি')}
        </h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          {tr(
            'No charges were finalized. You can retry checkout from your orders or continue browsing.',
            'কোনো টাকা কাটা হয়নি। আপনি আবার অর্ডার পেজ থেকে পেমেন্ট চেষ্টা করতে পারেন।',
          )}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/dashboard/user/orders">
            <Button variant="secondary">{tr('My Orders', 'আমার অর্ডার')}</Button>
          </Link>
          <Link href="/listings">
            <Button>{tr('Explore Listings', 'লিস্টিং দেখুন')}</Button>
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
