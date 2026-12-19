'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function ContactPage() {
  const { tr } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error(tr('Please fill in all required fields.', 'অনুগ্রহ করে প্রয়োজনীয় সব ঘর পূরণ করুন।'));
      return;
    }
    toast.success(
      tr(
        'Message received! Our marketplace support team will reply within 24 hours.',
        'আপনার মেসেজ পেয়েছি! ২৪ ঘণ্টার মধ্যে আমাদের সাপোর্ট টিম উত্তর দেবে।',
      ),
    );
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:items-center lg:overflow-hidden lg:px-8 lg:py-5">
      <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          className="lg:col-span-5"
        >
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
            <span className="h-[7px] w-[7px] rounded-full bg-[var(--honey)] shadow-[0_0_0_3px_var(--honey-soft)]" />
            {tr('Contact & Support', 'যোগাযোগ ও সাপোর্ট')}
          </div>
          <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[var(--ink)]">
            {tr('How can we help you?', 'আমরা কীভাবে সাহায্য করতে পারি?')}
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">
            {tr(
              'Questions about seller verification, order disputes, refunds, or listing moderation? Reach out to the Bechedaw.com moderation team directly.',
              'সেলার ভেরিফিকেশন, অর্ডার সমস্যা, রিফান্ড বা লিস্টিং অনুমোদন নিয়ে কোনো প্রশ্ন? সরাসরি Bechedaw.com টিমের সাথে যোগাযোগ করুন।',
            )}
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {[
              {
                icon: <MapPin className="h-4 w-4 text-[var(--brand-text)]" />,
                label: tr('Office', 'অফিস'),
                val: tr('Road 11, Banani, Dhaka, Bangladesh', 'রোড ১১, বনানী, ঢাকা, বাংলাদেশ'),
              },
              {
                icon: <Mail className="h-4 w-4 text-[var(--brand-text)]" />,
                label: tr('Email', 'ইমেইল'),
                val: 'support@bechedaw.com',
              },
              {
                icon: <Phone className="h-4 w-4 text-[var(--brand-text)]" />,
                label: tr('Hotline', 'হটলাইন'),
                val: '+880 9612-004820',
              },
              {
                icon: <Clock className="h-4 w-4 text-[var(--brand-text)]" />,
                label: tr('Support Hours', 'সাপোর্ট সময়'),
                val: tr('Sat–Thu, 9:00 AM – 8:00 PM BST', 'শনি–বৃহস্পতি, সকাল ৯:০০ – রাত ৮:০০'),
              },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center gap-3 rounded-[18px] border border-[var(--border-soft)] bg-[var(--surface)] p-3.5 shadow-[var(--shadow-card)] transition-transform hover:translate-x-0.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)]">
                  {row.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[var(--muted)]">{row.label}</div>
                  <div className="truncate text-sm font-bold text-[var(--ink)]">{row.val}</div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.05, ease: 'easeOut' }}
          className="lg:col-span-7"
        >
          <form
            onSubmit={handleSubmit}
            className="space-y-3.5 rounded-[26px] border border-[var(--border-soft)] bg-[var(--surface)] p-6 shadow-[var(--shadow-float)] sm:p-7"
          >
            <h2 className="font-display text-xl font-extrabold text-[var(--ink)]">
              {tr('Send us a message', 'আমাদের মেসেজ পাঠান')}
            </h2>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Your Name *', 'আপনার নাম *')}
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--muted)]">
                  {tr('Email Address *', 'ইমেইল ঠিকানা *')}
                </label>
                <input
                  type="email"
                  required
                  suppressHydrationWarning
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-[var(--muted)]">
                {tr('Subject', 'বিষয়')}
              </label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={tr(
                  'Order inquiry, Seller approval, Feedback...',
                  'অর্ডার সহায়তা, সেলার অনুমোদন, মতামত...',
                )}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-[var(--muted)]">
                {tr('Message *', 'মেসেজ *')}
              </label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={tr('Describe your question or issue...', 'আপনার প্রশ্ন বা সমস্যা লিখুন...')}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>
            <Button size="md" type="submit" className="px-6">
              <Send className="h-4 w-4" /> {tr('Send Message', 'মেসেজ পাঠান')}
            </Button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
