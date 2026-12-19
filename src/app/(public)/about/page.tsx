'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, CreditCard, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function AboutPage() {
  const { tr } = useLanguage();
  const PILLARS = [
    {
      icon: <BadgeCheck className="h-5 w-5 text-[var(--brand-text)]" />,
      title: tr('Verified Sellers', 'ভেরিফায়েড সেলার'),
      desc: tr(
        'Every seller submits business details & NID documentation for admin approval.',
        'প্রতিটি সেলার ব্যবসার তথ্য ও এনআইডি যাচাই করে অ্যাডমিন অনুমোদন নেয়।',
      ),
    },
    {
      icon: <ShieldCheck className="h-5 w-5 text-[var(--brand-text)]" />,
      title: tr('Moderated Inventory', 'মডারেটেড লিস্টিং'),
      desc: tr(
        'Listings go through moderation before appearing in public search results.',
        'পাবলিক সার্চে আসার আগে প্রতিটি লিস্টিং মডারেট করা হয়।',
      ),
    },
    {
      icon: <CreditCard className="h-5 w-5 text-[var(--brand-text)]" />,
      title: tr('Protected Checkout', 'সুরক্ষিত পেমেন্ট'),
      desc: tr(
        'Stripe and SSLCommerz payments verified strictly on our backend servers.',
        'Stripe ও SSLCommerz পেমেন্ট সরাসরি সার্ভার-সাইডে যাচাই হয়।',
      ),
    },
    {
      icon: <Sparkles className="h-5 w-5 text-[var(--brand-text)]" />,
      title: tr('AI Discovery', 'এআই শপিং সহায়ক'),
      desc: tr(
        'Bechedaw Assistant recommends real live items tailored to budget and location.',
        'বাজেট ও এলাকা অনুযায়ী লাইভ আসল পণ্য খুঁজে দেয় Bechedaw অ্যাসিস্ট্যান্ট।',
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 lg:flex lg:h-[calc(100vh-74px)] lg:flex-col lg:justify-center lg:overflow-hidden lg:px-8 lg:py-5">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="max-w-3xl"
      >
        <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--brand-text)]">
          <span className="h-[7px] w-[7px] rounded-full bg-[var(--honey)] shadow-[0_0_0_3px_var(--honey-soft)]" />
          {tr('About Bechedaw.com', 'Bechedaw.com সম্পর্কে')}
        </div>
        <h1 className="font-display mt-2 text-3xl font-extrabold leading-tight tracking-tight text-[var(--ink)] sm:text-4xl">
          {tr(
            'Rebuilding trust in community second-hand commerce.',
            'পুরোনো পণ্যের কেনাবেচায় ফিরিয়ে আনছি পূর্ণ আস্থা।',
          )}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]">
          {tr(
            'Buying and selling pre-owned products on informal social media groups leaves both buyers and sellers exposed to fake accounts, unverified conditions, and risky manual transfers. Bechedaw.com replaces that chaos with verified seller onboarding, admin-moderated listings, server-verified online checkout, and honest post-delivery reviews.',
            'সোশ্যাল মিডিয়া গ্রুপে পুরোনো পণ্য কেনাবেচায় ভুয়া অ্যাকাউন্ট, অযাচাইকৃত অবস্থা ও ঝুঁকিপূর্ণ লেনদেনের ভয় থাকে। Bechedaw.com তার বদলে নিয়ে এসেছে ভেরিফায়েড সেলার, অ্যাডমিন-মডারেটেড লিস্টিং, নিরাপদ অনলাইন পেমেন্ট এবং আসল ডেলিভারি রিভিউ।',
          )}
        </p>
      </motion.div>

      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-8 lg:grid-cols-4">
        {PILLARS.map((item, idx) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.06 + idx * 0.05, ease: 'easeOut' }}
            whileHover={{ y: -3 }}
            className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-float)]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)]">
              {item.icon}
            </div>
            <h2 className="mt-3.5 text-[15px] font-extrabold text-[var(--ink)]">{item.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{item.desc}</p>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.22, ease: 'easeOut' }}
        className="mt-7 flex flex-col items-start justify-between gap-5 rounded-[24px] bg-[var(--cta-bg)] p-6 text-white sm:flex-row sm:items-center sm:p-8 lg:mt-8"
      >
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#5CE0C1]">
            <Users className="h-4 w-4" /> {tr('Built for Local Communities', 'স্থানীয় কমিউনিটির জন্য তৈরি')}
          </div>
          <h2 className="font-display mt-1.5 text-xl font-extrabold sm:text-2xl">
            {tr('Ready to explore verified listings?', 'ভেরিফায়েড লিস্টিং দেখতে প্রস্তুত?')}
          </h2>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/listings">
            <Button variant="honey" size="md">
              {tr('Browse Listings', 'লিস্টিং দেখুন')} <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/become-seller">
            <Button
              variant="secondary"
              size="md"
              className="border-white/25 bg-white/10 text-white hover:bg-white/20"
            >
              {tr('Start Selling', 'বিক্রি শুরু করুন')}
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
