'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, HelpCircle, Minus, Plus, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';

interface FaqItem {
  id: string;
  num: string;
  numBn: string;
  qEn: string;
  qBn: string;
  aEn: string;
  aBn: string;
}

const CHARTER_RULES = [
  {
    num: '01',
    numBn: '০১',
    titleEn: 'Inspect before confirming delivery',
    titleBn: 'ডেলিভারি কনফার্মের আগে যাচাই করুন',
    descEn: 'Check physical condition, specs & accessories before marking delivered.',
    descBn: 'অর্ডার ডেলিভার্ড মার্ক করার আগে পণ্যের কন্ডিশন ও এক্সেসরিজ মিলিয়ে নিন।',
  },
  {
    num: '02',
    numBn: '০২',
    titleEn: 'Keep payments inside Bechedaw',
    titleBn: 'পেমেন্ট সবসময় Bechedaw-এ করুন',
    descEn: '60s checkout lock, verified totals & instant PDF receipts.',
    descBn: '৬০ সে. লক, সার্ভার-ভেরিফায়েড দাম ও তাৎক্ষণিক PDF রিসিপ্ট।',
  },
  {
    num: '03',
    numBn: '০৩',
    titleEn: 'Meet in busy public spots',
    titleBn: 'জনসমাগমপূর্ণ জায়গায় দেখা করুন',
    descEn: 'Choose well-lit daylight places and keep chats inside Bechedaw.',
    descBn: 'নিরাপদ জায়গায় দেখা করুন এবং ইন-অ্যাপ চ্যাটে কথা বলুন।',
  },
  {
    num: '04',
    numBn: '০৪',
    titleEn: 'Never share OTP or PIN codes',
    titleBn: 'কখনোই OTP বা PIN শেয়ার করবেন না',
    descEn: 'Bechedaw staff never ask for bKash PINs, CVVs, or login codes.',
    descBn: 'Bechedaw টিম কখনোই বিকাশ PIN, CVV বা লগইন কোড চাইবে না।',
  },
];

const FAQS: FaqItem[] = [
  {
    id: 'lock',
    num: '01',
    numBn: '০১',
    qEn: 'How does the 60-second checkout lock work?',
    qBn: '৬০ সেকেন্ডের চেকআউট লক কীভাবে কাজ করে?',
    aEn: 'Because most pre-owned items are one-of-a-kind, clicking Pay atomically reserves that listing for 60 seconds. Nobody else can purchase it while you finish checkout, preventing double orders.',
    aBn: 'বেশিরভাগ পুরনো পণ্য একক পিস হওয়ায় পে বাটনে ক্লিক করলেই পণ্যটি ৬০ সেকেন্ডের জন্য আপনার নামে রিজার্ভ হয়ে যায়। এই সময়ে অন্য কেউ সেটি কিনতে পারবে না।',
  },
  {
    id: 'refund',
    num: '02',
    numBn: '০২',
    qEn: 'Can I request a refund after an item is delivered?',
    qBn: 'পণ্য ডেলিভারি হওয়ার পর কি রিফান্ড নেওয়া যাবে?',
    aEn: 'Yes — through our 4-step Return-First Refund flow. Open your order, submit a refund reason, ship the item back with a tracking note, and once the seller confirms receipt, Admin issues your refund with an official Refund Memo PDF & POS receipt.',
    aBn: 'হ্যাঁ, আমাদের ৪-ধাপের রিটার্ন-ফার্স্ট রিফান্ড প্রসেসের মাধ্যমে। অর্ডার থেকে কারণসহ রিকোয়েস্ট পাঠিয়ে পণ্যটি ফেরত পাঠান; সেলার রিসিভ কনফার্ম করলে অ্যাডমিন অফিসিয়াল রিফান্ড PDF ও POS রিসিপ্টসহ টাকা ফেরত দেয়।',
  },
  {
    id: 'meetup',
    num: '03',
    numBn: '০৩',
    qEn: 'Is local pickup or courier safer?',
    qBn: 'লোকাল পিকআপ নাকি কুরিয়ার — কোনটা নিরাপদ?',
    aEn: 'Both work safely when payment stays on Bechedaw. Local pickup lets you test items like phones or laptops in person; courier orders include tracking updates across pending, confirmed, shipped, and delivered steps.',
    aBn: 'Bechedaw-এর ভেতর পেমেন্ট রাখলে দুটোই নিরাপদ। ফোন বা ল্যাপটপ সরাসরি দেখে নিতে লোকাল পিকআপ ভালো, আর দূরের অর্ডারে ট্র্যাকিংসহ কুরিয়ার সুবিধা আছে।',
  },
  {
    id: 'nid',
    num: '04',
    numBn: '০৪',
    qEn: 'How does seller NID verification work?',
    qBn: 'সেলার NID ভেরিফিকেশন কীভাবে হয়?',
    aEn: 'Anyone applying to sell submits business details and an NID or supporting document. Our Admin reviews each application manually before unlocking listing creation. If a verified seller switches back to Buyer, their Verified badge stays intact.',
    aBn: 'সেলার হতে চাইলে ব্যবসার তথ্য ও NID/ডকুমেন্ট জমা দিতে হয়। অ্যাডমিন ম্যানুয়ালি যাচাই করে অনুমোদন দিলে লিস্টিং তৈরি করা যায়। পরবর্তীতে বায়ার হলেও ভেরিফায়েড স্ট্যাটাস সুরক্ষিত থাকে।',
  },
  {
    id: 'payment',
    num: '05',
    numBn: '০৫',
    qEn: 'Are Stripe and SSLCommerz payments protected?',
    qBn: 'Stripe ও SSLCommerz পেমেন্ট কি সুরক্ষিত?',
    aEn: 'Yes. Every final price is fetched straight from the database on the backend (never trusted from the browser), verified server-side, logged with a unique transaction ID, and backed by downloadable PDF & thermal POS receipts.',
    aBn: 'হ্যাঁ। প্রতিটি অর্ডারের আসল দাম সার্ভার সরাসরি ডাটাবেজ থেকে নেয়, পেমেন্ট সার্ভার-সাইডে ভেরিফাই করে, ইউনিক ট্রানজ্যাকশন আইডি রাখে এবং PDF ও POS রিসিপ্ট ডাউনলোডের সুযোগ দেয়।',
  },
];

