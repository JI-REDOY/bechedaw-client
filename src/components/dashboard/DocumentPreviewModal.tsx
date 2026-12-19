'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, ExternalLink, FileText, Loader2, X } from 'lucide-react';
import { API_BASE_URL, getStoredJwt } from '@/lib/auth-client';
import { useLanguage } from '@/components/providers/LanguageProvider';

export interface DocPreviewTarget {
  title: string;
  subtitle?: string;
  apiPath: string; // e.g. '/users/admin/<id>/nid-document'
  isPdf?: boolean;
}

export function DocumentPreviewModal({
  target,
  onClose,
}: {
  target: DocPreviewTarget | null;
  onClose: () => void;
}) {
  const { tr } = useLanguage();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!target) return;

    let active = true;
    let createdUrl: string | null = null;
    setLoading(true);
    setError('');
    setBlobUrl(null);
    setMimeType('');

    const token = getStoredJwt();
    const url = target.apiPath.startsWith('http')
      ? target.apiPath
      : `${API_BASE_URL}${target.apiPath.startsWith('/') ? target.apiPath : `/${target.apiPath}`}`;

    fetch(url, {
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Could not load document.');
        }
        const ct = res.headers.get('content-type') || '';
        const blob = await res.blob();
        if (!active) return;
        const finalType = ct.includes('pdf') || target.isPdf ? 'application/pdf' : blob.type || ct;
        const typedBlob = blob.type === finalType ? blob : new Blob([blob], { type: finalType });
        createdUrl = URL.createObjectURL(typedBlob);
        setMimeType(finalType);
        setBlobUrl(createdUrl);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Could not load document.',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.apiPath, target?.isPdf]);

  useEffect(() => {
    if (!target) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [target, onClose]);

  const isPdf = mimeType.includes('pdf') || Boolean(target?.isPdf);
  const ext = isPdf ? 'pdf' : mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#06110E]/70 p-3 backdrop-blur-sm sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={target.title}
            className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-frame)]"
          >
            {/* Header */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-soft)] bg-[var(--surface)] px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
                  <FileText className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-sm font-extrabold text-[var(--ink)] sm:text-base">
                    {target.title}
                  </h3>
                  {target.subtitle && (
                    <p className="truncate text-[11px] font-medium text-[var(--muted)]">
                      {target.subtitle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {blobUrl && (
                  <>
                    <a
                      href={blobUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3 text-[11px] font-bold text-[var(--ink)] transition-colors hover:border-[var(--brand)]/40 hover:text-[var(--brand-text)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {tr('Open Tab', 'নতুন ট্যাব')}
                    </a>
                    <a
                      href={blobUrl}
                      download={`nid-document.${ext}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--brand)] px-3 text-[11px] font-bold text-[var(--brand-ink)] transition-opacity hover:opacity-90"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {tr('Download', 'ডাউনলোড')}
                    </a>
                  </>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={tr('Close preview', 'বন্ধ করুন')}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-soft)] bg-[var(--surface-soft)] text-[var(--muted)] transition-colors hover:text-[var(--ink)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="relative flex flex-1 items-center justify-center overflow-auto bg-[var(--band)] p-3 sm:p-4">
              {loading ? (
                <div className="flex flex-col items-center gap-2 text-xs font-semibold text-[var(--muted)]">
                  <Loader2 className="h-6 w-6 animate-spin text-[var(--brand-text)]" />
                  {tr('Fetching encrypted document...', 'ডকুমেন্ট লোড হচ্ছে...')}
                </div>
              ) : error ? (
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-5 text-center text-xs font-semibold text-[var(--danger)]">
                  {error}
                </div>
              ) : blobUrl ? (
                isPdf ? (
                  <iframe
                    src={blobUrl}
                    title={target.title}
                    className="h-full w-full rounded-xl border border-[var(--border-soft)] bg-white"
                  />
                ) : (
                  <img
                    src={blobUrl}
                    alt={target.title}
                    className="max-h-full max-w-full rounded-xl border border-[var(--border-soft)] bg-white object-contain shadow-sm"
                  />
                )
              ) : null}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
