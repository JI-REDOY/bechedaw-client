'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { BrandLogo } from './BrandLogo';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits } from '@/lib/i18n';

export function Footer() {
  const { lang, t } = useLanguage();
  const [email, setEmail] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      toast.error(
        lang === 'bn'
          ? 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা লিখুন।'
          : 'Please enter a valid email address.',
      );
      return;
    }
    toast.success(
      lang === 'bn'
        ? 'সাপ্তাহিক সেরা ডিলের জন্য সাবস্ক্রাইব সম্পন্ন হয়েছে!'
        : 'Subscribed to Bechedaw.com weekly curated deals!',
    );
    setEmail('');
  };

  const year = new Date().getFullYear();

  return (
    <footer className="bg-[var(--footer-bg)] text-[#9BB2AC]">
      <div className="mx-auto max-w-[1260px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 border-b border-[var(--footer-line)] pb-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
          <div>
            <BrandLogo variant="dark" size="md" />
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-[#9BB2AC]">
              {t('footerDesc')}
            </p>
          </div>

          <div>
            <h3 className="mb-3 text-[13px] font-bold text-[#EEF4F2]">
              {t('footerMarketplace')}
            </h3>
            <ul className="space-y-2 text-[12.5px]">
              <li>
                <Link href="/listings" className="hover:text-[#46D2B2] transition-colors">
                  {t('navBrowse')}
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-[#46D2B2] transition-colors">
                  {t('navCategories')}
                </Link>
              </li>
              <li>
                <Link href="/become-seller" className="hover:text-[#46D2B2] transition-colors">
                  {t('footerBecomeSeller')}
                </Link>
              </li>
              <li>
                <Link href="/listings?featured=true" className="hover:text-[#46D2B2] transition-colors">
                  {t('footerFeatured')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[13px] font-bold text-[#EEF4F2]">
              {t('footerCompany')}
            </h3>
            <ul className="space-y-2 text-[12.5px]">
              <li>
                <Link href="/about" className="hover:text-[#46D2B2] transition-colors">
                  {t('navAbout')}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#46D2B2] transition-colors">
                  {t('navContact')}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#46D2B2] transition-colors">
                  {t('footerTerms')}
                </Link>
              </li>
              <li>
                <a href="mailto:support@bechedaw.com" className="hover:text-[#46D2B2] transition-colors">
                  support@bechedaw.com
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-[13px] font-bold text-[#EEF4F2]">
              {t('footerNewsTitle')}
            </h3>
            <p className="text-[12.5px] text-[#9BB2AC]">{t('footerNewsSub')}</p>
            <form onSubmit={handleSubscribe} className="mt-3 flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Newsletter email address"
                suppressHydrationWarning
                className="h-9 min-w-0 flex-1 rounded-full border border-[#24403A] bg-[#142723] px-3.5 text-[12.5px] text-white placeholder:text-[#6D857F] focus:border-[#32C2A2] focus:outline-none"
              />
              <button
                type="submit"
                className="h-9 shrink-0 rounded-full bg-[#32C2A2] px-4 text-[12.5px] font-bold text-[#06211B] transition-opacity hover:opacity-90 cursor-pointer"
              >
                {t('footerNewsBtn')}
              </button>
            </form>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-3 pt-5 text-xs sm:flex-row">
          <p>
            &copy; {lang === 'bn' ? toBanglaDigits(year) : year} Bechedaw.com. {t('footerRights')}
          </p>
          <div className="flex items-center gap-5">
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="X (formerly Twitter)"
              className="text-[#9BB2AC] transition-colors hover:text-white"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-white"
            >
              Facebook
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-white"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
