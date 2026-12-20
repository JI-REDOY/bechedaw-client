'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';

export interface BrandPromoPosRecord {
  _id: string;
  brandName: string;
  planKey: string;
  durationDays: number;
  amount: number;
  status: string;
  isPaused?: boolean;
  transactionId?: string;
  startsAt?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt?: string;
  sellerId?:
    | string
    | {
        _id?: string;
        name?: string;
        businessName?: string;
        email?: string;
      };
}

function ThermalBarcode({ code }: { code: string }) {
  const bars = useMemo(() => {
    const src = code || 'BECHEDAW';
    const widths: { w: number; black: boolean }[] = [];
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

export function BrandPromoPosModal({
  open,
  promo,
  viewerRole = 'seller',
  onClose,
}: {
  open: boolean;
  promo: BrandPromoPosRecord | null;
  viewerRole?: 'seller' | 'admin';
  onClose: () => void;
}) {
  const { tr } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!mounted || !open || !promo || typeof document === 'undefined') return null;

  const sellerObj = promo.sellerId && typeof promo.sellerId === 'object' ? promo.sellerId : null;
  const sellerName = sellerObj?.businessName || sellerObj?.name || promo.brandName;
  const sellerEmail = sellerObj?.email || '';
  const txId = promo.transactionId || promo._id.slice(-10).toUpperCase();
  const paidDate = new Date(promo.updatedAt || promo.createdAt).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const startLabel = promo.startsAt
    ? new Date(promo.startsAt).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';
  const expLabel = promo.expiresAt
    ? new Date(promo.expiresAt).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

  const handlePrint = () => {
    const receiptEl = document.getElementById('promo-pos-receipt-48mm');
    if (!receiptEl) return;
    const win = window.open('', '_blank', 'width=360,height=640');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`<!doctype html><html><head><title>POS Promo Receipt - ${txId}</title><style>
      @page { size: 48mm auto; margin: 0; }
      body { margin: 0; padding: 3mm 2mm; width: 48mm; box-sizing: border-box; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; color: #000; background: #fff; }
      * { box-sizing: border-box; }
    </style></head><body>${receiptEl.outerHTML}</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
      win.close();
    }, 200);
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-3 backdrop-blur-[3px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[360px] flex-col overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-float)]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-soft)] px-4 py-3">
          <div>
            <h3 className="font-display text-sm font-extrabold text-[var(--ink)]">
              {tr('48mm Thermal POS Slip', '৪৮মিমি থার্মাল POS রসিদ')}
            </h3>
            <p className="text-[11px] text-[var(--muted)]">
              {viewerRole === 'admin'
                ? tr('Admin Brand Promo Audit Copy', 'অ্যাডমিন প্রমোশন অডিট কপি')
                : tr('Seller Brand Promotion Copy', 'সেলার ব্র্যান্ড প্রমোশন কপি')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close POS receipt"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--muted)] hover:text-[var(--ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-[var(--band)] p-5 thin-scroll">
          <div className="mx-auto w-[212px] drop-shadow-md">
            {/* Top torn sawtooth edge */}
            <div
              className="h-[6px] w-full"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, #FFFFFF 50%, transparent 50%), linear-gradient(225deg, #FFFFFF 50%, transparent 50%)',
                backgroundSize: '8px 8px',
                backgroundPosition: 'bottom',
              }}
            />

            <div
              id="promo-pos-receipt-48mm"
              style={{
                backgroundColor: '#FFFFFF',
                color: '#000000',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                padding: '10px 10px 12px',
                fontSize: '9px',
                lineHeight: 1.4,
              }}
            >
              {/* Brand header */}
              <div style={{ textAlign: 'center', borderBottom: '1px dashed #000', paddingBottom: '6px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 900, fontSize: '11px' }}>
                  <span style={{ border: '1.5px solid #000', padding: '0 3px', fontSize: '9px' }}>B</span>
                  <span>Bechedaw.com</span>
                </div>
                <div style={{ fontSize: '7.5px', letterSpacing: '0.08em', marginTop: '2px', fontWeight: 700 }}>
                  {viewerRole === 'admin' ? 'ADMIN PROMO AUDIT SLIP' : 'BRAND PROMO RECEIPT'}
                </div>
                <div style={{ fontSize: '7px' }}>Homepage Marquee Spotlight</div>
              </div>

              {/* Meta */}
              <div style={{ padding: '6px 0', borderBottom: '1px dashed #000', fontSize: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>DATE:</span>
                  <span style={{ fontWeight: 700 }}>{paidDate}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>PLAN:</span>
                  <span style={{ fontWeight: 700 }}>
                    {promo.durationDays} DAY(S) ({promo.planKey.toUpperCase()})
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>METHOD:</span>
                  <span style={{ fontWeight: 700 }}>STRIPE</span>
                </div>
                <div style={{ marginTop: '3px', wordBreak: 'break-all' }}>
                  <span style={{ fontWeight: 700 }}>TXN: </span>
                  <span>{txId}</span>
                </div>
              </div>

              {/* Seller / Brand */}
              <div style={{ padding: '6px 0', borderBottom: '1px dashed #000', fontSize: '8px' }}>
                <div style={{ fontWeight: 800, fontSize: '7.5px', marginBottom: '2px' }}>BRAND / SHOP</div>
                <div style={{ fontWeight: 800, fontSize: '9px' }}>{promo.brandName}</div>
                <div>{sellerName}</div>
                {sellerEmail && <div style={{ fontSize: '7px', wordBreak: 'break-all' }}>{sellerEmail}</div>}
              </div>

              {/* Schedule */}
              <div style={{ padding: '6px 0', borderBottom: '1px dashed #000', fontSize: '7.5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>START:</span>
                  <span style={{ fontWeight: 700 }}>{startLabel}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>EXPIRES:</span>
                  <span style={{ fontWeight: 700 }}>{expLabel}</span>
                </div>
                <div style={{ textAlign: 'center', marginTop: '3px', fontSize: '6.8px' }}>
                  Auto-expires at exact timestamp
                </div>
              </div>

              {/* Line Item & Total */}
              <div style={{ padding: '6px 0', borderBottom: '1px dashed #000' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '8px' }}>
                  <span>Marquee ({promo.durationDays}d)</span>
                  <span>BDT {promo.amount.toLocaleString()}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: '5px',
                    paddingTop: '4px',
                    borderTop: '1.5px solid #000',
                    fontWeight: 900,
                    fontSize: '10.5px',
                  }}
                >
                  <span>TOTAL PAID</span>
                  <span>BDT {promo.amount.toLocaleString()}</span>
                </div>
                <div
                  style={{
                    marginTop: '5px',
                    textAlign: 'center',
                    border: '1px solid #000',
                    padding: '2px',
                    fontSize: '7.5px',
                    fontWeight: 900,
                    letterSpacing: '0.1em',
                  }}
                >
                  *** VERIFIED PAID ***
                </div>
              </div>

              <div style={{ paddingTop: '5px', textAlign: 'center' }}>
                <ThermalBarcode code={txId} />
                <div style={{ fontSize: '6.8px', marginTop: '4px' }}>Thank you for promoting with Bechedaw!</div>
              </div>
            </div>

            {/* Bottom torn sawtooth edge */}
            <div
              className="h-[6px] w-full"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, transparent 50%, #FFFFFF 50%), linear-gradient(315deg, transparent 50%, #FFFFFF 50%)',
                backgroundSize: '8px 8px',
                backgroundPosition: 'top',
              }}
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border-soft)] px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="h-9 cursor-pointer rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] hover:bg-[var(--band)]"
          >
            {tr('Close', 'বন্ধ করুন')}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--brand)] px-4 text-xs font-extrabold text-[var(--brand-ink)] hover:bg-[var(--brand-dark)]"
          >
            <Printer className="h-3.5 w-3.5" />
            {tr('Print 48mm', 'প্রিন্ট ৪৮মিমি')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
