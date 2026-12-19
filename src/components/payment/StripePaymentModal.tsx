'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { AlertCircle, Loader2, Lock, Mail, ShieldCheck, User, X } from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
const stripePromise = publishableKey ? loadStripe(publishableKey) : null;

export interface StripePaymentSuccessPayload {
  orderId: string;
  transactionId: string;
}

interface InnerFormProps {
  orderId: string;
  itemTitle: string;
  itemImage?: string;
  amount: number;
  defaultCustomerName: string;
  defaultCustomerEmail: string;
  submitting: boolean;
  setSubmitting: React.Dispatch<React.SetStateAction<boolean>>;
  onSuccess: (payload: StripePaymentSuccessPayload) => void;
  onClose: () => void;
}

function StripeEmbeddedForm({
  orderId,
  itemTitle,
  itemImage,
  amount,
  defaultCustomerName,
  defaultCustomerEmail,
  submitting,
  setSubmitting,
  onSuccess,
  onClose,
}: InnerFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const { lang, tr, formatPrice } = useLanguage();

  const [billingName, setBillingName] = useState(defaultCustomerName);
  const [billingEmail, setBillingEmail] = useState(defaultCustomerEmail);
  const [inlineError, setInlineError] = useState<string | null>(null);
  const [elementReady, setElementReady] = useState(false);

  useEffect(() => {
    setBillingName(defaultCustomerName);
  }, [defaultCustomerName]);

  useEffect(() => {
    setBillingEmail(defaultCustomerEmail);
  }, [defaultCustomerEmail]);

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
              name: billingName.trim() || 'Customer',
              email: billingEmail.trim() || undefined,
            },
          },
        },
        redirect: 'if_required',
      });

      if (error) {
        const msg = error.message || tr('Payment could not be completed.', 'পেমেন্ট সম্পন্ন করা যায়নি।');
        setInlineError(msg);
        toast.error(msg);
        setSubmitting(false);
        return;
      }

      if (paymentIntent?.status === 'succeeded') {
        const confirmRes = await apiFetch<{
          success: boolean;
          message?: string;
          data?: { transactionId?: string };
        }>('/payments/stripe/confirm-intent', {
          method: 'POST',
          body: JSON.stringify({
            orderId,
            paymentIntentId: paymentIntent.id,
          }),
        });

        const txId = confirmRes.data?.transactionId || paymentIntent.id;
        toast.success(
          tr(
            `Payment of ${formatPrice(amount)} verified!`,
            `${formatPrice(amount)} পেমেন্ট সফলভাবে যাচাই হয়েছে!`,
          ),
        );
        setSubmitting(false);
        onSuccess({ orderId, transactionId: txId });
        return;
      }

      const fallbackMsg = tr(
        `Payment status: ${paymentIntent?.status || 'pending'}. Please try again.`,
        `পেমেন্ট অবস্থা: ${paymentIntent?.status || 'pending'}। আবার চেষ্টা করুন।`,
      );
      setInlineError(fallbackMsg);
      setSubmitting(false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : tr('Server payment verification failed.', 'সার্ভার পেমেন্ট যাচাই ব্যর্থ হয়েছে।');
      setInlineError(msg);
      toast.error(msg);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handlePay} className="space-y-4">
      {/* Compact Forest Order Summary Strip */}
      <div className="panel-forest flex items-center justify-between gap-3 rounded-2xl p-3.5 text-white">
        <div className="flex min-w-0 items-center gap-3">
          {itemImage && (
            <img
              src={itemImage}
              alt=""
              className="h-11 w-11 shrink-0 rounded-xl border border-white/15 object-cover"
            />
          )}
          <div className="min-w-0">
            <div className="truncate text-[13px] font-bold text-white">{itemTitle}</div>
            <div className="mt-0.5 font-mono text-[10.5px] font-semibold text-[#A9C4BC]">
              {tr('Order', 'অর্ডার')} #{orderId.slice(-8).toUpperCase()}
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

      {/* Billing Inputs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[var(--muted)]">
            <User className="h-3.5 w-3.5 text-[var(--brand-text)]" />
            <span>{tr('Cardholder / Billing Name', 'কার্ডধারীর নাম')}</span>
          </label>
          <input
            type="text"
            required
            disabled={submitting}
            value={billingName}
            onChange={(e) => setBillingName(e.target.value)}
            placeholder={tr('Full name', 'পূর্ণ নাম')}
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-xs font-semibold text-[var(--ink)] outline-none transition focus:border-[var(--brand)] focus:bg-[var(--surface)] disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[var(--muted)]">
            <Mail className="h-3.5 w-3.5 text-[var(--brand-text)]" />
            <span>{tr('Receipt Email', 'রসিদের ইমেইল')}</span>
          </label>
          <input
            type="email"
            required
            disabled={submitting}
            value={billingEmail}
            onChange={(e) => setBillingEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-xs font-semibold text-[var(--ink)] outline-none transition focus:border-[var(--brand)] focus:bg-[var(--surface)] disabled:opacity-60"
          />
        </div>
      </div>

      {/* Embedded Stripe PaymentElement */}
      <div className="relative min-h-[150px] rounded-2xl border border-[var(--border)] bg-[var(--band)] p-3.5">
        {!elementReady && (
          <div className="flex items-center justify-center gap-2 py-8 text-xs font-semibold text-[var(--muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-text)]" />
            <span>{tr('Loading secure card fields...', 'সুরক্ষিত কার্ড ফর্ম লোড হচ্ছে...')}</span>
          </div>
        )}
        <div className={elementReady ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0'}>
          <PaymentElement
            onReady={() => setElementReady(true)}
            options={{
              layout: 'tabs',
              wallets: {
                link: 'never',
              },
              defaultValues: {
                billingDetails: {
                  address: {
                    country: 'BD',
                  },
                },
              },
              fields: {
                billingDetails: {
                  name: 'never',
                  email: 'never',
                },
              },
            }}
          />
        </div>
      </div>

      {inlineError && (
        <div className="flex items-start gap-2 rounded-xl border border-[#FCA5A5]/60 bg-[#FEE2E2]/80 px-3 py-2 text-xs font-semibold text-[#B42318] dark:border-[#991B1B]/60 dark:bg-[#451A1A]/70 dark:text-[#FCA5A5]">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{inlineError}</span>
        </div>
      )}

      <div className="flex items-center gap-2 text-[11px] font-medium text-[var(--muted)]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--brand-text)]" />
        <span>
          {tr(
            'Encrypted by Stripe. Payment amount is verified server-side against the database.',
            'Stripe দ্বারা এনক্রিপ্টেড। পেমেন্টের পরিমাণ সরাসরি সার্ভার-সাইডে যাচাই হয়।',
          )}
        </span>
      </div>

      <div className="flex gap-2.5 pt-1">
        <button
          type="button"
          disabled={submitting}
          onClick={onClose}
          className="h-11 flex-1 cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--surface-soft)] text-xs font-bold text-[var(--ink)] transition hover:bg-[var(--surface-tint)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {tr('Cancel', 'বাতিল')}
        </button>
        <button
          type="submit"
          disabled={!stripe || !elementReady || submitting}
          className="font-price inline-flex h-11 flex-[1.5] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-xs font-extrabold text-[var(--brand-ink)] shadow-sm transition hover:bg-[var(--brand-dark)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{tr('Verifying Payment...', 'পেমেন্ট যাচাই হচ্ছে...')}</span>
            </>
          ) : (
            <>
              <Lock className="h-3.5 w-3.5" />
              <span className="inline-flex items-center gap-1.5">
                {lang === 'bn' ? (
                  <>
                    <span>{formatPrice(amount)}</span>
                    <span>পে করুন</span>
                  </>
                ) : (
                  <>
                    <span>Pay</span>
                    <span>{formatPrice(amount)}</span>
                  </>
                )}
              </span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

export function StripePaymentModal({
  open,
  orderId,
  itemTitle,
  itemImage,
  amount,
  customerName = '',
  customerEmail = '',
  clientSecret,
  onSuccess,
  onClose,
}: {
  open: boolean;
  orderId: string;
  itemTitle: string;
  itemImage?: string;
  amount: number;
  customerName?: string;
  customerEmail?: string;
  clientSecret: string | null;
  onSuccess: (payload: StripePaymentSuccessPayload) => void;
  onClose: () => void;
}) {
  const { theme } = useTheme();
  const { tr } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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
  const safeClose = () => {
    if (!submitting) onClose();
  };

  return createPortal(
    <AnimatePresence>
      {open && clientSecret && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={safeClose}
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
            {/* Header */}
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold leading-tight text-[var(--ink)]">
                    {tr('Complete Payment', 'পেমেন্ট সম্পন্ন করুন')}
                  </h3>
                  <p className="text-[11px] font-medium text-[var(--muted)]">
                    {tr('In-app Stripe card checkout', 'অ্যাপের ভেতরেই নিরাপদ Stripe পেমেন্ট')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={safeClose}
                aria-label="Close payment dialog"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)] transition hover:text-[var(--ink)] disabled:opacity-60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!stripePromise ? (
              <div className="rounded-2xl border border-[#FCA5A5]/60 bg-[#FEE2E2]/80 p-4 text-xs font-semibold text-[#B42318]">
                {tr(
                  'Stripe publishable key is missing (NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY).',
                  'Stripe পাবলিশেবল কি পাওয়া যায়নি (NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)।',
                )}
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
                      colorDanger: isDark ? '#FCA5A5' : '#D92D20',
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
                        boxShadow: isDark
                          ? '0 0 0 2px rgba(50,194,162,0.22)'
                          : '0 0 0 2px rgba(19,102,86,0.16)',
                      },
                      '.Tab': {
                        borderColor: isDark ? '#23342F' : '#DFEAE5',
                        backgroundColor: isDark ? '#14201D' : '#F4F7F5',
                      },
                      '.Tab--selected': {
                        borderColor: isDark ? '#32C2A2' : '#136656',
                        backgroundColor: isDark ? '#15332C' : '#E6F2EE',
                      },
                    },
                  },
                }}
              >
                <StripeEmbeddedForm
                  orderId={orderId}
                  itemTitle={itemTitle}
                  itemImage={itemImage}
                  amount={amount}
                  defaultCustomerName={customerName}
                  defaultCustomerEmail={customerEmail}
                  submitting={submitting}
                  setSubmitting={setSubmitting}
                  onSuccess={onSuccess}
                  onClose={safeClose}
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
