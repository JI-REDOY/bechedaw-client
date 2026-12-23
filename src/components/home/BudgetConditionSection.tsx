'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Tag,
  Wallet,
} from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatBDTLocale, formatNumberLocale } from '@/lib/i18n';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Listing, ListingCondition } from '@/types';

interface BudgetPass {
  id: string;
  code: string;
  codeBn: string;
  amountEn: string;
  amountBn: string;
  suffixEn?: string;
  suffixBn?: string;
  subEn: string;
  subBn: string;
  href: string;
  premium?: boolean;
  match: (price: number) => boolean;
}

const BUDGET_PASSES: BudgetPass[] = [
  {
    id: 'under-5k',
    code: 'PASS · 01',
    codeBn: 'পাস · ০১',
    amountEn: '৳5k',
    amountBn: '৳৫হাজার',
    suffixEn: 'under',
    suffixBn: 'নিচে',
    subEn: 'Books, earbuds & daily picks',
    subBn: 'বই, ইয়ারবাড ও দৈনন্দিন পণ্য',
    href: '/listings?maxPrice=5000',
    match: (p) => p <= 5000,
  },
  {
    id: '5k-15k',
    code: 'PASS · 02',
    codeBn: 'পাস · ০২',
    amountEn: '৳5–15k',
    amountBn: '৳৫–১৫k',
    subEn: 'Watches, audio & study gear',
    subBn: 'ঘড়ি, অডিও ও পড়ার টেবিল',
    href: '/listings?minPrice=5000&maxPrice=15000',
    match: (p) => p >= 5000 && p <= 15000,
  },
  {
    id: '15k-30k',
    code: 'PASS · 03',
    codeBn: 'পাস · ০৩',
    amountEn: '৳15–30k',
    amountBn: '৳১৫–৩০k',
    subEn: 'Phones, cycles & monitors',
    subBn: 'ফোন, সাইকেল ও মনিটর',
    href: '/listings?minPrice=15000&maxPrice=30000',
    match: (p) => p >= 15000 && p <= 30000,
  },
  {
    id: 'over-30k',
    code: 'PREMIUM · 04',
    codeBn: 'প্রিমিয়াম · ০৪',
    amountEn: '৳30k+',
    amountBn: '৳৩০k+',
    subEn: 'Laptops, flagships & consoles',
    subBn: 'ল্যাপটপ, ফ্ল্যাগশিপ ও কনসোল',
    href: '/listings?minPrice=30000',
    premium: true,
    match: (p) => p >= 30000,
  },
];

interface GradeMeta {
  key: ListingCondition;
  stamp: string;
  stampBn: string;
  segments: number;
  gold?: boolean;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
}

const GRADES: GradeMeta[] = [
  {
    key: 'new',
    stamp: '10',
    stampBn: '১০',
    segments: 5,
    titleEn: 'New',
    titleBn: 'নতুন',
    descEn: 'Unused or sealed with original box & parts.',
    descBn: 'অব্যবহৃত বা সিলড, অরিজিনাল বক্সসহ।',
  },
  {
    key: 'like-new',
    stamp: '9.0',
    stampBn: '৯.০',
    segments: 5,
    titleEn: 'Like New',
    titleBn: 'নতুনের মতো',
    descEn: 'Barely used, clean finish, zero functional flaws.',
    descBn: 'খুব কম ব্যবহৃত, দেখতে নতুনের মতো ও ত্রুটিমুক্ত।',
  },
  {
    key: 'refurbished',
    stamp: '8.5',
    stampBn: '৮.৫',
    segments: 4,
    gold: true,
    titleEn: 'Refurbished',
    titleBn: 'রিফার্বিশড',
    descEn: 'Tested, serviced & restored for daily use.',
    descBn: 'টেস্ট ও সার্ভিসিং করা, নিয়মিত ব্যবহারের উপযোগী।',
  },
  {
    key: 'used',
    stamp: '7.0',
    stampBn: '৭.০',
    segments: 3,
    titleEn: 'Used',
    titleBn: 'ব্যবহৃত',
    descEn: 'Honest wear at the lowest local price.',
    descBn: 'স্বাভাবিক ব্যবহারের চিহ্নসহ সবচেয়ে কম দামে।',
  },
];

const SAGE_PASS_BG =
  'bg-[repeating-linear-gradient(-45deg,transparent_0_10px,rgba(13,75,63,0.03)_10px_11px),linear-gradient(135deg,#F2FAF6_0%,#D6EDE3_100%)] dark:bg-[repeating-linear-gradient(-45deg,transparent_0_10px,rgba(255,255,255,0.03)_10px_11px),linear-gradient(135deg,#18352D_0%,#112620_100%)]';

