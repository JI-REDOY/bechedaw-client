'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, BadgeCheck, Bot, Lock, Star } from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LanguageToggle } from '@/components/shared/LanguageToggle';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface AuthShellProps {
  mode: 'login' | 'register';
  children: React.ReactNode;
}

const SHOWCASE_TILES = {
  main: {
    title: 'iPhone 13 (128GB)',
    locationEn: 'Dhanmondi, Dhaka',
    locationBn: 'ধানমন্ডি, ঢাকা',
    priceEn: '৳29,000',
    priceBn: '৳২৯,০০০',
    image: 'https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=700&q=80',
  },
  top: {
    title: 'Sony A6400 Kit',
    locationEn: 'Banani',
    locationBn: 'বনানী',
    priceEn: '৳58,500',
    priceBn: '৳৫৮,৫০০',
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500&q=80',
  },
  bottom: {
    title: 'Teak Study Desk',
    locationEn: 'Uttara',
    locationBn: 'উত্তরা',
    priceEn: '৳14,500',
    priceBn: '৳১৪,৫০০',
    image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=500&q=80',
  },
};

export function AuthShell({ mode, children }: AuthShellProps) {
  const { lang, tr } = useLanguage();
  const isLogin = mode === 'login';

  return (
    <div className="hero-bg relative min-h-screen w-full p-2.5 sm:p-4 lg:h-screen lg:overflow-hidden lg:p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto grid h-full w-full max-w-[1320px] grid-cols-1 overflow-hidden rounded-[26px] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-frame)] lg:grid-cols-12"
      >
        {/* Left Editorial Forest Panel (matches Home Hero bento) */}
        <div className="panel-forest relative hidden flex-col justify-between overflow-hidden p-7 text-white lg:col-span-6 lg:flex xl:p-9">
          {/* Subtle decorative glows */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#32C2A2]/14 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#F2B142]/12 blur-3xl" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between">
            <BrandLogo variant="dark" size="md" href="/" />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-[#D5E6E1] transition hover:bg-white/15 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {tr('Back to Home', 'হোমে ফিরুন')}
            </Link>
          </div>

          {/* Center Editorial Copy + Photo Bento */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-center gap-4 py-3">
            <div className="shrink-0">
              <div className="inline-flex items-center gap-2 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-[#F6CA70]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                {isLogin
                  ? tr('Verified Local Marketplace · Bangladesh', 'ভেরিফায়েড লোকাল মার্কেটপ্লেস · বাংলাদেশ')
                  : tr('Trusted Pre-Owned Community', 'বিশ্বস্ত পুরোনো পণ্যের কমিউনিটি')}
              </div>

              <h2 className="font-display mt-2 text-[clamp(26px,2.5vw,36px)] font-extrabold leading-[1.08] tracking-[-0.03em] text-white">
                {isLogin ? (
                  <>
                    {tr('Welcome back to', 'স্বাগতম আপনার বিশ্বস্ত')}{' '}
                    <span className="text-[#5CE0C1] underline decoration-[#F2B142] decoration-[3.5px] underline-offset-[5px]">
                      {tr('trusted trade.', 'মার্কেটপ্লেসে।')}
                    </span>
                  </>
                ) : (
                  <>
                    {tr('Buy smart. Sell with', 'নিরাপদে কিনুন, নিশ্চিন্তে')}{' '}
                    <span className="text-[#5CE0C1] underline decoration-[#F2B142] decoration-[3.5px] underline-offset-[5px]">
                      {tr('confidence.', 'বিক্রি করুন।')}
                    </span>
                  </>
                )}
              </h2>

              <p className="mt-2 max-w-[460px] text-[13px] leading-relaxed text-[#A9C4BC]">
                {isLogin
                  ? tr(
                      'Track protected orders, reply to verified buyers & sellers, and manage your listings from one clean dashboard.',
                      'সুরক্ষিত অর্ডার ট্র্যাক করুন, ভেরিফায়েড ক্রেতা-বিক্রেতার সাথে চ্যাট করুন এবং এক জায়গায় সব লিস্টিং সামলান।',
                    )
                  : tr(
                      'Every seller is admin-reviewed, listings are moderated, and online payments are verified server-side.',
                      'প্রতিটি সেলার অ্যাডমিন দ্বারা যাচাইকৃত, লিস্টিং মডারেটেড এবং অনলাইন পেমেন্ট সার্ভার-সাইডে সুরক্ষিত।',
                    )}
              </p>
            </div>

            {/* Home-matched Mini Bento Collage (explicit heights + absolute imgs so zero overflow) */}
            <div className="relative h-[clamp(230px,36vh,330px)] w-full shrink-0">
              <div className="grid h-full w-full grid-cols-12 gap-3">
                {/* Main Tall Card */}
                <div className="relative col-span-7 h-full min-h-0 overflow-hidden rounded-[20px] border border-white/15 bg-[#0A1F1B]">
                  <img
                    src={SHOWCASE_TILES.main.image}
                    alt={SHOWCASE_TILES.main.title}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                  <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold text-[#102521] shadow-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
                    {tr('Verified · Like New', 'ভেরিফায়েড · প্রায় নতুন')}
                  </div>
                  <div className="absolute inset-x-3.5 bottom-3 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-extrabold text-white">
                        {SHOWCASE_TILES.main.title}
                      </div>
                      <div className="text-[11px] text-white/80">
                        {lang === 'bn' ? SHOWCASE_TILES.main.locationBn : SHOWCASE_TILES.main.locationEn}
                      </div>
                    </div>
                    <span className="font-price shrink-0 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                      {lang === 'bn' ? SHOWCASE_TILES.main.priceBn : SHOWCASE_TILES.main.priceEn}
                    </span>
                  </div>
                </div>

                {/* Right 2 Stacked Cards */}
                <div className="col-span-5 grid h-full min-h-0 grid-rows-2 gap-3">
                  <div className="relative h-full min-h-0 overflow-hidden rounded-[18px] border border-white/15 bg-[#0A1F1B]">
                    <img
                      src={SHOWCASE_TILES.top.image}
                      alt={SHOWCASE_TILES.top.title}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-1">
                      <div className="min-w-0">
                        <div className="truncate text-[11.5px] font-bold text-white">
                          {SHOWCASE_TILES.top.title}
                        </div>
                        <div className="text-[9.5px] text-white/75">
                          {lang === 'bn' ? SHOWCASE_TILES.top.locationBn : SHOWCASE_TILES.top.locationEn}
                        </div>
                      </div>
                      <span className="font-price shrink-0 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                        {lang === 'bn' ? SHOWCASE_TILES.top.priceBn : SHOWCASE_TILES.top.priceEn}
                      </span>
                    </div>
                  </div>

                  <div className="relative h-full min-h-0 overflow-hidden rounded-[18px] border border-white/15 bg-[#0A1F1B]">
                    <img
                      src={SHOWCASE_TILES.bottom.image}
                      alt={SHOWCASE_TILES.bottom.title}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-1">
                      <div className="min-w-0">
                        <div className="truncate text-[11.5px] font-bold text-white">
                          {SHOWCASE_TILES.bottom.title}
                        </div>
                        <div className="text-[9.5px] text-white/75">
                          {lang === 'bn' ? SHOWCASE_TILES.bottom.locationBn : SHOWCASE_TILES.bottom.locationEn}
                        </div>
                      </div>
                      <span className="font-price shrink-0 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                        {lang === 'bn' ? SHOWCASE_TILES.bottom.priceBn : SHOWCASE_TILES.bottom.priceEn}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Floating Trust Badge matching Home Hero */}
              <div className="absolute bottom-14 left-3 z-20 flex items-center gap-2 rounded-2xl border border-[#DFEAE5]/80 bg-white px-3 py-1.5 text-[#102521] shadow-[0_14px_34px_rgba(0,0,0,0.28)]">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#FFF5E0] text-[#D89216]">
                  <Star className="h-3.5 w-3.5 fill-[#F2B142] text-[#F2B142]" />
                </div>
                <div className="leading-tight">
                  <div className="font-price text-[11.5px] font-extrabold">
                    {tr('4.9 / 5 Trust Score', '৪.৯ / ৫ ট্রাস্ট স্কোর')}
                  </div>
                  <div className="text-[9.5px] font-medium text-[#5A6D67]">
                    {tr('Delivered order reviews only', 'ডেলিভার্ড অর্ডার রিভিউ ভিত্তিক')}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Trust Pills */}
          <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-2 pt-1">
            {[
              { icon: BadgeCheck, en: 'Admin-Reviewed Sellers', bn: 'ভেরিফায়েড সেলার' },
              { icon: Lock, en: 'In-App Stripe Checkout', bn: 'নিরাপদ Stripe পেমেন্ট' },
              { icon: Bot, en: 'AI Shopping Assistant', bn: 'AI শপিং অ্যাসিস্ট্যান্ট' },
            ].map(({ icon: Icon, en, bn }) => (
              <span
                key={en}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-3 py-1.5 text-[11px] font-semibold text-[#D5E6E1]"
              >
                <Icon className="h-3.5 w-3.5 text-[#5CE0C1]" />
                {tr(en, bn)}
              </span>
            ))}
          </div>
        </div>

        {/* Right Clean Form Panel */}
        <div className="flex min-h-0 flex-col bg-[var(--surface)] px-5 py-4 sm:px-8 sm:py-5 lg:col-span-6 lg:overflow-y-auto lg:px-10 lg:py-5 thin-scroll">
          {/* Top Utility Header */}
          <div className="flex shrink-0 items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 lg:hidden">
              <BrandLogo size="sm" href="/" />
            </div>
            <Link
              href="/"
              className="hidden items-center gap-1 text-xs font-semibold text-[var(--muted)] transition hover:text-[var(--brand-text)] lg:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {tr('Home', 'হোম')}
            </Link>
            <div className="flex items-center gap-2">
              <LanguageToggle compact />
              <ThemeToggle className="h-8 w-8" />
            </div>
          </div>

          {/* Center Form Area */}
          <div className="mx-auto my-auto flex w-full max-w-[430px] flex-col py-3 lg:py-2">
            {/* Animated Segmented Sign In / Sign Up Switch */}
            <div className="mx-auto mb-4 grid w-full max-w-[290px] grid-cols-2 rounded-full border border-[var(--border)] bg-[var(--band)] p-1">
              <Link
                href="/login"
                className={`relative rounded-full py-1.5 text-center text-xs font-bold transition ${
                  isLogin ? 'text-[var(--brand-ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {isLogin && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[var(--brand)] shadow-sm"
                  />
                )}
                <span className="relative z-10">{tr('Sign In', 'সাইন ইন')}</span>
              </Link>
              <Link
                href="/register"
                className={`relative rounded-full py-1.5 text-center text-xs font-bold transition ${
                  !isLogin ? 'text-[var(--brand-ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {!isLogin && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[var(--brand)] shadow-sm"
                  />
                )}
                <span className="relative z-10">{tr('Create Account', 'অ্যাকাউন্ট খুলুন')}</span>
              </Link>
            </div>

            {children}
          </div>

          {/* Subtle Legal Footer Strip */}
          <div className="shrink-0 pt-1 text-center text-[11px] text-[var(--subtle)]">
            {tr('By continuing, you agree to Bechedaw.com', 'এগিয়ে যাওয়ার মাধ্যমে আপনি Bechedaw.com-এর')}{' '}
            <Link href="/terms" className="font-semibold text-[var(--muted)] underline hover:text-[var(--brand-text)]">
              {tr('Terms & Privacy', 'শর্তাবলী ও গোপনীয়তা')}
            </Link>
            {lang === 'bn' ? ' মেনে নিচ্ছেন।' : '.'}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
