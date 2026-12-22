'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, Printer, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { Order, Payment } from '@/types';

export type PosViewerRole = 'buyer' | 'seller' | 'admin';

export interface PosReceiptData {
  orderId: string;
  transactionId?: string;
  method?: string;
  status: string;
  paymentStatus: string;
  paidAt?: string;
  createdAt?: string;
  refundedAt?: string | null;
  refundReason?: string;
  refundTransactionId?: string;
  amount: number;
  itemTitle: string;
  itemCondition?: string;
  buyerName?: string;
  buyerEmail?: string;
  sellerName?: string;
  sellerEmail?: string;
  shippingAddress?: {
    fullName?: string;
    phone?: string;
    street?: string;
    area?: string;
    city?: string;
    notes?: string;
  };
}

const PAPER_W = '48mm';

/** Deterministic monochrome pseudo-barcode strips generated from order/txn ID */
function ThermalBarcode({ code }: { code: string }) {
  const bars = useMemo(() => {
    const src = code || 'BECHEDAW';
    const widths: { w: number; black: boolean }[] = [];
    // Guard bars
    widths.push({ w: 1.5, black: true }, { w: 1, black: false }, { w: 1, black: true });
    for (let i = 0; i < 24; i++) {
      const ch = src.charCodeAt(i % src.length);
      const val = (ch * (i + 7) + i * 13) % 7;
      widths.push({ w: val % 3 === 0 ? 2 : 1, black: i % 2 === 0 });
      widths.push({ w: val > 4 ? 1.5 : 0.8, black: i % 2 !== 0 });
    }
    widths.push({ w: 1, black: true }, { w: 1, black: false }, { w: 1.5, black: true });
    return widths;
  }, [code]);

  return (
    <div className="flex flex-col items-center pt-1">
      <div className="flex h-[20px] items-stretch justify-center overflow-hidden">
        {bars.map((b, i) => (
          <span
            key={i}
            style={{
              width: `${b.w}px`,
              backgroundColor: b.black ? '#000000' : 'transparent',
            }}
          />
        ))}
      </div>
      <span
        className="mt-0.5 font-mono uppercase tracking-[0.16em]"
        style={{ fontSize: '6.5px', color: '#000000' }}
      >
        {code.slice(-12).toUpperCase()}
      </span>
    </div>
  );
}

function orderToPosData(order: Order, payment?: Payment | null): PosReceiptData {
  const buyer = typeof order.buyerId === 'object' ? order.buyerId : null;
  const seller = typeof order.sellerId === 'object' ? order.sellerId : null;
  return {
    orderId: order._id,
    transactionId: payment?.transactionId,
    method: payment?.method || 'online',
    status: order.status,
    paymentStatus: order.paymentStatus,
    paidAt: payment?.createdAt,
    createdAt: order.createdAt,
    refundedAt: order.refundedAt,
    refundReason: order.refundReason,
    refundTransactionId: order.refundTransactionId,
    amount: order.amount,
    itemTitle: order.listingSnapshot?.title || 'Marketplace Item',
    itemCondition: order.listingSnapshot?.condition,
    buyerName: buyer?.name || order.shippingAddress?.fullName,
    buyerEmail: buyer?.email,
    sellerName: seller?.businessName || seller?.name,
    sellerEmail: seller?.email,
    shippingAddress: order.shippingAddress,
  };
}

function ThermalRow({
  label,
  value,
  bold = false,
  monoBreak = false,
}: {
  label: string;
  value?: string;
  bold?: boolean;
  monoBreak?: boolean;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-1.5" style={{ lineHeight: 1.3 }}>
      <span className="shrink-0 uppercase" style={{ fontSize: '7.2px', color: '#222222' }}>
        {label}
      </span>
      <span
        className={`text-right ${bold ? 'font-bold' : ''} ${monoBreak ? 'break-all' : 'break-words'}`}
        style={{ fontSize: '7.6px', color: '#000000', maxWidth: '30mm' }}
      >
        {value}
      </span>
    </div>
  );
}

