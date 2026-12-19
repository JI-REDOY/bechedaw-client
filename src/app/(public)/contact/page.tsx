'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Clock, Copy, Loader2, Mail, MapPin, Phone, Send, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';

const TOPICS = [
  { id: 'order', en: 'Order Issue', bn: 'অর্ডার সমস্যা' },
  { id: 'seller', en: 'Seller Verification', bn: 'সেলার ভেরিফিকেশন' },
  { id: 'refund', en: 'Refund Request', bn: 'রিফান্ড অনুরোধ' },
  { id: 'general', en: 'General', bn: 'সাধারণ প্রশ্ন' },
];

export default function ContactPage() {
  const { user } = useAuth();
  const { lang, tr } = useLanguage();
  const [topic, setTopic] = useState('general');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentTicket, setSentTicket] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName((v) => v || user.name || '');
      setEmail((v) => v || user.email || '');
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
      const res = await apiFetch<{
        success: boolean;
        data: { ticketId: string; shortId: string };
      }>('/support/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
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
      setSentTicket(shortId);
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

  return (
    <div className="mx-auto max-w-[1220px] px-4 py-6 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:items-center lg:overflow-hidden lg:px-8 lg:py-4">
      {/* Unified Architectural Split Concierge Card (matches Home V8 showcase!) */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: 'easeOut' }}
        className="grid w-full grid-cols-1 overflow-hidden rounded-[26px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-frame)] lg:h-[min(610px,calc(100vh-118px))] lg:grid-cols-[0.86fr_1.14fr]"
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
                'Need help with seller NID verification, an order dispute, or a refund check? Tap any row below to copy directly.',
                'সেলার এনআইডি যাচাই, অর্ডার সমস্যা বা রিফান্ড সহায়তার জন্য সরাসরি নিচে যোগাযোগ করুন।',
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
                    className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3 transition-all hover:border-[#32C2A2]/45 hover:bg-white/[0.11] cursor-pointer"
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

        {/* RIGHT: Clean Message Studio with Interactive Topic Pills */}
        <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-9">
          <AnimatePresence mode="wait">
            {sentTicket ? (
              <motion.div
                key="sent-state"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-10 text-center"
              >
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--brand-soft)] text-[var(--brand-text)]">
                  <CheckCircle2 className="h-8 w-8" />
                </span>
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/25 bg-[var(--brand-soft)] px-3 py-1 font-mono text-xs font-extrabold text-[var(--brand-text)]">
                  {tr('Ticket', 'টিকেট')} #{sentTicket}
                </div>
                <h2 className="font-display mt-3 text-2xl font-extrabold text-[var(--ink)]">
                  {tr('Delivered to Admin Inbox!', 'অ্যাডমিন ইনবক্সে পৌঁছেছে!')}
                </h2>
                <p className="mt-2 max-w-sm text-sm text-[var(--muted)]">
                  {tr(
                    'Your message is saved and our moderation team has been notified in real time. Replies will arrive at your email.',
                    'আপনার মেসেজ সংরক্ষিত হয়েছে এবং অ্যাডমিন টিমকে তাৎক্ষণিক নোটিফিকেশন পাঠানো হয়েছে। ইমেইলে উত্তর পাবেন।',
                  )}
                </p>
                <Button size="md" variant="secondary" className="mt-6" onClick={() => setSentTicket(null)}>
                  {tr('Send another message', 'আরেকটি মেসেজ পাঠান')}
                </Button>
              </motion.div>
            ) : (
              <motion.form
                key="form-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onSubmit={handleSubmit}
                className="flex h-full flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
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
                          className={`rounded-full border px-3 py-1 text-[11px] font-bold transition-all cursor-pointer ${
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
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={tr(
                        'Tell us how we can help — include screenshots or order IDs if relevant...',
                        'আপনার প্রশ্ন বা সমস্যা বিস্তারিত লিখুন...',
                      )}
                      className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-soft)] pt-4">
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
