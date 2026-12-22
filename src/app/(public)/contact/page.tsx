'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  LifeBuoy,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import type { ContactMessage } from '@/types';

const TOPICS = [
  { id: 'order', en: 'Order Issue', bn: 'অর্ডার সমস্যা' },
  { id: 'seller', en: 'Seller Verification', bn: 'সেলার ভেরিফিকেশন' },
  { id: 'refund', en: 'Refund Request', bn: 'রিফান্ড অনুরোধ' },
  { id: 'general', en: 'General', bn: 'সাধারণ প্রশ্ন' },
];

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

export default function ContactPage() {
  const { user } = useAuth();
  const { lang, tr } = useLanguage();

  const [tab, setTab] = useState<'send' | 'track'>('send');

  // Send Form State
  const [topic, setTopic] = useState('general');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTicket, setSentTicket] = useState<{ id: string; email: string } | null>(null);

  // Track Ticket State
  const [trackId, setTrackId] = useState('');
  const [trackEmail, setTrackEmail] = useState('');
  const [tracking, setTracking] = useState(false);
  const [tracked, setTracked] = useState<ContactMessage | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName((v) => v || user.name || '');
      setEmail((v) => v || user.email || '');
      setTrackEmail((v) => v || user.email || '');
    }
  }, [user]);

  const handleCopy = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      toast.success(tr(`Copied ${val}`, `কপি হয়েছে: ${val}`));
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      toast.info(val);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error(tr('Please fill in all required fields.', 'অনুগ্রহ করে প্রয়োজনীয় সব ঘর পূরণ করুন।'));
      return;
    }
    if (message.trim().length < 5) {
      toast.error(tr('Please write a slightly longer message.', 'অনুগ্রহ করে আরও একটু বিস্তারিত লিখুন।'));
      return;
    }

    setSubmitting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await apiFetch<{
        success: boolean;
        data: { ticketId: string; shortId: string };
      }>('/support/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: cleanEmail,
          topic,
          subject: subject.trim(),
          message: message.trim(),
        }),
      });

      const shortId = res.data?.shortId || res.data?.ticketId?.slice(-6).toUpperCase() || 'LIVE';
      toast.success(
        tr(
          `Message sent! Ticket #${shortId} delivered to our admin inbox.`,
          `মেসেজ পাঠানো হয়েছে! টিকেট #${shortId} অ্যাডমিন ইনবক্সে পৌঁছেছে।`,
        ),
      );
      setSentTicket({ id: shortId, email: cleanEmail });
      setTrackId(shortId);
      setTrackEmail(cleanEmail);
      setSubject('');
      setMessage('');
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : tr('Could not send message. Please try again.', 'মেসেজ পাঠানো যায়নি। আবার চেষ্টা করুন।'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const runTrackLookup = async (idVal: string, emailVal: string) => {
    setTracking(true);
    setTrackError(null);
    try {
      const res = await apiFetch<{ success: boolean; data: ContactMessage }>('/support/track', {
        method: 'POST',
        body: JSON.stringify({
          ticketId: idVal.trim(),
          email: emailVal.trim().toLowerCase(),
        }),
      });
      setTracked(res.data);
    } catch (err) {
      setTracked(null);
      setTrackError(
        err instanceof Error
          ? err.message
          : tr('Ticket not found for that ID and email.', 'এই টিকেট আইডি ও ইমেইলে কোনো তথ্য পাওয়া যায়নি।'),
      );
    } finally {
      setTracking(false);
    }
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackId.trim() || !trackEmail.trim()) {
      toast.error(tr('Enter both Ticket ID and email.', 'টিকেট আইডি ও ইমেইল দুটোই লিখুন।'));
      return;
    }
    void runTrackLookup(trackId, trackEmail);
  };

  const CONTACTS = [
    {
      key: 'office',
      icon: <MapPin className="h-4 w-4 text-[#5CE0C1]" />,
      label: tr('Head Office', 'প্রধান অফিস'),
      val: tr('Road 11, Banani, Dhaka, Bangladesh', 'রোড ১১, বনানী, ঢাকা, বাংলাদেশ'),
      copyable: false,
    },
    {
      key: 'email',
      icon: <Mail className="h-4 w-4 text-[#5CE0C1]" />,
      label: tr('Support Email', 'সাপোর্ট ইমেইল'),
      val: 'support@bechedaw.com',
      copyable: true,
    },
    {
      key: 'phone',
      icon: <Phone className="h-4 w-4 text-[#5CE0C1]" />,
      label: tr('Hotline', 'হটলাইন'),
      val: '+880 9612-004820',
      copyable: true,
    },
    {
      key: 'hours',
      icon: <Clock className="h-4 w-4 text-[#F6CA70]" />,
      label: tr('Support Hours', 'সাপোর্ট সময়'),
      val: tr('Sat–Thu, 9:00 AM – 8:00 PM BST', 'শনি–বৃহস্পতি, সকাল ৯:০০ – রাত ৮:০০'),
      copyable: false,
    },
  ];

  const trackedReplies =
    tracked && tracked.replies && tracked.replies.length > 0
      ? tracked.replies
      : tracked?.adminReply
        ? [
            {
              sender: 'admin' as const,
              senderName: 'Bechedaw Support',
              text: tracked.adminReply,
              at: tracked.repliedAt || tracked.updatedAt,
            },
          ]
        : [];

  return (
    <div className="mx-auto max-w-[1220px] px-4 py-6 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:items-center lg:overflow-hidden lg:px-8 lg:py-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: 'easeOut' }}
        className="grid w-full grid-cols-1 overflow-hidden rounded-[26px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-frame)] lg:h-[min(620px,calc(100vh-114px))] lg:grid-cols-[0.86fr_1.14fr]"
      >
        {/* LEFT: Deep Forest Concierge Hub */}
        <div className="panel-forest flex flex-col justify-between p-6 text-white sm:p-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#F6CA70]">
                <span className="h-[7px] w-[7px] rounded-full bg-[#F2B142]" />
                {tr('Contact & Support', 'যোগাযোগ ও সাপোর্ট')}
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#32C2A2]/30 bg-[#32C2A2]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#5CE0C1]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#32C2A2]" />
                {tr('Online · < 2h reply', 'সক্রিয় · ২ ঘণ্টার মধ্যে উত্তর')}
              </span>
            </div>

            <h1 className="font-display mt-4 text-2xl font-extrabold leading-tight tracking-[-0.025em] sm:text-[32px]">
              {tr('Talk to our trust & moderation team.', 'আমাদের ট্রাস্ট ও সাপোর্ট টিমের সাথে কথা বলুন।')}
            </h1>
            <p className="mt-2.5 text-xs leading-relaxed text-[#A9C4BC] sm:text-[13.5px]">
              {tr(
                'Need help with seller NID verification, an order dispute, or a refund check? Send a ticket or track an existing reply.',
                'সেলার এনআইডি যাচাই, অর্ডার সমস্যা বা রিফান্ড সহায়তার জন্য মেসেজ পাঠান অথবা টিকেটের উত্তর দেখুন।',
              )}
            </p>

            <div className="mt-5 space-y-2.5">
              {CONTACTS.map((row) => {
                const isCopied = copiedKey === row.key;
                const inner = (
                  <>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10">
                      {row.icon}
                    </span>
                    <div className="min-w-0 flex-1 text-left">
                      <div className="text-[10.5px] font-bold text-[#9AB8AF]">{row.label}</div>
                      <div className="truncate text-[13px] font-bold text-white">{row.val}</div>
                    </div>
                    {row.copyable && (
                      <span className="shrink-0 rounded-lg bg-white/10 p-1.5 text-[#A9C4BC] transition-colors group-hover:bg-[#32C2A2]/25 group-hover:text-[#5CE0C1]">
                        {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      </span>
                    )}
                  </>
                );

                return row.copyable ? (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => handleCopy(row.key, row.val)}
                    className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 transition-all hover:border-[#32C2A2]/45 hover:bg-white/[0.11]"
                  >
                    {inner}
                  </button>
                ) : (
                  <div
                    key={row.key}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3"
                  >
                    {inner}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 border-t border-white/10 pt-4 text-[11px] font-semibold text-[#A9C4BC]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#5CE0C1]" />
            <span>
              {tr(
                'Order disputes · Seller NID checks · Refund reviews',
                'অর্ডার সমস্যা · সেলার এনআইডি যাচাই · রিফান্ড রিভিউ',
              )}
            </span>
          </div>
        </div>

        {/* RIGHT: Send Message / Track Ticket Studio */}
        <div className="thin-scroll flex flex-col justify-between overflow-y-auto p-6 sm:p-7 lg:p-8">
          {/* Top Mode Tabs + Dashboard Shortcut */}
          <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-2">
            <div className="inline-grid grid-cols-2 rounded-full border border-[var(--border)] bg-[var(--band)] p-1">
              <button
                type="button"
                onClick={() => setTab('send')}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  tab === 'send'
                    ? 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {tr('Send Message', 'মেসেজ পাঠান')}
              </button>
              <button
                type="button"
                onClick={() => setTab('track')}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  tab === 'track'
                    ? 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {tr('Track Ticket', 'টিকেট ট্র্যাক')}
              </button>
            </div>

            {user && (
              <Link
                href={user.role === 'admin' ? '/dashboard/admin/support' : '/dashboard/user/support'}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--brand-text)] hover:underline"
              >
                <LifeBuoy className="h-3.5 w-3.5" />
                {user.role === 'admin'
                  ? tr('Open Admin Inbox', 'অ্যাডমিন ইনবক্স')
                  : tr('My Support Tickets', 'আমার সাপোর্ট টিকেট')}
              </Link>
            )}
          </div>

          <AnimatePresence mode="wait">
            {tab === 'track' ? (
              <motion.div
                key="track-state"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-1 flex-col gap-4"
              >
                <div>
                  <h2 className="font-display text-xl font-extrabold text-[var(--ink)]">
                    {tr('Check ticket status & admin reply', 'টিকেটের অবস্থা ও অ্যাডমিনের উত্তর দেখুন')}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {tr(
                      'Enter your 6-character Ticket ID (e.g. 9D03D8) and the email you submitted with.',
                      'আপনার ৬ অক্ষরের টিকেট আইডি (যেমন: 9D03D8) এবং যে ইমেইল দিয়েছিলেন সেটি লিখুন।',
                    )}
                  </p>
                </div>

                <form onSubmit={handleTrackSubmit} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                  <input
                    required
                    value={trackId}
                    onChange={(e) => setTrackId(e.target.value)}
                    placeholder={tr('#9D03D8', '#9D03D8')}
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 font-mono text-sm font-bold text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none sm:col-span-4"
                  />
                  <input
                    type="email"
                    required
                    value={trackEmail}
                    onChange={(e) => setTrackEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none sm:col-span-5"
                  />
                  <Button type="submit" disabled={tracking} className="h-10 sm:col-span-3">
                    {tracking ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <Search className="h-3.5 w-3.5" /> {tr('Lookup', 'খুঁজুন')}
                      </>
                    )}
                  </Button>
                </form>

                {trackError && (
                  <div className="rounded-xl border border-[#FCA5A5]/60 bg-[#FEE2E2]/80 px-3.5 py-2.5 text-xs font-semibold text-[#B42318] dark:border-[#991B1B]/60 dark:bg-[#451A1A]/70 dark:text-[#FCA5A5]">
                    {trackError}
                  </div>
                )}

                {tracked ? (
                  <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--band)] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[var(--surface)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--brand-text)]">
                          #{tracked.shortId || tracked._id.slice(-6).toUpperCase()}
                        </span>
                        <span className="text-xs font-bold text-[var(--ink)]">
                          {tracked.subject || tr('Support Inquiry', 'সাপোর্ট মেসেজ')}
                        </span>
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${
                          (STATUS_META[tracked.status] || STATUS_META.open).cls
                        }`}
                      >
                        {lang === 'bn'
                          ? (STATUS_META[tracked.status] || STATUS_META.open).bn
                          : (STATUS_META[tracked.status] || STATUS_META.open).en}
                      </span>
                    </div>

                    <div className="rounded-xl border border-[var(--border-soft)] bg-[var(--surface)] p-3 text-sm text-[var(--ink)]">
                      <div className="text-[10.5px] font-bold uppercase text-[var(--subtle)]">
                        {tr('Your message', 'আপনার মেসেজ')} ·{' '}
                        {new Date(tracked.createdAt).toLocaleString()}
                      </div>
                      <p className="mt-1 whitespace-pre-line">{tracked.message}</p>
                    </div>

                    {trackedReplies.length > 0 ? (
                      <div className="space-y-2">
                        {trackedReplies.map((rep, i) => (
                          <div
                            key={`${rep.at}-${i}`}
                            className="flex items-start gap-2.5 rounded-xl border border-[#2AAD80]/30 bg-[#E6F4EF] p-3 text-xs dark:bg-[#0D2E24]/70"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#136656] dark:text-[#5CE0C1]" />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#0D4B3F] dark:text-[#5CE0C1]">
                                <span>{rep.senderName || 'Bechedaw Support'}</span>
                                <span className="text-[10px] opacity-80">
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
                      <p className="text-xs font-medium text-[var(--muted)]">
                        {tr(
                          'No reply yet — our moderation team will respond shortly.',
                          'এখনো উত্তর আসেনি — আমাদের টিম শিগগিরই উত্তর দেবে।',
                        )}
                      </p>
                    )}
                  </div>
                ) : (
                  !trackError && (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] py-10 text-center text-xs text-[var(--muted)]">
                      <LifeBuoy className="h-7 w-7 text-[var(--subtle)]" />
                      <p className="mt-2 max-w-xs">
                        {tr(
                          'Submitted a message as a guest or user? Check Admin replies right here anytime.',
                          'গেস্ট বা ইউজার হিসেবে পাঠানো মেসেজের উত্তর যেকোনো সময় এখানেই দেখুন।',
                        )}
                      </p>
                    </div>
                  )
                )}
              </motion.div>
            ) : sentTicket ? (
              <motion.div
                key="sent-state"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-1 flex-col items-center justify-center py-8 text-center"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-text)]">
                  <CheckCircle2 className="h-8 w-8" />
                </span>
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-3 py-1 font-mono text-xs font-extrabold text-[var(--brand-text)]">
                  {tr('Ticket', 'টিকেট')} #{sentTicket.id}
                </div>
                <h2 className="font-display mt-3 text-2xl font-extrabold text-[var(--ink)]">
                  {tr('Delivered to Admin Inbox!', 'অ্যাডমিন ইনবক্সে পৌঁছেছে!')}
                </h2>
                <p className="mt-2 max-w-sm text-sm text-[var(--muted)]">
                  {tr(
                    'Save your Ticket ID to track replies here anytime. Replies will also be emailed to you.',
                    'যেকোনো সময় এখানে উত্তর দেখতে আপনার টিকেট আইডি রাখুন। ইমেইলেও উত্তর যাবে।',
                  )}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  <Button
                    size="md"
                    onClick={() => {
                      setTab('track');
                      void runTrackLookup(sentTicket.id, sentTicket.email);
                    }}
                  >
                    <Search className="h-4 w-4" />
                    {tr(`Track #${sentTicket.id}`, `#${sentTicket.id} ট্র্যাক করুন`)}
                  </Button>
                  <Button size="md" variant="secondary" onClick={() => setSentTicket(null)}>
                    {tr('Send another', 'আরেকটি পাঠান')}
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="form-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleSubmit}
                className="flex flex-1 flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-[var(--ink)] sm:text-2xl">
                      {tr('Send a direct message', 'সরাসরি মেসেজ পাঠান')}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {tr(
                        'Pick a topic so we route your inquiry to the right team immediately.',
                        'বিষয় বেছে নিলে আপনার মেসেজ দ্রুত সঠিক টিমে পৌঁছে যাবে।',
                      )}
                    </p>
                  </div>

                  {/* Interactive Topic Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {TOPICS.map((item) => {
                      const active = topic === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTopic(item.id)}
                          className={`cursor-pointer rounded-full border px-3 py-1 text-[11px] font-bold transition-all ${
                            active
                              ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--brand-ink)] shadow-xs'
                              : 'border-[var(--border)] bg-[var(--band)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--ink)]'
                          }`}
                        >
                          {lang === 'bn' ? item.bn : item.en}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                        {tr('Your Name *', 'আপনার নাম *')}
                      </label>
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={tr('e.g., Tanvir Ahmed', 'যেমন: তানভীর আহমেদ')}
                        className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                        {tr('Email Address *', 'ইমেইল ঠিকানা *')}
                      </label>
                      <input
                        type="email"
                        required
                        suppressHydrationWarning
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      {tr('Subject', 'বিষয়')}
                    </label>
                    <input
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder={tr(
                        'Order ID, store name, or quick summary...',
                        'অর্ডার আইডি, স্টোরের নাম বা সংক্ষিপ্ত বিষয়...',
                      )}
                      className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      {tr('Message *', 'মেসেজ *')}
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={tr(
                        'Tell us how we can help — include order IDs if relevant...',
                        'আপনার প্রশ্ন বা সমস্যা বিস্তারিত লিখুন...',
                      )}
                      className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-3">
                  <span className="text-[11px] text-[var(--muted)]">
                    {tr('We never share your email publicly.', 'আপনার ইমেইল কখনো প্রকাশ করা হয় না।')}
                  </span>
                  <Button size="lg" type="submit" disabled={submitting} className="px-7">
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> {tr('Sending...', 'পাঠানো হচ্ছে...')}
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" /> {tr('Send Message', 'মেসেজ পাঠান')}
                      </>
                    )}
                  </Button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