export function SafeTradeFaqSection() {
  const { lang, tr } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [openId, setOpenId] = useState<string | null>(null);

  const toggle = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section className="site-aura-surface relative bg-[#FAFDFB] py-10 dark:bg-[var(--band)] sm:py-14">
      <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-[0.84fr_1.16fr] lg:items-start lg:gap-10">
          {/* LEFT: Deep Forest Protection Charter */}
          <div className="relative overflow-hidden rounded-[24px] border border-[#32C2A2]/25 bg-[repeating-linear-gradient(-45deg,transparent_0_12px,rgba(255,255,255,0.022)_12px_13px),linear-gradient(160deg,#0F382E_0%,#061E18_100%)] p-5 text-[#EEF5F2] shadow-[0_22px_44px_-22px_rgba(13,75,63,0.48)] sm:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-[#F2B142]/10 blur-3xl"
            />

            <div className="relative z-10 mb-4">
              <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#F2B142]/30 bg-[#F2B142]/12 px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#F6CA70] sm:px-3 sm:py-1 sm:text-[10px]">
                <ShieldCheck className="h-3 w-3" />
                {tr('Protection Charter', 'সুরক্ষা নীতিমালা')}
              </div>
              <h2 className="font-display text-[22px] font-extrabold leading-[1.12] tracking-[-0.03em] text-white sm:text-[27px]">
                {lang === 'bn' ? (
                  'নিশ্চিন্তে কেনাবেচার ৪টি নিয়ম'
                ) : (
                  <>
                    Trade with{' '}
                    <span className="font-serif font-semibold italic text-[#5CE0C1]">
                      peace of mind
                    </span>
                  </>
                )}
              </h2>
            </div>

            <div className="relative z-10 border-t border-white/12">
              {CHARTER_RULES.map((rule, idx) => (
                <div
                  key={rule.num}
                  className={`flex items-start gap-3.5 py-3.5 ${
                    idx < CHARTER_RULES.length - 1 ? 'border-b border-white/10' : ''
                  }`}
                >
                  <span className="w-7 shrink-0 font-serif text-[18px] font-bold italic leading-tight text-[#F6CA70] tabular-nums">
                    {lang === 'bn' ? rule.numBn : rule.num}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[13px] font-bold leading-snug text-white sm:text-[13.5px]">
                      {lang === 'bn' ? rule.titleBn : rule.titleEn}
                    </h3>
                    <p className="mt-0.5 text-[11px] leading-[1.48] text-[#A9C4BC] sm:text-[11.5px]">
                      {lang === 'bn' ? rule.descBn : rule.descEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 border-t-[1.5px] border-dashed border-white/22 pt-4">
              <span className="text-[11px] font-medium text-[#A9C4BC]">
                {tr('Spotted something suspicious?', 'কোনো সন্দেহজনক কিছু দেখেছেন?')}
              </span>
              <Link
                href="/contact"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F2B142] px-3.5 py-1.5 text-[11px] font-extrabold text-[#352203] shadow-sm transition hover:brightness-105"
              >
                {tr('Contact us', 'যোগাযোগ করুন')}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>

          {/* RIGHT: Clean Open Editorial Numbered FAQ (NO boxy wrapper) */}
          <div className="flex flex-col py-1">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#C2D9D0] bg-[#E6F2EE] px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#0D4B3F] dark:border-[#32C2A2]/25 dark:bg-[#19302A] dark:text-[#5CE0C1] sm:px-3 sm:py-1 sm:text-[10.5px]">
                  <HelpCircle className="h-3 w-3 text-[#F2B142]" />
                  {tr('Quick Answers', 'সাধারণ প্রশ্ন')}
                </div>
                <h2 className="font-display text-[22px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#102521] dark:text-[var(--ink)] sm:text-[30px]">
                  {lang === 'bn' ? (
                    'সচরাচর জিজ্ঞাসিত প্রশ্ন'
                  ) : (
                    <>
                      Frequently asked{' '}
                      <span className="font-serif font-semibold italic text-[#136656] dark:text-[#46D2B2]">
                        questions
                      </span>
                    </>
                  )}
                </h2>
              </div>

              <span className="hidden shrink-0 font-mono text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#667B73] dark:text-[var(--subtle)] sm:inline">
                {tr('5 topics', '৫টি বিষয়')}
              </span>
            </div>

            <div className="border-t-[1.5px] border-[#C9DDD4] dark:border-[#24453C]">
              {FAQS.map((item) => {
                const isOpen = openId === item.id;
                const panelId = `faq-panel-${item.id}`;
                return (
                  <div
                    key={item.id}
                    className="border-b border-[#D8E7E0] dark:border-[var(--border-soft)]"
                  >
                    <button
                      type="button"
                      onClick={() => toggle(item.id)}
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="group flex w-full cursor-pointer items-center gap-3.5 px-1 py-4 text-left transition-colors hover:bg-[#F2F8F5]/70 dark:hover:bg-[var(--surface-soft)]/40 sm:gap-4 sm:py-[18px]"
                    >
                      <span
                        className={`w-7 shrink-0 font-serif text-[16px] font-bold italic tabular-nums transition-colors ${
                          isOpen
                            ? 'text-[#0D4B3F] dark:text-[#F2B142]'
                            : 'text-[#829A91] group-hover:text-[#0D4B3F] dark:text-[#68877C]'
                        }`}
                      >
                        {lang === 'bn' ? item.numBn : item.num}
                      </span>

                      <span
                        className={`flex-1 text-[13.5px] font-bold leading-snug transition-colors sm:text-[15.5px] ${
                          isOpen
                            ? 'text-[#0D4B3F] dark:text-[#5CE0C1]'
                            : 'text-[#102521] dark:text-[var(--ink)]'
                        }`}
                      >
                        {lang === 'bn' ? item.qBn : item.qEn}
                      </span>

                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-all duration-200 sm:h-8 sm:w-8 ${
                          isOpen
                            ? 'border-[#F2B142] bg-[#F2B142] text-[#352203]'
                            : 'border-[#B9CFC5] bg-transparent text-[#0D4B3F] group-hover:border-[#0D4B3F] dark:border-[#356357] dark:text-[#5CE0C1]'
                        }`}
                      >
                        {isOpen ? (
                          <Minus className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          role="region"
                          initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <p className="pb-4 pl-[42px] pr-4 text-[12.5px] leading-[1.65] text-[#4C645B] dark:text-[var(--muted)] sm:pl-[44px] sm:pr-10 sm:text-[13.5px]">
                            {lang === 'bn' ? item.aBn : item.aEn}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            {/* Textured Claim-Ticket AI Prompt Strip */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#B2CFC3] bg-[repeating-linear-gradient(-45deg,transparent_0_9px,rgba(13,75,63,0.032)_9px_10px),linear-gradient(135deg,#EDF7F2_0%,#D2EAE0_100%)] px-4 py-3 dark:border-[#2C5549] dark:bg-[repeating-linear-gradient(-45deg,transparent_0_9px,rgba(255,255,255,0.035)_9px_10px),linear-gradient(135deg,#1A3830_0%,#122721_100%)]">
              <span className="text-[12px] font-bold text-[#083B30] dark:text-[#DFF4EC] sm:text-[12.5px]">
                {tr(
                  'Still wondering about an item, deal, or order rule?',
                  'পণ্য, ডিল বা অর্ডার নিয়ম নিয়ে আরও জানতে চান?',
                )}
              </span>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('bechedaw:open-ai'))}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0D4B3F] px-3.5 py-1.5 text-[11.5px] font-extrabold text-white shadow-sm transition hover:bg-[#F2B142] hover:text-[#352203] dark:bg-[#32C2A2] dark:text-[#06211B] dark:hover:bg-[#F2B142]"
              >
                {tr('Ask Bechedaw AI', 'Bechedaw AI-কে জিজ্ঞেস করুন')}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
