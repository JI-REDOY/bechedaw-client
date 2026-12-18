'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Download, Loader2, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';

function CheckoutSuccessInner() {
  const searchParams = useSearchParams();
  const provider = searchParams.get('provider');
  const sessionId = searchParams.get('session_id');
  const orderId = searchParams.get('orderId');
  const tranId = searchParams.get('tranId');

  const [status, setStatus] = useState<'verifying' | 'verified' | 'error'>(
    provider === 'stripe' && sessionId ? 'verifying' : 'verified',
  );
  const [message, setMessage] = useState('Payment verified and order confirmed!');

  useEffect(() => {
    if (provider === 'stripe' && sessionId) {
      apiFetch<{ success: boolean; message: string }>('/payments/stripe/verify', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      })
        .then((res) => {
          setStatus('verified');
          setMessage(res.message || 'Stripe payment verified and order confirmed!');
        })
        .catch((err) => {
          setStatus('error');
          setMessage(err instanceof Error ? err.message : 'Verification failed.');
        });
    }
  }, [provider, sessionId]);

  const handleDownloadReceipt = async () => {
    if (!orderId) return;
    const token = getStoredJwt();
    const res = await fetch(`${API_BASE_URL}/orders/${orderId}/receipt`, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bechedaw-receipt-${orderId.slice(-8)}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-sm">
        {status === 'verifying' ? (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-[var(--brand-text)]" />
            <h1 className="mt-4 text-2xl font-extrabold text-[var(--ink)]">
              Verifying Payment Server-Side...
            </h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Please wait while we confirm your transaction with the payment gateway.
            </p>
          </>
        ) : status === 'error' ? (
          <>
            <h1 className="text-2xl font-extrabold text-[#D92D20] dark:text-[#FCA5A5]">Verification Failed</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">{message}</p>
            <Link href="/dashboard/user/orders" className="mt-6 inline-block">
              <Button>Check My Orders</Button>
            </Link>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-text)]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-[var(--ink)]">Payment Confirmed!</h1>
            <p className="mt-2 text-sm text-[var(--muted)]">{message}</p>
            {tranId && (
              <div className="mt-4 rounded-xl bg-[var(--band)] px-4 py-2 text-xs font-mono font-bold text-[var(--brand-text)]">
                TXN: {tranId}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              {orderId && (
                <Button variant="secondary" onClick={handleDownloadReceipt}>
                  <Download className="h-4 w-4" /> Download PDF Receipt
                </Button>
              )}
              <Link href={orderId ? `/dashboard/user/orders/${orderId}` : '/dashboard/user/orders'}>
                <Button className="w-full sm:w-auto">
                  <ShoppingBag className="h-4 w-4" /> Track Order
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm">Loading...</div>}>
      <CheckoutSuccessInner />
    </Suspense>
  );
}
