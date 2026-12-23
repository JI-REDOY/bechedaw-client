'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, Inbox, LifeBuoy, Loader2, MessageSquarePlus } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useHighlightParam } from '@/hooks/useHighlightParam';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { apiFetch } from '@/lib/api';
import type { ContactMessage } from '@/types';

const STATUS_META: Record<ContactMessage['status'], { en: string; bn: string; cls: string }> = {
  open: {
    en: 'Open',
    bn: 'নতুন',
    cls: 'border-[#F2B142]/45 bg-[#FFF5E0] text-[#7A4D00] dark:bg-[#312510] dark:text-[#F6CA70]',
  },
  in_progress: {
    en: 'In Progress',
    bn: 'চলমান',
    cls: 'border-[var(--brand)]/35 bg-[var(--brand-soft)] text-[var(--brand-text)]',
  },
  resolved: {
    en: 'Resolved',
    bn: 'সমাধান',
    cls: 'border-[#2AAD80]/30 bg-[#E6F4EF] text-[#0D4B3F] dark:bg-[#0D2E24] dark:text-[#5CE0C1]',
  },
};

const TOPIC_META: Record<ContactMessage['topic'], { en: string; bn: string }> = {
  order: { en: 'Order Issue', bn: 'অর্ডার সমস্যা' },
  seller: { en: 'Seller Verification', bn: 'সেলার যাচাই' },
  refund: { en: 'Refund Request', bn: 'রিফান্ড অনুরোধ' },
  general: { en: 'General', bn: 'সাধারণ' },
};

export default function UserSupportPage() {
  const { lang, tr } = useLanguage();
  const [tickets, setTickets] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const highlightId = useHighlightParam(!loading && tickets.length > 0, ['ticket', 'highlight']);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: ContactMessage[] }>('/support/my');
      setTickets(res.data || []);
    } catch {
      if (!silent) setTickets([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useLiveRefresh(() => load(true));

  return (
    <DashboardShell
      roleScope="user"
      title={tr('My Support Tickets', 'আমার সাপোর্ট টিকেট')}
      subtitle={tr(
        'Check your submitted inquiries and replies from our moderation team',
        'আপনার পাঠানো সকল প্রশ্ন এবং অ্যাডমিন টিমের উত্তর দেখুন',
      )}
      actions={
        <Link href="/contact">
          <Button size="sm">
            <MessageSquarePlus className="h-3.5 w-3.5" />
            {tr('New Inquiry', 'নতুন মেসেজ')}
          </Button>
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] py-16 text-xs font-semibold text-[var(--muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-text)]" />
          {tr('Loading your support history...', 'সাপোর্ট হিস্ট্রি লোড হচ্ছে...')}
        </div>
      ) : tickets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] px-6 py-16 text-center shadow-[var(--shadow-card)]">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
            <Inbox className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-base font-extrabold text-[var(--ink)]">
            {tr('No support tickets yet', 'কোনো সাপোর্ট টিকেট নেই')}
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[var(--muted)]">
            {tr(
              'Need help with an order, refund, or seller approval? Send a message from our Contact page.',
              'অর্ডার, রিফান্ড বা সেলার অনুমোদনের সাহায্যের জন্য Contact পেজ থেকে মেসেজ পাঠান।',
            )}
          </p>
          <Link href="/contact" className="mt-5">
            <Button size="md">
              <LifeBuoy className="h-4 w-4" />
              {tr('Contact Support', 'সাপোর্টে লিখুন')}
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {tickets.map((t) => {
            const sMeta = STATUS_META[t.status] || STATUS_META.open;
            const tMeta = TOPIC_META[t.topic] || TOPIC_META.general;
            const thread =
              t.replies && t.replies.length > 0
                ? t.replies
                : t.adminReply
                  ? [
                      {
                        sender: 'admin' as const,
                        senderName: t.repliedBy?.name || 'Bechedaw Support',
                        text: t.adminReply,
                        at: t.repliedAt || t.updatedAt,
                      },
                    ]
                  : [];

            return (
              <div
                key={t._id}
                data-highlight-id={t._id}
                className={`rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] transition-colors ${['open', 'in_progress'].includes(t.status) ? 'action-needed-card' : ''} ${highlightId === t._id ? 'notif-highlight' : ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[var(--band)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--brand-text)]">
                        #{t._id.slice(-6).toUpperCase()}
                      </span>
                      <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--brand-text)]">
                        {lang === 'bn' ? tMeta.bn : tMeta.en}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-extrabold text-[var(--ink)]">
                      {t.subject || tr('Support Inquiry', 'সাপোর্ট মেসেজ')}
                    </h3>
                  </div>

                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${sMeta.cls}`}
                  >
                    {lang === 'bn' ? sMeta.bn : sMeta.en}
                  </span>
                </div>

                <div className="mt-3 rounded-xl bg-[var(--band)] p-3.5 text-sm text-[var(--ink)]">
                  <p className="whitespace-pre-line">{t.message}</p>
                  <div className="mt-2 flex items-center gap-1 text-[11px] text-[var(--subtle)]">
                    <Clock className="h-3 w-3" />
                    {new Date(t.createdAt).toLocaleString()}
                  </div>
                </div>

                {thread.length > 0 ? (
                  <div className="mt-3 space-y-2">
                    {thread.map((rep, idx) => (
                      <div
                        key={`${rep.at}-${idx}`}
                        className="flex items-start gap-2.5 rounded-xl border border-[#2AAD80]/25 bg-[#E6F4EF]/65 p-3.5 text-xs dark:bg-[#0D2E24]/50"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#136656] dark:text-[#5CE0C1]" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#0D4B3F] dark:text-[#5CE0C1]">
                            <span>{rep.senderName || 'Bechedaw Support'}</span>
                            <span className="text-[10.5px] font-semibold opacity-80">
                              {new Date(rep.at).toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-1 whitespace-pre-line text-sm text-[var(--ink)]">
                            {rep.text}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 text-xs font-medium text-[var(--muted)]">
                    {tr(
                      'Waiting for a reply from our moderation team.',
                      'অ্যাডমিন টিমের উত্তরের অপেক্ষায় আছে।',
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
