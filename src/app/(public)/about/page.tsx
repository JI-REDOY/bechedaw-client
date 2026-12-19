'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  FileCheck2,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits } from '@/lib/i18n';

export default function AboutPage() {
  const { lang, tr } = useLanguage();
  const num = (v: string) => (lang === 'bn' ? toBanglaDigits(v) : v);

  const PILLARS = [
    {
      num: '01',
      icon: <BadgeCheck className="h-4.5 w-4.5 text-[var(--brand-text)]" />,
      title: tr('Verified Sellers', 'ভেরিফায়েড সেলার'),
      desc: tr(
        'Every seller submits business details & NID for admin approval.',
        'প্রতিটি সেলার ব্যবসার তথ্য ও এনআইডি যাচাই করে অনুমোদন নেয়।',
      ),
    },
    {
      num: '02',
      icon: <ShieldCheck className="h-4.5 w-4.5 text-[var(--brand-text)]" />,
      title: tr('Moderated Inventory', 'মডারেটেড লিস্টিং'),
      desc: tr(
        'Listings pass quality moderation before appearing in public search.',
        'পাবলিক সার্চে আসার আগে প্রতিটি পণ্যের মান যাচাই করা হয়।',
      ),
    },
    {
      num: '03',
      icon: <CreditCard className="h-4.5 w-4.5 text-[var(--brand-text)]" />,
      title: tr('Protected Checkout', 'সুরক্ষিত পেমেন্ট'),
      desc: tr(
        'Stripe & SSLCommerz totals verified strictly on the server.',
        'Stripe ও SSLCommerz পেমেন্ট সরাসরি সার্ভার-সাইডে যাচাই হয়।',
      ),
    },
    {
      num: '04',
      icon: <Sparkles className="h-4.5 w-4.5 text-[var(--brand-text)]" />,
      title: tr('AI Discovery', 'এআই শপিং সহায়ক'),
      desc: tr(
        'Gemini assistant recommends only real, live marketplace items.',
        'Gemini অ্যাসিস্ট্যান্ট শুধু লাইভ আসল পণ্যই খুঁজে দেখায়।',
      ),
    },
  ];

  const SAFEGUARDS = [
    {
      step: '01',
      icon: <BadgeCheck className="h-4 w-4 text-[#5CE0C1]" />,
      title: tr('Manual Seller Verification', 'ম্যানুয়াল সেলার যাচাই'),
      sub: tr('NID document audited before listing rights unlock.', 'লিস্টিং অনুমতির আগে এনআইডি ডকুমেন্ট পরীক্ষা।'),
    },
    {
      step: '02',
      icon: <FileCheck2 className="h-4 w-4 text-[#5CE0C1]" />,
      title: tr('Server-Verified Invoices', 'সার্ভার-যাচাইকৃত রসিদ'),
      sub: tr('Downloadable PDF receipt attached to every paid order.', 'প্রতিটি পেইড অর্ডারের সাথে ডাউনলোডযোগ্য PDF রসিদ।'),
    },
    {
      step: '03',
      icon: <Star className="h-4 w-4 text-[#F6CA70]" />,
      title: tr('One Review Per Delivery', 'প্রতি ডেলিভারিতে ১টি রিভিউ'),
      sub: tr('Zero spam — ratings unlock strictly after handover.', 'ভুয়া রেটিং নয় — পণ্য পাওয়ার পরই রিভিউ দেওয়া যায়।'),
    },
  ];

  const STATS = [
    { val: `${num('100')}%`, label: tr('NID-checked sellers', 'এনআইডি-যাচাইকৃত সেলার') },
    { val: num('2'), label: tr('Payment gateways', 'পেমেন্ট গেটওয়ে') },
    { val: num('1:1'), label: tr('Verified reviews', 'আসল ডেলিভারি রিভিউ') },
    { val: 'AI', label: tr('Live deal matching', 'লাইভ ডিল ম্যাচিং') },
  ];

  return (
    <div className="mx-auto max-w-[1260px] px-4 py-6 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:flex-col lg:justify-between lg:gap-4 lg:overflow-hidden lg:px-8 lg:py-4">
      {/* TOP ARCHITECTURAL SPLIT: Manifesto Card + Forest Trust Spotlight */}
      <div className="grid grid-cols-1 gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: 'easeOut' }}
          className="hero-bg flex flex-col justify-between rounded-[24px] border border-[var(--border-soft)] p-6 shadow-[var(--shadow-card)] sm:p-8 lg:col-span-7"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--brand)]/18 bg-[var(--brand-soft)]/70 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
              <span className="h-[7px] w-[7px] rounded-full bg-[var(--honey)]" />
              {tr('About Bechedaw.com', 'Bechedaw.com সম্পর্কে')}
            </div>

            <h1 className="font-display mt-4 text-3xl font-extrabold leading-[1.12] tracking-[-0.03em] text-[var(--ink)] sm:text-[42px]">
              {tr('Rebuilding trust in ', 'পুরোনো পণ্যের কেনাবেচায় ')}
              <span className="text-[var(--brand-text)] underline decoration-[var(--honey)] decoration-[4px] underline-offset-[6px]">
                {tr('community commerce.', 'পূর্ণ আস্থা ও নিরাপত্তা।')}
              </span>
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
              {tr(
                'Informal social media groups expose buyers and sellers to fake profiles, hidden defects, and risky transfers. Bechedaw.com replaces that chaos with verified seller onboarding, moderated listings, protected online checkout, and honest post-delivery reviews.',
                'সোশ্যাল মিডিয়া গ্রুপে পুরোনো পণ্য কেনাবেচায় ভুয়া অ্যাকাউন্ট, অযাচাইকৃত অবস্থা ও ঝুঁকিপূর্ণ লেনদেনের ভয় থাকে। Bechedaw.com তার বদলে নিয়ে এসেছে ভেরিফায়েড সেলার, অ্যাডমিন-মডারেটেড লিস্টিং, নিরাপদ অনলাইন পেমেন্ট এবং আসল ডেলিভারি রিভিউ।',
              )}
            </p>
          </div>

          {/* Crisp 4-Stat Editorial Ledger */}
          <div className="mt-6 grid grid-cols-2 gap-4 border-t border-[var(--border-soft)] pt-5 sm:grid-cols-4">
            {STATS.map((st) => (
              <div key={st.label}>
                <div className="font-price text-2xl font-extrabold text-[var(--ink)] sm:text-[28px]">
                  {st.val}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-[var(--muted)]">
                  {st.label}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right Deep Forest Safeguards Spotlight */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, delay: 0.05, ease: 'easeOut' }}
          className="panel-forest flex flex-col justify-between rounded-[24px] p-6 text-white shadow-[var(--shadow-card)] sm:p-7 lg:col-span-5"
        >
          <div>
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#F6CA70]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
              {tr('Trust Architecture', 'নিরাপত্তা কাঠামো')}
            </div>
            <h2 className="font-display mt-2 text-xl font-extrabold leading-tight sm:text-2xl">
              {tr('How we protect every single trade.', 'প্রতিটি লেনদেন আমরা যেভাবে সুরক্ষিত রাখি।')}
            </h2>

            <div className="mt-5 space-y-2.5">
              {SAFEGUARDS.map((item) => (
                <div
                  key={item.step}
                  className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10">
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[13px] font-bold text-white">
                      <span className="font-price text-[10.5px] text-[#5CE0C1]">
                        {num(item.step)}
                      </span>
                      <span className="truncate">{item.title}</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-[#A9C4BC]">{item.sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5 border-t border-white/10 pt-4">
            <Link href="/listings" className="flex-1">
              <Button variant="honey" size="md" className="w-full">
                {tr('Browse Listings', 'লিস্টিং দেখুন')} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/become-seller" className="flex-1">
              <Button
                variant="secondary"
                size="md"
                className="w-full border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                {tr('Start Selling', 'বিক্রি শুরু করুন')}
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>

      {/* BOTTOM 4-PILLAR BENTO STRIP */}
      <div className="mt-4 grid shrink-0 grid-cols-2 gap-3 lg:mt-0 lg:grid-cols-4 lg:gap-3.5">
        {PILLARS.map((item, idx) => (
          <motion.div
            key={item.num}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.1 + idx * 0.04, ease: 'easeOut' }}
            whileHover={{ y: -3 }}
            className="flex flex-col justify-between rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)] transition-shadow hover:border-[var(--brand)]/35 hover:shadow-[var(--shadow-float)] sm:p-5"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)]">
                {item.icon}
              </span>
              <span className="font-price text-xs font-extrabold text-[var(--subtle)]">
                {num(item.num)}
              </span>
            </div>
            <div className="mt-3">
              <h3 className="font-display text-[14px] font-extrabold text-[var(--ink)] sm:text-[15px]">
                {item.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--muted)] sm:text-xs">
                {item.desc}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