function PosThermalSheet({
  data,
  role,
}: {
  data: PosReceiptData;
  role: PosViewerRole;
}) {
  const isPaid = ['paid', 'completed', 'succeeded'].includes((data.paymentStatus || '').toLowerCase());
  const isRefunded =
    (data.paymentStatus || '').toLowerCase() === 'refunded' ||
    (data.status || '').toLowerCase() === 'refunded';
  const shortOrderId = `#${data.orderId.slice(-8).toUpperCase()}`;
  const refundRef =
    data.refundTransactionId || `REF-${data.orderId.slice(-8).toUpperCase()}`;
  const ts = isRefunded ? data.refundedAt || data.paidAt || data.createdAt : data.paidAt || data.createdAt;
  const dateStr = ts
    ? new Date(ts).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : new Date().toLocaleString('en-GB');

  const bannerText = isRefunded
    ? role === 'seller'
      ? 'SELLER REFUND SLIP'
      : role === 'admin'
        ? 'ADMIN REFUND AUDIT'
        : 'REFUND RECEIPT'
    : role === 'seller'
      ? 'SELLER DISPATCH SLIP'
      : role === 'admin'
        ? 'ADMIN AUDIT SLIP'
        : isPaid
          ? 'PAYMENT RECEIPT'
          : 'ORDER SUMMARY';

  const footerNote = isRefunded
    ? 'Refund approved & recorded by Bechedaw.com. Keep for your records.'
    : role === 'seller'
      ? 'Verify item & seal before courier handoff.'
      : role === 'admin'
        ? 'Server-verified internal audit copy.'
        : 'Keep for order tracking & buyer protection.';

  const addrLine = [
    data.shippingAddress?.street,
    data.shippingAddress?.area,
    data.shippingAddress?.city,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div
      className="bg-white font-mono text-black box-border"
      style={{
        width: PAPER_W,
        padding: '3.2mm 2.8mm 3.5mm',
        color: '#000000',
        backgroundColor: '#ffffff',
        fontSize: '7.6px',
        lineHeight: 1.32,
      }}
    >
      {/* Brand Header */}
      <div className="flex flex-col items-center text-center pb-1.5">
        <div className="flex items-center justify-center gap-1">
          <span
            className="inline-flex items-center justify-center font-black"
            style={{
              width: '13px',
              height: '13px',
              backgroundColor: '#000000',
              color: '#ffffff',
              borderRadius: '2.5px',
              fontSize: '9px',
              lineHeight: 1,
            }}
          >
            B
          </span>
          <span className="font-black tracking-tight" style={{ fontSize: '11.5px', color: '#000000' }}>
            Bechedaw
            <span style={{ fontSize: '7.5px', fontWeight: 700 }}>.com</span>
          </span>
        </div>
        <div style={{ fontSize: '6.3px', color: '#333333', letterSpacing: '0.06em' }}>
          VERIFIED PRE-OWNED MARKETPLACE
        </div>
      </div>

      {/* Inverted Full-Width Banner */}
      <div
        className="text-center font-black uppercase"
        style={{
          backgroundColor: '#000000',
          color: '#ffffff',
          margin: '1px -2.8mm 5px',
          padding: '2.5px 4px',
          fontSize: '7.5px',
          letterSpacing: '0.14em',
        }}
      >
        {bannerText}
      </div>

      {/* Date & Status */}
      <div className="text-center pb-1.5 mb-1.5 border-b border-dashed border-black">
        <div style={{ fontSize: '6.8px', color: '#222222' }}>{dateStr}</div>
        <div className="mt-0.5 flex items-center justify-center gap-1">
          <span
            className="font-bold uppercase"
            style={{
              border: '1px solid #000000',
              padding: '0.5px 4px',
              fontSize: '6.5px',
              letterSpacing: '0.08em',
            }}
          >
            {data.paymentStatus.toUpperCase()}
          </span>
          <span
            className="font-bold uppercase"
            style={{
              backgroundColor: '#000000',
              color: '#ffffff',
              padding: '1px 4px',
              fontSize: '6.5px',
              letterSpacing: '0.08em',
            }}
          >
            {data.status.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Core References */}
      <div className="space-y-0.5 pb-1.5 mb-1.5 border-b border-dashed border-black">
        <ThermalRow label="Order" value={shortOrderId} bold />
        {isRefunded && <ThermalRow label="Refund Ref" value={refundRef} bold monoBreak />}
        {role !== 'seller' && data.transactionId && (
          <div style={{ lineHeight: 1.25 }}>
            <span className="uppercase" style={{ fontSize: '6.6px', color: '#222222' }}>
              {isRefunded ? 'ORIG TXN: ' : 'TXN: '}
            </span>
            <span
              className="font-bold tracking-tight"
              style={{ fontSize: '6.3px', color: '#000000', wordBreak: 'break-all' }}
            >
              {data.transactionId}
            </span>
          </div>
        )}
        <ThermalRow label="Method" value={(data.method || 'online').toUpperCase()} bold />
        {isRefunded && data.refundReason && (
          <div className="pt-0.5" style={{ lineHeight: 1.25 }}>
            <span className="font-bold uppercase" style={{ fontSize: '6.5px', color: '#222222' }}>
              Reason:{' '}
            </span>
            <span className="break-words" style={{ fontSize: '6.6px', color: '#000000' }}>
              {data.refundReason}
            </span>
          </div>
        )}
      </div>

      {/* Item Box */}
      <div className="pb-1.5 mb-1.5 border-b border-dashed border-black">
        <div className="font-bold uppercase" style={{ fontSize: '6.8px', color: '#222222' }}>
          {role === 'seller' ? 'Item to Pack' : 'Item Purchased'}
        </div>
        <div className="font-bold break-words mt-0.5" style={{ fontSize: '8px', color: '#000000' }}>
          {data.itemTitle}
        </div>
        <div className="mt-0.5 flex items-center justify-between" style={{ fontSize: '7px' }}>
          <span>COND: {(data.itemCondition || 'USED').toUpperCase()}</span>
          <span>QTY: 1</span>
        </div>
      </div>

      {/* Role-Specific Party Details */}
      {role === 'buyer' && (
        <div className="space-y-1 pb-1.5 mb-1.5 border-b border-dashed border-black">
          <ThermalRow label="Seller" value={data.sellerName || 'Verified Seller'} bold />
          {data.shippingAddress?.fullName && (
            <div className="pt-0.5">
              <div className="font-bold uppercase" style={{ fontSize: '6.6px', color: '#222222' }}>
                Deliver To
              </div>
              <div className="font-bold" style={{ fontSize: '7.6px' }}>
                {data.shippingAddress.fullName}
              </div>
              {data.shippingAddress.phone && (
                <div style={{ fontSize: '7.2px' }}>PH: {data.shippingAddress.phone}</div>
              )}
              {addrLine && (
                <div className="break-words" style={{ fontSize: '7px' }}>
                  {addrLine}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {role === 'seller' && (
        <div className="space-y-1 pb-1.5 mb-1.5 border-b border-dashed border-black">
          <div
            style={{
              border: '1px solid #000000',
              padding: '3px 4px',
            }}
          >
            <div className="font-black uppercase" style={{ fontSize: '6.8px', letterSpacing: '0.08em' }}>
              SHIP TO (RECIPIENT)
            </div>
            <div className="font-bold mt-0.5" style={{ fontSize: '8px' }}>
              {data.shippingAddress?.fullName || data.buyerName || 'Buyer'}
            </div>
            {data.shippingAddress?.phone && (
              <div className="font-bold" style={{ fontSize: '7.6px' }}>
                PH: {data.shippingAddress.phone}
              </div>
            )}
            {addrLine && (
              <div className="break-words mt-0.5" style={{ fontSize: '7.1px' }}>
                {addrLine}
              </div>
            )}
            {data.shippingAddress?.notes && (
              <div className="break-words mt-0.5" style={{ fontSize: '6.8px', fontStyle: 'italic' }}>
                Note: {data.shippingAddress.notes}
              </div>
            )}
          </div>
          <div className="flex items-center justify-between pt-0.5" style={{ fontSize: '6.8px' }}>
            <span>[ ] Packed</span>
            <span>[ ] QC Checked</span>
          </div>
        </div>
      )}

      {role === 'admin' && (
        <div className="space-y-1 pb-1.5 mb-1.5 border-b border-dashed border-black">
          <div>
            <div className="font-black uppercase" style={{ fontSize: '6.6px', color: '#222222' }}>
              Buyer Account
            </div>
            <div className="font-bold" style={{ fontSize: '7.5px' }}>
              {data.buyerName || 'Buyer'}
            </div>
            {data.buyerEmail && (
              <div className="break-all" style={{ fontSize: '6.8px' }}>
                {data.buyerEmail}
              </div>
            )}
            {data.shippingAddress?.phone && (
              <div style={{ fontSize: '6.8px' }}>PH: {data.shippingAddress.phone}</div>
            )}
          </div>
          <div className="pt-0.5">
            <div className="font-black uppercase" style={{ fontSize: '6.6px', color: '#222222' }}>
              Seller Account
            </div>
            <div className="font-bold" style={{ fontSize: '7.5px' }}>
              {data.sellerName || 'Seller'}
            </div>
            {data.sellerEmail && (
              <div className="break-all" style={{ fontSize: '6.8px' }}>
                {data.sellerEmail}
              </div>
            )}
          </div>
          <div className="pt-0.5 font-bold uppercase" style={{ fontSize: '6.6px' }}>
            {isRefunded
              ? '[✓] REFUND APPROVED & LOGGED'
              : isPaid
                ? '[✓] SERVER VERIFIED PAYMENT'
                : '[!] PAYMENT NOT SETTLED'}
          </div>
        </div>
      )}

      {/* Totals */}
      <div className="pb-1.5 mb-1 border-b-2 border-black">
        <div className="flex items-center justify-between" style={{ fontSize: '7.2px' }}>
          <span>SUBTOTAL</span>
          <span>BDT {data.amount.toLocaleString('en-IN')}</span>
        </div>
        <div className="mt-1 flex items-center justify-between font-black" style={{ fontSize: '10px' }}>
          <span>{isRefunded ? 'TOTAL REFUNDED' : isPaid ? 'TOTAL PAID' : 'TOTAL DUE'}</span>
          <span>BDT {data.amount.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Barcode & Footer */}
      <ThermalBarcode code={isRefunded ? refundRef : data.transactionId || data.orderId} />
      <p
        className="mt-1.5 text-center"
        style={{ fontSize: '6.4px', color: '#222222', lineHeight: 1.3 }}
      >
        {footerNote}
      </p>
      <p
        className="mt-0.5 text-center font-bold"
        style={{ fontSize: '6.5px', color: '#000000', letterSpacing: '0.06em' }}
      >
        THANK YOU · BECHEDAW.COM
      </p>
    </div>
  );
}

export function PosReceiptModal({
  open,
  orderId,
  initialData,
  viewerRole,
  allowRoleSwitch = false,
  onClose,
}: {
  open: boolean;
  orderId?: string | null;
  initialData?: PosReceiptData | null;
  viewerRole: PosViewerRole;
  allowRoleSwitch?: boolean;
  onClose: () => void;
}) {
  const { tr } = useLanguage();
  const [data, setData] = useState<PosReceiptData | null>(initialData || null);
  const [activeRole, setActiveRole] = useState<PosViewerRole>(viewerRole);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setActiveRole(viewerRole);
  }, [viewerRole, open]);

  useEffect(() => {
    if (!open) return;
    if (initialData && (!orderId || initialData.orderId === orderId)) {
      setData(initialData);
      setError('');
      setLoading(false);
      // If initialData lacks emails/txnId and we have orderId, enrich silently in background
      if (orderId && (!initialData.transactionId || !initialData.buyerEmail)) {
        apiFetch<{ success: boolean; data: { order: Order; payment: Payment | null } }>(
          `/orders/${orderId}`,
        )
          .then((res) => {
            if (res.data?.order) setData(orderToPosData(res.data.order, res.data.payment));
          })
          .catch(() => {});
      }
      return;
    }

    if (!orderId) return;
    let active = true;
    setLoading(true);
    setError('');
    setData(null);

    apiFetch<{ success: boolean; data: { order: Order; payment: Payment | null } }>(
      `/orders/${orderId}`,
    )
      .then((res) => {
        if (!active) return;
        setData(orderToPosData(res.data.order, res.data.payment));
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load receipt data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, orderId, initialData]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handlePrint = () => window.print();

  const isRefundedSlip =
    (data?.paymentStatus || '').toLowerCase() === 'refunded' ||
    (data?.status || '').toLowerCase() === 'refunded';

  const roleSubtitle = isRefundedSlip
    ? activeRole === 'seller'
      ? tr('Seller Refund Copy · 48mm Thermal', 'সেলার রিফান্ড কপি · ৪৮মিমি থার্মাল')
      : activeRole === 'admin'
        ? tr('Admin Refund Audit · 48mm Thermal', 'অ্যাডমিন রিফান্ড অডিট · ৪৮মিমি থার্মাল')
        : tr('Buyer Refund Receipt · 48mm Thermal', 'ক্রেতা রিফান্ড রসিদ · ৪৮মিমি থার্মাল')
    : activeRole === 'seller'
      ? tr('Seller Dispatch Copy · 48mm Thermal', 'সেলার ডিসপ্যাচ কপি · ৪৮মিমি থার্মাল')
      : activeRole === 'admin'
        ? tr('Admin Audit Copy · 48mm Thermal', 'অ্যাডমিন অডিট কপি · ৪৮মিমি থার্মাল')
        : tr('Buyer Payment Copy · 48mm Thermal', 'ক্রেতা পেমেন্ট কপি · ৪৮মিমি থার্মাল');

  return (
    <>
      <style jsx global>{`
        .bechedaw-pos-print-root {
          display: block;
          position: fixed;
          left: -10000px;
          top: 0;
          width: ${PAPER_W};
          visibility: hidden;
          pointer-events: none;
        }

        @media print {
          @page {
            size: ${PAPER_W} auto;
            margin: 0;
          }

          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            width: ${PAPER_W} !important;
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          body > *:not(.bechedaw-pos-print-root) {
            display: none !important;
          }

          .bechedaw-pos-print-root {
            display: block !important;
            visibility: visible !important;
            position: relative !important;
            left: 0 !important;
            top: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: ${PAPER_W} !important;
            background: #ffffff !important;
          }

          .bechedaw-pos-print-root,
          .bechedaw-pos-print-root * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>

      {createPortal(
        <div
          onClick={onClose}
          className="fixed inset-0 z-[9998] flex items-center justify-center bg-[#06110E]/68 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={tr('POS Thermal Receipt', 'POS থার্মাল রসিদ')}
            className="w-full max-w-[360px] overflow-hidden rounded-[26px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-frame)]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2 border-b border-[var(--border-soft)] px-5 py-3.5">
              <div>
                <h3 className="font-display text-base font-extrabold text-[var(--ink)]">
                  {isRefundedSlip ? tr('Refund POS Receipt', 'রিফান্ড POS রসিদ') : tr('POS Receipt', 'POS রসিদ')}
                </h3>
                <p className="text-[11px] font-semibold text-[var(--muted)]">{roleSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={tr('Close POS receipt', 'বন্ধ করুন')}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] text-[var(--muted)] transition-colors hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Optional Admin View Switcher */}
            {allowRoleSwitch && (
              <div className="flex justify-center border-b border-[var(--border-soft)] bg-[var(--surface-soft)] px-4 py-2">
                <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5">
                  {(
                    [
                      { key: 'admin', label: tr('Admin', 'অ্যাডমিন') },
                      { key: 'buyer', label: tr('Buyer', 'ক্রেতা') },
                      { key: 'seller', label: tr('Seller', 'সেলার') },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveRole(tab.key)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                        activeRole === tab.key
                          ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                          : 'text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Thermal Paper Preview Stage */}
            <div className="thin-scroll flex max-h-[62vh] justify-center overflow-y-auto bg-[var(--band)] px-4 py-5">
              {loading ? (
                <div className="flex flex-col items-center gap-2 py-12 text-xs font-semibold text-[var(--muted)]">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--brand-text)]" />
                  {tr('Preparing POS slip...', 'রসিদ তৈরি হচ্ছে...')}
                </div>
              ) : error ? (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center text-xs font-semibold text-[#D92D20] dark:text-[#FCA5A5]">
                  {error}
                </div>
              ) : data ? (
                <div className="flex flex-col items-center">
                  {/* Subtle serrated paper top + sheet + sawtooth bottom */}
                  <div
                    className="overflow-hidden shadow-[0_12px_28px_-10px_rgba(6,17,14,0.38)]"
                    style={{
                      width: PAPER_W,
                      background: '#ffffff',
                      borderTopLeftRadius: '3px',
                      borderTopRightRadius: '3px',
                      transform: 'scale(1.18)',
                      transformOrigin: 'top center',
                      marginBottom: '18%',
                    }}
                  >
                    <PosThermalSheet data={data} role={activeRole} />
                    {/* Sawtooth torn edge */}
                    <div
                      aria-hidden="true"
                      style={{
                        height: '6px',
                        width: '100%',
                        background:
                          'linear-gradient(-45deg, var(--band) 3px, transparent 0), linear-gradient(45deg, var(--band) 3px, transparent 0)',
                        backgroundSize: '6px 6px',
                        backgroundRepeat: 'repeat-x',
                        backgroundColor: '#ffffff',
                      }}
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {/* Footer Buttons */}
            <div className="flex gap-2.5 border-t border-[var(--border-soft)] bg-[var(--surface)] px-5 py-3.5">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] py-2.5 text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--band)] cursor-pointer"
              >
                {tr('Close', 'বন্ধ করুন')}
              </button>
              <button
                type="button"
                disabled={!data || loading}
                onClick={handlePrint}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[var(--brand)] py-2.5 text-xs font-extrabold text-[var(--brand-ink)] shadow-[var(--shadow-card)] transition-opacity hover:opacity-92 disabled:opacity-50 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{tr('Print 48mm POS', 'প্রিন্ট ৪৮মিমি')}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {data &&
        createPortal(
          <div className="bechedaw-pos-print-root">
            <PosThermalSheet data={data} role={activeRole} />
          </div>,
          document.body,
        )}
    </>
  );
}
