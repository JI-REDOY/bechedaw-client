'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { AlertCircle, Loader2, Lock, Megaphone, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

interface InnerPromoFormProps {
  promotionId: string;
  brandName: string;
  durationDays: number;
  amount: number;
  customerName: string;
  customerEmail: string;
  submitting: boolean;
  setSubmitting: React.Dispatch<React.SetStateAction<boolean>>;
  onSuccess: () => void;
  onClose: () => void;
}

function PromoStripeForm({
  promotionId,
  brandName,
  durationDays,
  amount,
  customerName,
  customerEmail,
  submitting,
  setSubmitting,
  onSuccess,
  onClose,
}: InnerPromoFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const { tr, formatPrice } = useLanguage();
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements || submitting) return;
    setInlineError(null);
    setSubmitting(true);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          payment_method_data: {
            billing_details: {
              name: customerName || brandName || 'Seller',
              email: customerEmail || undefined,
            },
          },
        },
        redirect: 'if_required',
      });

      if (error) {
        const msg =
          error.message || tr('Payment could not be completed.', 'পেমেন্ট সম্পন্ন করা যায়নি।');
        setInlineError(msg);
        toast.error(msg);
        setSubmitting(false);
        return;
      }

      if (paymentIntent?.status === 'succeeded') {
        await apiFetch('/brand-promotions/confirm-intent', {
          method: 'POST',
          body: JSON.stringify({
            promotionId,
            paymentIntentId: paymentIntent.id,
          }),
        });
        toast.success(
          tr(
            `"${brandName}" is now live on the homepage marquee!`,
            `"${brandName}" এখন হোমপেজ মার্কিতে লাইভ আছে!`,
          ),
        );
        setSubmitting(false);
        onSuccess();
        return;
      }

      setInlineError(
        tr(
          `Payment status: ${paymentIntent?.status || 'pending'}. Please try again.`,
          `পেমেন্ট অবস্থা: ${paymentIntent?.status || 'pending'}। আবার চেষ্টা করুন।`,
        ),
      );
      setSubmitting(false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : tr('Server verification failed.', 'সার্ভার যাচাই ব্যর্থ হয়েছে।');
      setInlineError(msg);
      toast.error(msg);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handlePay} className="space-y-4">
      <div className="panel-forest flex items-center justify-between gap-3 rounded-2xl p-3.5 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#F6CA70]">
            <Megaphone className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold text-white">{brandName}</div>
            <div className="mt-0.5 text-[11px] font-semibold text-[#A9C4BC]">
              {tr(
                `${durationDays}-day homepage marquee spotlight`,
                `${durationDays} দিনের হোমপেজ মার্কি স্পটলাইট`,
              )}
            </div>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[#F6CA70]">
            {tr('Total Due', 'মোট প্রদেয়')}
          </div>
          <div className="font-price text-lg font-extrabold leading-tight text-white">
            {formatPrice(amount)}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--band)]/40 p-3">
        {!ready && (
          <div className="flex items-center justify-center gap-2 py-6 text-xs font-semibold text-[var(--muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-text)]" />
            <span>{tr('Loading secure card form…', 'নিরাপদ কার্ড ফর্ম লোড হচ্ছে…')}</span>
          </div>
        )}
        <div className={ready ? 'block' : 'hidden'}>
          <PaymentElement
            onReady={() => setReady(true)}
            options={{ layout: 'tabs' }}
          />
        </div>
      </div>

      {inlineError && (
        <div className="flex items-start gap-2 rounded-xl border border-[#FCA5A5]/60 bg-[#FEE2E2]/80 p-3 text-xs font-semibold text-[#B42318]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{inlineError}</span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--muted)]">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand-text)]" />
          {tr('Verified server-side by Stripe', 'Stripe সার্ভার-সাইডে যাচাইকৃত')}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="h-10 cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] hover:bg-[var(--band)] disabled:opacity-60"
          >
            {tr('Cancel', 'বাতিল')}
          </button>
          <button
            type="submit"
            disabled={!stripe || !ready || submitting}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--brand)] px-5 text-xs font-extrabold text-[var(--brand-ink)] transition hover:bg-[var(--brand-dark)] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {tr('Verifying…', 'যাচাই হচ্ছে…')}
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5" />
                {tr(`Pay ${formatPrice(amount)}`, `${formatPrice(amount)} পরিশোধ করুন`)}
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}

export function BrandPromoPaymentModal({
  open,
  clientSecret,
  promotionId,
  brandName,
  durationDays,
  amount,
  customerName,
  customerEmail,
  onSuccess,
  onClose,
}: {
  open: boolean;
  clientSecret: string | null;
  promotionId: string;
  brandName: string;
  durationDays: number;
  amount: number;
  customerName: string;
  customerEmail: string;
  onSuccess: () => void;
  onClose: () => void;
}) {
  const { theme } = useTheme();
  const { tr } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open || submitting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  if (!mounted || typeof document === 'undefined') return null;
  const isDark = theme === 'dark';

  return createPortal(
    <AnimatePresence>
      {open && clientSecret && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => !submitting && onClose()}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 p-3 backdrop-blur-[4px] sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-[490px] overflow-y-auto thin-scroll rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-float)] sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold leading-tight text-[var(--ink)]">
                    {tr('Activate Brand Promotion', 'ব্র্যান্ড প্রমোশন চালু করুন')}
                  </h3>
                  <p className="text-[11px] font-medium text-[var(--muted)]">
                    {tr('In-app Stripe card checkout', 'অ্যাপের ভেতরেই নিরাপদ Stripe পেমেন্ট')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => !submitting && onClose()}
                aria-label="Close payment modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)] hover:text-[var(--ink)] disabled:opacity-60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!stripePromise ? (
              <div className="rounded-2xl border border-[#FCA5A5]/60 bg-[#FEE2E2]/80 p-4 text-xs font-semibold text-[#B42318]">
                Stripe publishable key is missing (NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY).
              </div>
            ) : (
              <Elements
                key={`${clientSecret}-${isDark ? 'dark' : 'light'}`}
                stripe={stripePromise}
                options={{
                  clientSecret,
                  appearance: {
                    theme: isDark ? 'night' : 'stripe',
                    variables: {
                      colorPrimary: isDark ? '#32C2A2' : '#136656',
                      colorBackground: isDark ? '#0F1816' : '#FFFFFF',
                      colorText: isDark ? '#EEF4F2' : '#102521',
                      colorTextSecondary: isDark ? '#93A7A1' : '#5A6D67',
                      borderRadius: '12px',
                      spacingUnit: '4px',
                      fontFamily: 'Inter, system-ui, sans-serif',
                    },
                    rules: {
                      '.Input': {
                        borderColor: isDark ? '#23342F' : '#DFEAE5',
                        boxShadow: 'none',
                      },
                      '.Input:focus': {
                        borderColor: isDark ? '#32C2A2' : '#136656',
                      },
                    },
                  },
                }}
              >
                <PromoStripeForm
                  promotionId={promotionId}
                  brandName={brandName}
                  durationDays={durationDays}
                  amount={amount}
                  customerName={customerName}
                  customerEmail={customerEmail}
                  submitting={submitting}
                  setSubmitting={setSubmitting}
                  onSuccess={onSuccess}
                  onClose={onClose}
                />
              </Elements>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
