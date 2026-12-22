'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Download, Loader2, Printer, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PosReceiptModal } from '@/components/receipt/PosReceiptModal';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import { API_BASE_URL, fetchAndStoreJwt, getStoredJwt } from '@/lib/auth-client';

function CheckoutSuccessInner() {
  const searchParams = useSearchParams();
  const { tr } = useLanguage();
  const provider = searchParams.get('provider');
  const sessionId = searchParams.get('session_id');
  const orderId = searchParams.get('orderId');
  const tranId = searchParams.get('tranId');

  const [status, setStatus] = useState<'verifying' | 'verified' | 'error'>(
    (provider === 'stripe' && sessionId) || orderId ? 'verifying' : 'verified',
  );
  const [message, setMessage] = useState('');
  const [posOpen, setPosOpen] = useState(false);

  useEffect(() => {
    if (provider === 'stripe' && sessionId) {
      apiFetch<{ success: boolean; message: string }>('/payments/stripe/verify', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      })
        .then((res) => {
          setStatus('verified');
          setMessage(res.message || '');
        })
        .catch((err) => {
          setStatus('error');
          setMessage(err instanceof Error ? err.message : 'Verification failed.');
        });
      return;
    }

    // Gateway redirects / in-app modals: confirm the server actually recorded the payment
    if (orderId) {
      (getStoredJwt() ? Promise.resolve(null) : fetchAndStoreJwt())
        .then(() =>
          apiFetch<{ success: boolean; data: { order: { paymentStatus: string } } }>(
            `/orders/${encodeURIComponent(orderId)}`,
            { cache: 'no-store' },
          ),
        )
        .then((res) => {
          if (res.data?.order?.paymentStatus === 'paid') {
            setStatus('verified');
          } else {
            setStatus('error');
            setMessage('Payment has not been confirmed for this order yet.');
          }
        })
        .catch((err) => {
          setStatus('error');
          setMessage(err instanceof Error ? err.message : 'Verification failed.');
        });
    }
  }, [provider, sessionId, orderId]);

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
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow-card)]">
        {status === 'verifying' ? (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-[var(--brand-text)]" />
            <h1 className="font-display mt-4 text-2xl font-extrabold text-[var(--ink)]">
              {tr('Verifying Payment Server-Side...', 'সার্ভার-সাইডে পেমেন্ট যাচাই হচ্ছে...')}
            </h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {tr(
                'Please wait while we confirm your transaction with the payment gateway.',
                'পেমেন্ট গেটওয়ের সাথে লেনদেন নিশ্চিত করা হচ্ছে, একটু অপেক্ষা করুন।',
              )}
            </p>
          </>
        ) : status === 'error' ? (
          <>
            <h1 className="font-display text-2xl font-extrabold text-[#D92D20] dark:text-[#FCA5A5]">
              {tr('Verification Failed', 'যাচাই ব্যর্থ হয়েছে')}
            </h1>
            <p className="mt-2 text-sm text-[var(--muted)]">{message}</p>
            <Link href="/dashboard/user/orders" className="mt-6 inline-block">
              <Button>{tr('Check My Orders', 'আমার অর্ডার দেখুন')}</Button>
            </Link>
          </>
        ) : (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-text)]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="font-display mt-4 text-2xl font-extrabold text-[var(--ink)]">
              {tr('Payment Confirmed!', 'পেমেন্ট নিশ্চিত হয়েছে!')}
            </h1>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {message ||
                tr(
                  'Payment verified server-side and your order is confirmed.',
                  'পেমেন্ট সার্ভার-সাইডে যাচাই হয়েছে এবং আপনার অর্ডার নিশ্চিত করা হয়েছে।',
                )}
            </p>
            {tranId && (
              <div className="mt-4 inline-block rounded-xl bg-[var(--band)] px-4 py-2 font-mono text-xs font-bold text-[var(--brand-text)]">
                TXN: {tranId}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              {orderId && (
                <>
                  <Button variant="secondary" onClick={handleDownloadReceipt}>
                    <Download className="h-4 w-4" /> {tr('PDF Receipt', 'PDF রসিদ')}
                  </Button>
                  <Button variant="secondary" onClick={() => setPosOpen(true)}>
                    <Printer className="h-4 w-4" /> {tr('POS Receipt', 'POS রসিদ')}
                  </Button>
                </>
              )}
              <Link href={orderId ? `/dashboard/user/orders/${orderId}` : '/dashboard/user/orders'}>
                <Button className="w-full sm:w-auto">
                  <ShoppingBag className="h-4 w-4" /> {tr('Track Order', 'অর্ডার ট্র্যাক করুন')}
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>

      {orderId && (
        <PosReceiptModal
          open={posOpen}
          orderId={orderId}
          viewerRole="buyer"
          onClose={() => setPosOpen(false)}
        />
      )}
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
