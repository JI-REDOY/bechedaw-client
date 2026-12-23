'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Inbox,
  LifeBuoy,
  Loader2,
  Mail,
  Newspaper,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import { getStoredJwt } from '@/lib/auth-client';
import { useHighlightParam } from '@/hooks/useHighlightParam';
import type { ContactMessage, NewsletterSubscriber } from '@/types';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

const TOPIC_META: Record<ContactMessage['topic'], { en: string; bn: string }> = {
  order: { en: 'Order Issue', bn: 'অর্ডার সমস্যা' },
  seller: { en: 'Seller Verification', bn: 'সেলার যাচাই' },
  refund: { en: 'Refund Request', bn: 'রিফান্ড অনুরোধ' },
  general: { en: 'General', bn: 'সাধারণ' },
};

const STATUS_META: Record<
  ContactMessage['status'],
  { en: string; bn: string; cls: string }
> = {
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

export default function AdminSupportInboxPage() {
  const { user } = useAuth();
  const { lang, tr } = useLanguage();

  const [viewMode, setViewMode] = useState<'tickets' | 'newsletter'>('tickets');

  const [tickets, setTickets] = useState<ContactMessage[]>([]);
  const [counts, setCounts] = useState({ all: 0, open: 0, in_progress: 0, resolved: 0 });
  const [newsletterCount, setNewsletterCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Newsletter Subscribers State
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [subsLoading, setSubsLoading] = useState(false);
  const [subSearch, setSubSearch] = useState('');
  const [deleteSubId, setDeleteSubId] = useState<string | null>(null);
  const [deletingSub, setDeletingSub] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'all' | ContactMessage['status']>('all');
  const [topicFilter, setTopicFilter] = useState<'all' | ContactMessage['topic']>('all');
  const [search, setSearch] = useState('');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const highlightTicketId = useHighlightParam(!loading && tickets.length > 0, ['ticket', 'highlight']);

  useEffect(() => {
    if (highlightTicketId && tickets.some((t) => t._id === highlightTicketId)) {
      setSelectedId(highlightTicketId);
      setMobileShowDetail(true);
    }
  }, [highlightTicketId, tickets]);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (topicFilter !== 'all') params.set('topic', topicFilter);
      if (search.trim()) params.set('search', search.trim());
      const qs = params.toString() ? `?${params.toString()}` : '';

      const res = await apiFetch<{
        success: boolean;
        data: ContactMessage[];
        counts: typeof counts;
        newsletterCount: number;
      }>(`/support/admin${qs}`);

      const list = res.data || [];
      setTickets(list);
      setCounts(res.counts || { all: list.length, open: 0, in_progress: 0, resolved: 0 });
      setNewsletterCount(res.newsletterCount || 0);
      setSelectedId((prev) =>
        prev && list.some((t) => t._id === prev) ? prev : list[0]?._id || null,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Failed to load support inbox', 'ইনবক্স লোড হয়নি'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, topicFilter, search, tr]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTickets();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadTickets]);

  // Real-time Socket.IO listener for incoming Contact messages
  useEffect(() => {
    if (!user?._id) return;
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      auth: (cb) => cb({ token: getStoredJwt() }),
    });
    socket.emit('user:join', user._id);

    socket.on('support:new', (ticket: ContactMessage) => {
      toast.success(
        tr(
          `New support message from ${ticket.name}`,
          `${ticket.name} থেকে নতুন সাপোর্ট মেসেজ এসেছে`,
        ),
      );
      setTickets((prev) => {
        if (prev.some((t) => t._id === ticket._id)) return prev;
        return [ticket, ...prev];
      });
      setCounts((prev) => ({
        ...prev,
        all: prev.all + 1,
        open: prev.open + 1,
      }));
      setSelectedId((prev) => prev || ticket._id);
    });

    return () => {
      socket.disconnect();
    };
  }, [user?._id, tr]);

  const selected = useMemo(
    () => tickets.find((t) => t._id === selectedId) || null,
    [tickets, selectedId],
  );

  // Always start with an empty reply box when switching tickets (never keep sent reply text stuck!)
  useEffect(() => {
    setReplyText('');
  }, [selected?._id]);

  const handleStatusChange = async (newStatus: ContactMessage['status']) => {
    if (!selected) return;
    setUpdatingStatus(true);
    try {
      const res = await apiFetch<{ success: boolean; data: ContactMessage }>(
        `/support/admin/${selected._id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus }),
        },
      );
      setTickets((prev) => prev.map((t) => (t._id === selected._id ? res.data : t)));
      toast.success(tr('Ticket status updated.', 'টিকেটের অবস্থা আপডেট হয়েছে।'));
      void loadTickets();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Update failed', 'আপডেট ব্যর্থ হয়েছে'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await apiFetch<{
        success: boolean;
        emailSent?: boolean;
        emailError?: string;
        data: ContactMessage;
        message?: string;
      }>(`/support/admin/${selected._id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          adminReply: replyText.trim(),
          status: 'resolved',
        }),
      });
      setTickets((prev) => prev.map((t) => (t._id === selected._id ? res.data : t)));
      setReplyText('');
      if (res.emailSent === false) {
        toast.warning(
          res.message ||
            tr(
              'Reply saved in-app, but email delivery failed.',
              'উত্তর অ্যাপে সংরক্ষিত হয়েছে, কিন্তু ইমেইল যায়নি।',
            ),
        );
      } else {
        toast.success(
          tr(
            `Reply emailed to ${selected.email} & marked resolved!`,
            `${selected.email}-এ উত্তর পাঠানো হয়েছে ও সমাধান হিসেবে চিহ্নিত হয়েছে!`,
          ),
        );
      }
      void loadTickets();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Could not send reply', 'উত্তর পাঠানো যায়নি'));
    } finally {
      setSendingReply(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      await apiFetch(`/support/admin/${deleteId}`, { method: 'DELETE' });
      toast.success(tr('Ticket deleted.', 'টিকেট মুছে ফেলা হয়েছে।'));
      setDeleteId(null);
      setMobileShowDetail(false);
      void loadTickets();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Delete failed', 'মুছে ফেলা যায়নি'));
    } finally {
      setDeleting(false);
    }
  };

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      toast.success(tr(`Copied ${email}`, `কপি হয়েছে: ${email}`));
      setTimeout(() => setCopiedEmail(false), 1600);
    } catch {
      toast.info(email);
    }
  };

  const loadSubscribers = useCallback(async () => {
    setSubsLoading(true);
    try {
      const qs = subSearch.trim() ? `?search=${encodeURIComponent(subSearch.trim())}` : '';
      const res = await apiFetch<{
        success: boolean;
        data: NewsletterSubscriber[];
        total: number;
      }>(`/support/admin/newsletter${qs}`);
      setSubscribers(res.data || []);
      setNewsletterCount(res.total ?? (res.data?.length || 0));
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr('Failed to load subscribers', 'সাবস্ক্রাইবার তালিকা লোড হয়নি'),
      );
    } finally {
      setSubsLoading(false);
    }
  }, [subSearch, tr]);

  useEffect(() => {
    if (viewMode !== 'newsletter') return;
    const timer = setTimeout(() => {
      void loadSubscribers();
    }, 150);
    return () => clearTimeout(timer);
  }, [viewMode, loadSubscribers]);

  const handleDeleteSubscriber = async () => {
    if (!deleteSubId) return;
    setDeletingSub(true);
    try {
      await apiFetch(`/support/admin/newsletter/${deleteSubId}`, { method: 'DELETE' });
      toast.success(tr('Subscriber removed.', 'সাবস্ক্রাইবার মুছে ফেলা হয়েছে।'));
      setDeleteSubId(null);
      void loadSubscribers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Delete failed', 'মুছে ফেলা যায়নি'));
    } finally {
      setDeletingSub(false);
    }
  };

  const handleCopyAllEmails = async () => {
    if (subscribers.length === 0) return;
    const joined = subscribers.map((s) => s.email).join(', ');
    try {
      await navigator.clipboard.writeText(joined);
      toast.success(
        tr(
          `Copied ${subscribers.length} subscriber email(s).`,
          `${subscribers.length}টি ইমেইল কপি হয়েছে।`,
        ),
      );
    } catch {
      toast.error(tr('Clipboard permission denied.', 'কপি করা যায়নি।'));
    }
  };

  const handleExportCsv = () => {
    if (subscribers.length === 0) return;
    const rows = [
      'email,subscribed_at',
      ...subscribers.map(
        (s) => `"${s.email.replace(/"/g, '""')}","${new Date(s.createdAt).toISOString()}"`,
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bechedaw-newsletter-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success(tr('CSV exported!', 'CSV ডাউনলোড হয়েছে!'));
  };

  return (
    <DashboardShell
      roleScope="admin"
      title={
        viewMode === 'newsletter'
          ? tr('Newsletter Subscribers', 'নিউজলেটার সাবস্ক্রাইবার')
          : tr('Support Inbox', 'সাপোর্ট ইনবক্স')
      }
      subtitle={
        viewMode === 'newsletter'
          ? tr(
              'View, search, export CSV, or remove real newsletter subscribers saved from the footer',
              'ফুটার থেকে সাবস্ক্রাইব করা সকল রিয়েল ইমেইল দেখুন, খুঁজুন, CSV ডাউনলোড করুন বা মুছুন',
            )
          : tr(
              'Real-time contact inquiries from buyers, sellers, and visitors — reply directly via email',
              'ক্রেতা, সেলার ও ভিজিটরদের পাঠানো রিয়েল-টাইম মেসেজ দেখুন ও ইমেইলে সরাসরি উত্তর দিন',
            )
      }
      actions={
        <div className="hidden grid-cols-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5 shadow-xs md:inline-grid">
          <button
            type="button"
            onClick={() => setViewMode('tickets')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
              viewMode === 'tickets'
                ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <LifeBuoy className="h-3.5 w-3.5" />
            <span>{tr('Tickets', 'টিকেট')}</span>
            <span className="opacity-80">({counts.all})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('newsletter')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
              viewMode === 'newsletter'
                ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Newspaper className="h-3.5 w-3.5" />
            <span>{tr('Newsletter', 'সাবস্ক্রাইবার')}</span>
            <span className="opacity-80">({newsletterCount})</span>
          </button>
        </div>
      }
    >
      {/* Mobile Tickets / Newsletter Switcher (keeps mobile header title crisp with zero overlap) */}
      <div className="mb-3 grid grid-cols-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 shadow-[var(--shadow-card)] md:hidden">
        <button
          type="button"
          onClick={() => setViewMode('tickets')}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold transition ${
            viewMode === 'tickets'
              ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <LifeBuoy className="h-3.5 w-3.5" />
          <span>{tr('Tickets', 'টিকেট')}</span>
          <span className="opacity-80">({counts.all})</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('newsletter')}
          className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold transition ${
            viewMode === 'newsletter'
              ? 'bg-[var(--brand)] text-[var(--brand-ink)]'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <Newspaper className="h-3.5 w-3.5" />
          <span>{tr('Newsletter', 'সাবস্ক্রাইবার')}</span>
          <span className="opacity-80">({newsletterCount})</span>
        </button>
      </div>

      {viewMode === 'newsletter' ? (
        <div className="flex flex-col gap-3.5 lg:h-full lg:min-h-0">
          {/* Toolbar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5">
            <div className="relative w-full sm:w-auto">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)]" />
              <input
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder={tr('Search subscriber email...', 'ইমেইল দিয়ে খুঁজুন...')}
                className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none sm:w-64"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={subscribers.length === 0}
                onClick={handleCopyAllEmails}
              >
                <Copy className="h-3.5 w-3.5" /> {tr('Copy All Emails', 'সব ইমেইল কপি')}
              </Button>
              <Button
                size="sm"
                disabled={subscribers.length === 0}
                onClick={handleExportCsv}
              >
                <Download className="h-3.5 w-3.5" /> {tr('Export CSV', 'CSV ডাউনলোড')}
              </Button>
            </div>
          </div>

          {/* Subscribers Table */}
          <div className="thin-scroll min-h-[380px] flex-1 overflow-auto rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)] lg:min-h-0">
            {subsLoading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-xs font-semibold text-[var(--muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-text)]" />
                {tr('Loading subscribers...', 'তালিকা লোড হচ্ছে...')}
              </div>
            ) : subscribers.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--band)] text-[var(--muted)]">
                  <Newspaper className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-bold text-[var(--ink)]">
                  {tr('No newsletter subscribers yet', 'এখনো কোনো সাবস্ক্রাইবার নেই')}
                </p>
                <p className="mt-1 max-w-sm text-xs text-[var(--muted)]">
                  {tr(
                    'Emails submitted from the website footer newsletter form appear here automatically.',
                    'ওয়েবসাইটের ফুটার নিউজলেটার ফর্ম থেকে সাবস্ক্রাইব করলে এখানে দেখা যাবে।',
                  )}
                </p>
              </div>
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="divide-y divide-[var(--border-soft)] md:hidden">
                  {subscribers.map((sub, idx) => (
                    <div key={sub._id} className="flex items-center justify-between gap-3 p-3.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                          <span className="font-mono text-[10px] text-[var(--subtle)]">#{idx + 1}</span>
                          <span className="truncate">{sub.email}</span>
                        </div>
                        <div className="mt-0.5 text-[10.5px] text-[var(--muted)]">
                          {new Date(sub.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        onClick={() => setDeleteSubId(sub._id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="sticky top-0 border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                      <tr>
                        <th className="px-5 py-3.5">#</th>
                        <th className="px-5 py-3.5">{tr('Email Address', 'ইমেইল ঠিকানা')}</th>
                        <th className="px-5 py-3.5">{tr('Subscribed Date', 'সাবস্ক্রাইব তারিখ')}</th>
                        <th className="px-5 py-3.5 text-right">{tr('Action', 'অ্যাকশন')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-soft)]">
                      {subscribers.map((sub, idx) => (
                        <tr key={sub._id} className="hover:bg-[var(--surface-soft)]">
                          <td className="px-5 py-3 font-mono text-xs font-bold text-[var(--subtle)]">
                            {idx + 1}
                          </td>
                          <td className="px-5 py-3">
                            <div className="inline-flex items-center gap-2 font-semibold text-[var(--ink)]">
                              <Mail className="h-3.5 w-3.5 text-[var(--brand-text)]" />
                              <span>{sub.email}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-xs text-[var(--muted)]">
                            {new Date(sub.createdAt).toLocaleString()}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              onClick={() => setDeleteSubId(sub._id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" /> {tr('Remove', 'মুছুন')}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
      <div className="flex flex-col gap-3.5 lg:h-full lg:min-h-0">
        {/* Top Filter & KPI Row */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', en: 'All', bn: 'সব', count: counts.all },
                { id: 'open', en: 'Open', bn: 'নতুন', count: counts.open },
                { id: 'in_progress', en: 'In Progress', bn: 'চলমান', count: counts.in_progress },
                { id: 'resolved', en: 'Resolved', bn: 'সমাধান', count: counts.resolved },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)] shadow-xs'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--ink)]'
                  }`}
                >
                  <span>{lang === 'bn' ? tab.bn : tab.en}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                      active
                        ? 'bg-white/20 text-[var(--brand-ink)]'
                        : 'bg-[var(--band)] text-[var(--ink)]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value as 'all' | ContactMessage['topic'])}
              aria-label="Filter by topic"
              className="h-9 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
            >
              <option value="all">{tr('All Topics', 'সব বিষয়')}</option>
              <option value="order">{tr('Order Issue', 'অর্ডার সমস্যা')}</option>
              <option value="seller">{tr('Seller Verification', 'সেলার যাচাই')}</option>
              <option value="refund">{tr('Refund Request', 'রিফান্ড অনুরোধ')}</option>
              <option value="general">{tr('General', 'সাধারণ')}</option>
            </select>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr('Search name, email...', 'নাম বা ইমেইল খুঁজুন...')}
                className="h-9 w-52 rounded-full border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Master-Detail Split Inbox */}
        <div className="grid min-h-[480px] flex-1 grid-cols-1 overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)] lg:min-h-0 lg:grid-cols-12">
          {/* Left Ticket List */}
          <div
            className={`thin-scroll overflow-y-auto border-r border-[var(--border-soft)] lg:col-span-5 ${
              mobileShowDetail ? 'hidden lg:block' : 'block'
            }`}
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-xs font-semibold text-[var(--muted)]">
                <Loader2 className="h-4 w-4 animate-spin text-[var(--brand-text)]" />
                {tr('Loading inbox...', 'ইনবক্স লোড হচ্ছে...')}
              </div>
            ) : tickets.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--band)] text-[var(--muted)]">
                  <Inbox className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-bold text-[var(--ink)]">
                  {tr('No support tickets yet', 'কোনো সাপোর্ট মেসেজ নেই')}
                </p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {tr(
                    'Messages sent via the Contact page will appear here in real time.',
                    'Contact পেজ থেকে পাঠানো মেসেজ রিয়েল-টাইমে এখানে দেখা যাবে।',
                  )}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-soft)]">
                {tickets.map((t) => {
                  const active = t._id === selected?._id;
                  const sMeta = STATUS_META[t.status] || STATUS_META.open;
                  const tMeta = TOPIC_META[t.topic] || TOPIC_META.general;
                  return (
                    <button
                      key={t._id}
                      type="button"
                      data-highlight-id={t._id}
                      onClick={() => {
                        setSelectedId(t._id);
                        setMobileShowDetail(true);
                      }}
                      className={`flex w-full cursor-pointer flex-col gap-1.5 px-4 py-3.5 text-left transition ${
                        highlightTicketId === t._id
                          ? 'notif-highlight'
                          : active
                            ? 'bg-[var(--brand-soft)]/60'
                            : ['open', 'in_progress'].includes(t.status)
                              ? 'action-needed-row'
                              : 'hover:bg-[var(--surface-soft)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[13px] font-extrabold text-[var(--ink)]">
                          {t.name}
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${sMeta.cls}`}
                        >
                          {lang === 'bn' ? sMeta.bn : sMeta.en}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--brand-text)]">
                        <span>{lang === 'bn' ? tMeta.bn : tMeta.en}</span>
                        <span className="text-[var(--subtle)]">·</span>
                        <span className="truncate text-[var(--ink)]">{t.subject || t.email}</span>
                      </div>
                      <p className="line-clamp-2 text-[11.5px] leading-relaxed text-[var(--muted)]">
                        {t.message}
                      </p>
                      <div className="flex items-center justify-between text-[10.5px] text-[var(--subtle)]">
                        <span className="font-mono font-bold">
                          #{t._id.slice(-6).toUpperCase()}
                        </span>
                        <span>{new Date(t.createdAt).toLocaleString()}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Ticket Detail & Email Reply Pane */}
          <div
            className={`thin-scroll flex flex-col overflow-y-auto lg:col-span-7 ${
              mobileShowDetail ? 'block' : 'hidden lg:flex'
            }`}
          >
            {!selected ? (
              <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
                <LifeBuoy className="h-10 w-10 text-[var(--subtle)]" />
                <p className="mt-3 text-sm font-bold text-[var(--muted)]">
                  {tr('Select a message to view & reply', 'বিস্তারিত দেখতে ও উত্তর দিতে একটি মেসেজ বেছে নিন')}
                </p>
              </div>
            ) : (
              <div className="flex h-full flex-col justify-between gap-4 p-5 sm:p-6">
                <div className="space-y-4">
                  {/* Mobile Back */}
                  <button
                    type="button"
                    onClick={() => setMobileShowDetail(false)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-text)] lg:hidden cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> {tr('Back to inbox', 'ইনবক্সে ফিরুন')}
                  </button>

                  {/* Header */}
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-soft)] pb-4 sm:flex-nowrap">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[var(--band)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--brand-text)]">
                          #{selected._id.slice(-6).toUpperCase()}
                        </span>
                        <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--brand-text)]">
                          {lang === 'bn'
                            ? TOPIC_META[selected.topic]?.bn
                            : TOPIC_META[selected.topic]?.en}
                        </span>
                      </div>
                      <h2 className="font-display mt-2 text-lg font-extrabold text-[var(--ink)]">
                        {selected.subject || tr('Support Inquiry', 'সাপোর্ট মেসেজ')}
                      </h2>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
                        <span className="font-bold text-[var(--ink)]">{selected.name}</span>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() => copyEmail(selected.email)}
                          className="inline-flex cursor-pointer items-center gap-1 text-[var(--brand-text)] hover:underline"
                        >
                          <Mail className="h-3 w-3" />
                          {selected.email}
                          {copiedEmail ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-70" />
                          )}
                        </button>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(selected.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <select
                        value={selected.status}
                        disabled={updatingStatus}
                        onChange={(e) =>
                          void handleStatusChange(e.target.value as ContactMessage['status'])
                        }
                        aria-label="Update ticket status"
                        className="h-9 rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-xs font-bold text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                      >
                        <option value="open">{tr('Open', 'নতুন')}</option>
                        <option value="in_progress">{tr('In Progress', 'চলমান')}</option>
                        <option value="resolved">{tr('Resolved', 'সমাধান')}</option>
                      </select>
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        onClick={() => setDeleteId(selected._id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Message Body */}
                  <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--band)] p-4">
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--ink)]">
                      {selected.message}
                    </p>
                  </div>

                  {/* Reply History Thread */}
                  {(() => {
                    const thread =
                      selected.replies && selected.replies.length > 0
                        ? selected.replies
                        : selected.adminReply
                          ? [
                              {
                                sender: 'admin' as const,
                                senderName: selected.repliedBy?.name || 'Bechedaw Support',
                                text: selected.adminReply,
                                at: selected.repliedAt || selected.updatedAt,
                              },
                            ]
                          : [];
                    if (thread.length === 0) return null;
                    return (
                      <div className="space-y-2.5">
                        <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                          {tr('Sent Replies', 'পাঠানো উত্তরসমূহ')} ({thread.length})
                        </div>
                        {thread.map((rep, idx) => (
                          <div
                            key={`${rep.at}-${idx}`}
                            className="flex items-start gap-2.5 rounded-2xl border border-[#2AAD80]/25 bg-[#E6F4EF]/65 p-3.5 text-xs dark:bg-[#0D2E24]/50"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#136656] dark:text-[#5CE0C1]" />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#0D4B3F] dark:text-[#5CE0C1]">
                                <span>{rep.senderName}</span>
                                <span className="text-[10.5px] font-semibold opacity-80">
                                  {new Date(rep.at).toLocaleString()}
                                </span>
                              </div>
                              <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-[var(--ink)]">
                                {rep.text}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* Email Reply Composer */}
                <form
                  onSubmit={handleSendReply}
                  className="space-y-2.5 border-t border-[var(--border-soft)] pt-4"
                >
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
                    {tr(
                      `Reply via Email to ${selected.email}`,
                      `${selected.email}-এ সরাসরি ইমেইল উত্তর দিন`,
                    )}
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={tr(
                      'Write your response — this sends a real email via SMTP and marks the ticket Resolved...',
                      'আপনার উত্তর লিখুন — এটি সরাসরি ইমেইলে পাঠানো হবে ও টিকেট সমাধান হিসেবে চিহ্নিত হবে...',
                    )}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--subtle)]">
                      {tr(
                        'Also notifies the user inside their account if registered.',
                        'রেজিস্টার্ড ইউজার হলে অ্যাকাউন্ট নোটিফিকেশনও যাবে।',
                      )}
                    </span>
                    <Button type="submit" disabled={sendingReply || !replyText.trim()}>
                      {sendingReply ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />{' '}
                          {tr('Sending...', 'পাঠানো হচ্ছে...')}
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />{' '}
                          {tr('Send Email Reply', 'ইমেইল উত্তর পাঠান')}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteId)}
        title={tr('Delete this support ticket?', 'এই সাপোর্ট টিকেট মুছে ফেলবেন?')}
        description={tr(
          'This action permanently deletes the inquiry from the database.',
          'এটি ডেটাবেস থেকে স্থায়ীভাবে মুছে যাবে।',
        )}
        confirmLabel={tr('Delete Ticket', 'টিকেট মুছুন')}
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteSubId)}
        title={tr('Remove this subscriber?', 'এই সাবস্ক্রাইবার মুছে ফেলবেন?')}
        description={tr(
          'This email will be permanently removed from the newsletter list.',
          'এই ইমেইলটি নিউজলেটার তালিকা থেকে স্থায়ীভাবে মুছে যাবে।',
        )}
        confirmLabel={tr('Remove Email', 'ইমেইল মুছুন')}
        loading={deletingSub}
        onConfirm={handleDeleteSubscriber}
        onCancel={() => setDeleteSubId(null)}
      />
    </DashboardShell>
  );
}