const GOLD_PASS_BG =
  'bg-[repeating-linear-gradient(-45deg,transparent_0_10px,rgba(122,79,4,0.03)_10px_11px),linear-gradient(135deg,#FFFCF2_0%,#F9EAC4_100%)] dark:bg-[repeating-linear-gradient(-45deg,transparent_0_10px,rgba(242,177,66,0.04)_10px_11px),linear-gradient(135deg,#2E2412_0%,#221A0C_100%)]';

export function BudgetConditionSection({
  listings,
  loading,
}: {
  listings: Listing[];
  loading: boolean;
}) {
  const { lang, tr } = useLanguage();

  const { passStats, condCounts, under2kCount } = useMemo(() => {
    const stats = BUDGET_PASSES.map((pass) => {
      const matched = listings.filter((item) => pass.match(item.price));
      const thumbs = matched
        .map((item) => item.images?.[0])
        .filter((src): src is string => Boolean(src))
        .slice(0, 2);
      const minPrice =
        matched.length > 0 ? Math.min(...matched.map((item) => item.price)) : null;
      return { ...pass, count: matched.length, thumbs, minPrice };
    });

    const cCounts: Record<ListingCondition, number> = {
      new: 0,
      'like-new': 0,
      refurbished: 0,
      used: 0,
    };
    let u2k = 0;
    for (const item of listings) {
      if (item.condition in cCounts) {
        cCounts[item.condition] += 1;
      }
      if (item.price <= 2000) u2k += 1;
    }

    return { passStats: stats, condCounts: cCounts, under2kCount: u2k };
  }, [listings]);

  return (
    <section className="site-aura-surface relative bg-[#FAFDFB] py-10 dark:bg-[var(--band)] sm:py-12">
      <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
        {/* Unified Architectural Split Frame */}
        <div className="grid grid-cols-1 overflow-hidden rounded-[24px] border border-[#C6DBD1] bg-white shadow-[0_22px_48px_-24px_rgba(13,75,63,0.22)] dark:border-[#244239] dark:bg-[var(--surface)] lg:grid-cols-[1.12fr_0.88fr] lg:rounded-[28px]">
          {/* LEFT: Textured Budget Voucher Passes */}
          <div className="flex flex-col bg-white p-4 dark:bg-[var(--surface)] sm:p-7">
            <div className="mb-4 flex items-end justify-between gap-3 sm:mb-5">
              <div>
                <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#C2D9D0] bg-[#E6F2EE] px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#0D4B3F] dark:border-[#32C2A2]/25 dark:bg-[#19302A] dark:text-[#5CE0C1] sm:px-3 sm:py-1 sm:text-[10.5px]">
                  <Wallet className="h-3 w-3 text-[#136656] dark:text-[#5CE0C1]" />
                  {tr('Shop by Budget', 'বাজেট অনুযায়ী')}
                </div>
                <h2 className="font-display text-[21px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#102521] dark:text-[var(--ink)] sm:text-[28px]">
                  {lang === 'bn' ? (
                    'বাজেটের মধ্যে সেরা ডিল খুঁজুন'
                  ) : (
                    <>
                      Great finds for every{' '}
                      <span className="font-serif font-semibold italic text-[#136656] dark:text-[#46D2B2]">
                        budget
                      </span>
                    </>
                  )}
                </h2>
              </div>

              <Link
                href="/listings?sort=price_asc"
                className="hidden shrink-0 items-center gap-1 text-[12px] font-bold text-[#0D4B3F] transition hover:text-[#136656] dark:text-[#5CE0C1] sm:inline-flex"
              >
                {tr('Lowest first', 'কম দাম আগে')}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="grid flex-1 grid-cols-2 gap-2.5 sm:gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-[132px] rounded-[18px]" />
                ))}
              </div>
            ) : (
              <div className="grid flex-1 grid-cols-2 gap-2.5 sm:gap-3">
                {passStats.map((pass) => (
                  <Link
                    key={pass.id}
                    href={pass.href}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-[18px] border-[1.5px] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_26px_-16px_rgba(13,75,63,0.34)] sm:p-4 ${
                      pass.premium
                        ? `${GOLD_PASS_BG} border-[#E5CA8D] hover:border-[#D99B16] dark:border-[#6A4F1E] dark:hover:border-[#F2B142]`
                        : `${SAGE_PASS_BG} border-[#B2CFC3] hover:border-[#0D4B3F] dark:border-[#2C5549] dark:hover:border-[#32C2A2]`
                    }`}
                  >
                    {/* Top Row: Voucher Code + Mini Thumbnails + Arrow */}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[8.5px] font-extrabold tracking-[0.08em] sm:text-[9.5px] ${
                          pass.premium
                            ? 'text-[#7A4F04] dark:text-[#F5C76A]'
                            : 'text-[#0D4B3F]/68 dark:text-[#7FD5BC]'
                        }`}
                      >
                        {lang === 'bn' ? pass.codeBn : pass.code}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {pass.thumbs.length > 0 && (
                          <div className="hidden -space-x-2 sm:flex">
                            {pass.thumbs.map((src, idx) => (
                              <img
                                key={src}
                                src={src}
                                alt=""
                                aria-hidden="true"
                                loading="lazy"
                                className="h-6 w-6 rounded-full border-2 border-white bg-[#EEF3F0] object-cover shadow-xs dark:border-[#142722]"
                                style={{ zIndex: 2 - idx }}
                              />
                            ))}
                          </div>
                        )}
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D4B3F] text-white transition-all duration-200 group-hover:scale-105 group-hover:bg-[#F2B142] group-hover:text-[#352203] dark:bg-[#32C2A2] dark:text-[#06211B] dark:group-hover:bg-[#F2B142] sm:h-7 sm:w-7">
                          <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]" />
                        </span>
                      </div>
                    </div>

                    {/* Middle: Editorial Price Display */}
                    <div className="mt-2.5 sm:mt-3">
                      <div className="flex flex-wrap items-baseline gap-x-1.5">
                        <span
                          className={`font-price text-[19px] font-extrabold leading-[1.08] tracking-[-0.03em] tabular-nums sm:text-[26px] ${
                            pass.premium
                              ? 'text-[#3F2903] dark:text-[#F9D98C]'
                              : 'text-[#083B30] dark:text-[#EAFBF5]'
                          }`}
                        >
                          {lang === 'bn' ? pass.amountBn : pass.amountEn}
                        </span>
                        {(pass.suffixEn || pass.suffixBn) && (
                          <span
                            className={`font-serif text-[12px] font-semibold italic sm:text-[14px] ${
                              pass.premium
                                ? 'text-[#7A4F04] dark:text-[#F5C76A]'
                                : 'text-[#346155] dark:text-[#86C7B3]'
                            }`}
                          >
                            {lang === 'bn' ? pass.suffixBn : pass.suffixEn}
                          </span>
                        )}
                      </div>
                      <p
                        className={`mt-1 line-clamp-1 text-[10.5px] font-medium sm:text-[11.5px] ${
                          pass.premium
                            ? 'text-[#6A4C17] dark:text-[#D5BC84]'
                            : 'text-[#416358] dark:text-[#9CBAB0]'
                        }`}
                      >
                        {lang === 'bn' ? pass.subBn : pass.subEn}
                      </p>
                    </div>

                    {/* Bottom: Dashed Voucher Footer */}
                    <div
                      className={`mt-3 flex items-center justify-between gap-2 border-t-[1.5px] border-dashed pt-2 text-[9.5px] font-extrabold tabular-nums sm:pt-2.5 sm:text-[10.5px] ${
                        pass.premium
                          ? 'border-[#7A4F04]/25 text-[#5A3803] dark:border-[#F2B142]/28 dark:text-[#F5C76A]'
                          : 'border-[#0D4B3F]/22 text-[#0D4B3F] dark:border-[#5CE0C1]/25 dark:text-[#5CE0C1]'
                      }`}
                    >
                      <span>
                        {formatNumberLocale(pass.count, lang)}{' '}
                        {tr(pass.count === 1 ? 'live item' : 'live items', 'টি পণ্য')}
                      </span>
                      {pass.minPrice !== null && (
                        <span className="hidden opacity-80 sm:inline">
                          {tr('from', 'শুরু')} {formatBDTLocale(pass.minPrice, lang)}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Quick Dashed Jump Rail */}
            <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#E4EFEA] pt-3.5 dark:border-[var(--border-soft)]">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#657B73] dark:text-[var(--subtle)]">
                <Tag className="h-3 w-3 text-[#F2B142]" />
                {tr('Quick:', 'দ্রুত:')}
              </span>
              <Link
                href="/listings?maxPrice=2000"
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#96BFAF] bg-[#F5FBF8] px-3 py-1 text-[11px] font-bold text-[#0D4B3F] transition hover:border-solid hover:border-[#0D4B3F] hover:bg-[#E6F2EE] dark:border-[#37705E] dark:bg-[var(--surface-soft)] dark:text-[#5CE0C1]"
              >
                {tr('Under ৳2,000', '৳২,০০০ এর নিচে')}
                {!loading && under2kCount > 0 && (
                  <span className="font-price text-[10px] opacity-75">
                    · {formatNumberLocale(under2kCount, lang)}
                  </span>
                )}
              </Link>
              <Link
                href="/listings?sort=popular"
                className="inline-flex items-center rounded-full border border-dashed border-[#96BFAF] bg-[#F5FBF8] px-3 py-1 text-[11px] font-bold text-[#0D4B3F] transition hover:border-solid hover:border-[#0D4B3F] hover:bg-[#E6F2EE] dark:border-[#37705E] dark:bg-[var(--surface-soft)] dark:text-[#5CE0C1]"
              >
                {tr('Most Viewed', 'জনপ্রিয়')}
              </Link>
              <Link
                href="/listings?featured=true"
                className="inline-flex items-center gap-1 rounded-full border border-[#F2B142] bg-[#FFF5DD] px-3 py-1 text-[11px] font-extrabold text-[#543402] transition hover:bg-[#F2B142] dark:border-[#8C641B] dark:bg-[#33260F] dark:text-[#F6CA70]"
              >
                <Sparkles className="h-3 w-3" />
                {tr('Featured Only', 'ফিচার্ড পণ্য')}
              </Link>
            </div>
          </div>

          {/* RIGHT: Deep Forest Inspector's Grading Ledger */}
          <div className="relative flex flex-col overflow-hidden bg-[repeating-linear-gradient(-45deg,transparent_0_12px,rgba(255,255,255,0.022)_12px_13px),linear-gradient(155deg,#10382E_0%,#08201A_100%)] p-5 text-[#EEF5F2] sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -top-16 h-48 w-48 rounded-full bg-[#32C2A2]/14 blur-3xl"
            />

            <div className="relative z-10 mb-3 sm:mb-4">
              <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#F2B142]/30 bg-[#F2B142]/12 px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#F6CA70] sm:px-3 sm:py-1 sm:text-[10px]">
                <ShieldCheck className="h-3 w-3" />
                {tr("Inspector's Grading Ledger", 'কন্ডিশন গ্রেডিং')}
              </div>
              <h2 className="font-display text-[21px] font-extrabold leading-[1.12] tracking-[-0.03em] text-white sm:text-[27px]">
                {lang === 'bn' ? (
                  'কোন ব্যাজের মানে কী'
                ) : (
                  <>
                    Know every{' '}
                    <span className="font-serif font-semibold italic text-[#5CE0C1]">grade</span>
                  </>
                )}
              </h2>
            </div>

            <div className="relative z-10 flex flex-1 flex-col border-t border-white/12">
              {GRADES.map((grade) => {
                const count = condCounts[grade.key] ?? 0;
                return (
                  <Link
                    key={grade.key}
                    href={`/listings?condition=${grade.key}`}
                    className="group flex items-center gap-3 border-b border-white/10 py-3 transition-colors hover:bg-white/[0.04] sm:gap-3.5 sm:px-1.5 sm:py-3.5"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-[1.5px] font-serif text-[15px] font-bold italic tabular-nums sm:h-[42px] sm:w-[42px] ${
                        grade.gold
                          ? 'border-[#F2B142]/45 bg-[#F2B142]/16 text-[#F6CA70]'
                          : 'border-[#5CE0C1]/38 bg-[#32C2A2]/14 text-[#5CE0C1]'
                      }`}
                    >
                      {lang === 'bn' ? grade.stampBn : grade.stamp}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-[13.5px] font-extrabold text-white group-hover:text-[#5CE0C1] sm:text-[14.5px]">
                          {lang === 'bn' ? grade.titleBn : grade.titleEn}
                        </span>
                        <span className="inline-flex items-center gap-[3px]" aria-hidden="true">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <span
                              key={n}
                              className={`h-1 w-2.5 rounded-full ${
                                n <= grade.segments ? 'bg-[#32C2A2]' : 'bg-white/18'
                              }`}
                            />
                          ))}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#A9C4BC] sm:text-[11.5px]">
                        {lang === 'bn' ? grade.descBn : grade.descEn}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {!loading && (
                        <span className="font-mono rounded-full border border-[#5CE0C1]/25 bg-[#32C2A2]/10 px-2 py-0.5 text-[10.5px] font-bold text-[#5CE0C1] tabular-nums">
                          {formatNumberLocale(count, lang)}
                        </span>
                      )}
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-white transition group-hover:bg-[#F2B142] group-hover:text-[#352203]">
                        <ArrowUpRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="relative z-10 mt-3.5 flex items-center gap-2 text-[11px] font-semibold text-[#A9C4BC]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#32C2A2]" />
              <span>
                {tr(
                  'Every photo & condition tag moderated before publishing.',
                  'লাইভ হওয়ার আগে প্রতিটি পণ্যের কন্ডিশন অ্যাডমিন যাচাই করে।',
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
