'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  CreditCard,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';

type MainTab = 'mfs' | 'cards' | 'netbanking';

const MFS_CHANNELS = [
  { key: 'bkash', label: 'bKash', short: 'bK', color: '#E2136E' },
  { key: 'nagad', label: 'Nagad', short: 'Ng', color: '#EA580C' },
  { key: 'rocket', label: 'Rocket', short: 'Rk', color: '#0F766E' },
  { key: 'upay', label: 'Upay', short: 'Up', color: '#0284C7' },
] as const;

const BANK_CHANNELS = [
  { key: 'brac', label: 'BRAC Bank' },
  { key: 'city', label: 'City Bank' },
  { key: 'dbbl', label: 'Dutch-Bangla' },
  { key: 'ebl', label: 'Eastern Bank' },
  { key: 'islami', label: 'Islami Bank' },
  { key: 'mtb', label: 'Mutual Trust' },
] as const;

export function SslCommerzDemoModal({
  open,
  mode = 'order',
  orderId,
  promotionId,
  transactionId,
  amount,
  itemTitle,
  customerPhone,
  onSuccess,
  onFail,
  onClose,
}: {
  open: boolean;
  mode?: 'order' | 'promotion';
  orderId: string;
  promotionId?: string;
  transactionId: string;
  amount: number;
  itemTitle: string;
  customerPhone?: string;
  onSuccess: (payload: { orderId: string; transactionId: string }) => void;
  onFail: (orderId: string) => void;
  onClose: () => void;
}) {
  const { tr, formatPrice } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<MainTab>('mfs');
  const [channel, setChannel] = useState<string>('bkash');
  const [bank, setBank] = useState<string>('brac');
  const [account, setAccount] = useState(customerPhone?.replace(/\D/g, '').slice(-11) || '01712345678');
  const [otp, setOtp] = useState('');
  const [cardNo, setCardNo] = useState('4242 4242 4242 4242');
  const [cardExp, setCardExp] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('123');
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [busy, setBusy] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (open) {
      setStep('form');
      setOtp('');
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || busy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!mounted || typeof document === 'undefined') return null;

  const selectedChannel =
    tab === 'mfs' ? channel : tab === 'netbanking' ? bank : 'card';

  const activeMfs = MFS_CHANNELS.find((c) => c.key === channel) || MFS_CHANNELS[0];

  const handleConfirm = async (action: 'success' | 'fail') => {
    if (busy) return;
    setBusy(true);
    try {
      const endpoint =
        mode === 'promotion'
          ? '/brand-promotions/sslcommerz/demo-confirm'
          : '/payments/sslcommerz/demo-confirm';
      const bodyPayload =
        mode === 'promotion'
          ? {
              promotionId: promotionId || orderId,
              transactionId,
              channel: selectedChannel,
              accountRef: tab === 'cards' ? cardNo : account,
              action,
            }
          : {
              orderId,
              transactionId,
              channel: selectedChannel,
              accountRef: tab === 'cards' ? cardNo : account,
              action,
            };

      const res = await apiFetch<{
        success: boolean;
        status?: string;
        message?: string;
        data?: { orderId?: string; promotionId?: string; transactionId: string };
      }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(bodyPayload),
      });

      if (action === 'fail' || !res.success) {
        toast.error(
          tr('Simulated SSLCommerz payment failed.', 'SSLCommerz ডেমো পেমেন্ট ব্যর্থ হয়েছে।'),
        );
        onFail(promotionId || orderId);
        return;
      }

      toast.success(
        tr(
          `SSLCommerz (${selectedChannel.toUpperCase()}) payment verified!`,
          `SSLCommerz (${selectedChannel.toUpperCase()}) পেমেন্ট সফলভাবে যাচাই হয়েছে!`,
        ),
      );
      onSuccess({
        orderId: res.data?.orderId || res.data?.promotionId || promotionId || orderId,
        transactionId: res.data?.transactionId || transactionId,
      });
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr('Could not verify payment.', 'পেমেন্ট যাচাই করা যায়নি।'),
      );
    } finally {
      setBusy(false);
    }
  };

  const handlePrimary = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'mfs' && step === 'form') {
      if (account.replace(/\D/g, '').length < 10) {
        toast.error(tr('Enter a valid 11-digit wallet number.', 'সঠিক ১১ সংখ্যার নম্বর দিন।'));
        return;
      }
      setStep('otp');
      setOtp('123456');
      return;
    }
    void handleConfirm('success');
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => !busy && onClose()}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-3 backdrop-blur-[4px] sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-[460px] overflow-y-auto thin-scroll rounded-[24px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-float)]"
          >
            {/* SSLCommerz Sandbox Header */}
            <div className="panel-forest px-5 pb-4 pt-4 text-white">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-[#F6CA70]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-[15px] font-extrabold tracking-tight">
                        SSLCommerz
                      </span>
                      <span className="rounded-full bg-[#F2B142] px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-[#2B1C03]">
                        {tr('Sandbox Demo', 'স্যান্ডবক্স ডেমো')}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[#A9C4BC]">
                      {itemTitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => !busy && onClose()}
                  aria-label="Close SSLCommerz modal"
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/80 hover:bg-white/20 hover:text-white disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3.5 flex items-center justify-between rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#A9C4BC]">
                    Transaction Ref
                  </div>
                  <div className="truncate font-mono text-[10.5px] font-semibold text-white/95">
                    {transactionId}
                  </div>
                </div>
                <div className="shrink-0 pl-3 text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#F6CA70]">
                    {tr('Payable', 'মোট')}
                  </div>
                  <div className="font-price text-lg font-extrabold leading-tight text-white">
                    {formatPrice(amount)}
                  </div>
                </div>
              </div>
            </div>

            {/* Maintenance note */}
            <div className="border-b border-[var(--border-soft)] bg-[var(--honey-soft)] px-5 py-2 text-[11px] font-semibold text-[#6B4300] dark:text-[#F6CA70]">
              {tr(
                'SSLCommerz live sandbox is down — this simulated checkout verifies & logs real orders on our server.',
                'SSLCommerz লাইভ স্যান্ডবক্স ডাউন থাকায় এই ডেমো চেকআউট সরাসরি আমাদের সার্ভারে অর্ডার যাচাই করে।',
              )}
            </div>

            <form onSubmit={handlePrimary} className="space-y-4 p-5">
              {/* Channel Tabs */}
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border)] bg-[var(--band)] p-1">
                {(
                  [
                    { key: 'mfs', label: tr('Mobile', 'মোবাইল'), icon: <Smartphone className="h-3.5 w-3.5" /> },
                    { key: 'cards', label: tr('Cards', 'কার্ড'), icon: <CreditCard className="h-3.5 w-3.5" /> },
                    { key: 'netbanking', label: tr('Banks', 'ব্যাংক'), icon: <Building2 className="h-3.5 w-3.5" /> },
                  ] as const
                ).map((tItem) => (
                  <button
                    key={tItem.key}
                    type="button"
                    onClick={() => {
                      setTab(tItem.key);
                      setStep('form');
                    }}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-[11.5px] font-bold transition ${
                      tab === tItem.key
                        ? 'bg-[var(--surface)] text-[var(--brand-text)] shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {tItem.icon}
                    <span>{tItem.label}</span>
                  </button>
                ))}
              </div>

              {/* Mobile Banking */}
              {tab === 'mfs' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-2">
                    {MFS_CHANNELS.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => {
                          setChannel(m.key);
                          setStep('form');
                        }}
                        className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-2.5 transition ${
                          channel === m.key
                            ? 'border-[var(--brand)] bg-[var(--brand-soft)]/50'
                            : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--brand)]/40'
                        }`}
                      >
                        <span
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[11px] font-black text-white shadow-xs"
                          style={{ backgroundColor: m.color }}
                        >
                          {m.short}
                        </span>
                        <span className="text-[11px] font-bold text-[var(--ink)]">{m.label}</span>
                      </button>
                    ))}
                  </div>

                  {step === 'form' ? (
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[var(--muted)]">
                        {tr(`${activeMfs.label} Account Number`, `${activeMfs.label} অ্যাকাউন্ট নম্বর`)}
                      </label>
                      <input
                        type="tel"
                        required
                        value={account}
                        onChange={(e) => setAccount(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm font-semibold text-[var(--ink)] outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)]"
                      />
                      <p className="mt-1 text-[10.5px] text-[var(--muted)]">
                        {tr('Test hint: any 11-digit BD number works (e.g., 01712345678).', 'টেস্টের জন্য যেকোনো ১১ সংখ্যার নম্বর দিন।')}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--band)]/60 p-3.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[var(--ink)]">
                          {activeMfs.label} · {account}
                        </span>
                        <button
                          type="button"
                          onClick={() => setStep('form')}
                          className="cursor-pointer text-[11px] font-bold text-[var(--brand-text)] hover:underline"
                        >
                          {tr('Change', 'পরিবর্তন')}
                        </button>
                      </div>
                      <label className="block text-[11px] font-bold text-[var(--muted)]">
                        {tr('Verification OTP (Demo: 123456)', 'ওটিপি কোড (ডেমো: 123456)')}
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                        className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-center font-mono text-base font-extrabold tracking-[0.35em] text-[var(--ink)] outline-none focus:border-[var(--brand)]"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Cards */}
              {tab === 'cards' && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[var(--muted)]">
                      {tr('Card Number (Demo Visa / Mastercard)', 'কার্ড নম্বর (ডেমো)')}
                    </label>
                    <input
                      value={cardNo}
                      onChange={(e) => setCardNo(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 font-mono text-sm font-semibold text-[var(--ink)] outline-none focus:border-[var(--brand)] focus:bg-[var(--surface)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[var(--muted)]">MM / YY</label>
                      <input
                        value={cardExp}
                        onChange={(e) => setCardExp(e.target.value)}
                        className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 font-mono text-sm font-semibold text-[var(--ink)] outline-none focus:border-[var(--brand)]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[var(--muted)]">CVV</label>
                      <input
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 font-mono text-sm font-semibold text-[var(--ink)] outline-none focus:border-[var(--brand)]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Net Banking */}
              {tab === 'netbanking' && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {BANK_CHANNELS.map((b) => (
                    <button
                      key={b.key}
                      type="button"
                      onClick={() => setBank(b.key)}
                      className={`cursor-pointer rounded-xl border-2 px-3 py-2.5 text-center text-xs font-bold transition ${
                        bank === b.key
                          ? 'border-[var(--brand)] bg-[var(--brand-soft)]/50 text-[var(--brand-text)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--brand)]/40'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="space-y-2 pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--brand)] text-[13px] font-extrabold text-[var(--brand-ink)] transition hover:bg-[var(--brand-dark)] disabled:opacity-60"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {tr('Verifying payment…', 'পেমেন্ট যাচাই হচ্ছে…')}
                    </>
                  ) : tab === 'mfs' && step === 'form' ? (
                    tr(`Continue with ${activeMfs.label}`, `${activeMfs.label} দিয়ে এগিয়ে যান`)
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      {tr(`Confirm & Pay ${formatPrice(amount)}`, `${formatPrice(amount)} পেমেন্ট নিশ্চিত করুন`)}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConfirm('fail')}
                  className="w-full cursor-pointer rounded-full py-1.5 text-[11px] font-bold text-[var(--muted)] transition hover:text-[var(--terra)] disabled:opacity-50"
                >
                  {tr('Simulate Failed Payment', 'ব্যর্থ পেমেন্ট টেস্ট করুন')}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
