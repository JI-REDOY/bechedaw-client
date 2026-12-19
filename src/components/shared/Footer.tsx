'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { BrandLogo } from './BrandLogo';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';
import { toBanglaDigits } from '@/lib/i18n';

export function Footer() {
  const { lang, t } = useLanguage();
  const [email, setEmail] = useState('');
  const [subscribing, setSubscribing] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      toast.error(
        lang === 'bn'
          ? 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা লিখুন।'
          : 'Please enter a valid email address.',
      );
      return;
    }
    setSubscribing(true);
    try {
      const res = await apiFetch<{ success: boolean; alreadySubscribed?: boolean; message?: string }>(
        '/support/newsletter',
        {
          method: 'POST',
          body: JSON.stringify({ email: email.trim().toLowerCase() }),
        },
      );
      if (res.alreadySubscribed) {
        toast.info(
          lang === 'bn'
            ? 'এই ইমেইলটি আগেই সাবস্ক্রাইব করা আছে!'
            : 'You are already subscribed to weekly deals!',
        );
      } else {
        toast.success(
          lang === 'bn'
            ? 'সাপ্তাহিক সেরা ডিলের জন্য সাবস্ক্রাইব সম্পন্ন হয়েছে!'
            : 'Subscribed to Bechedaw.com weekly curated deals!',
        );
      }
      setEmail('');
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : lang === 'bn'
            ? 'সাবস্ক্রাইব ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'
            : 'Subscription failed. Please try again.',
      );
    } finally {
      setSubscribing(false);
    }
  };

  const year = new Date().getFullYear();

  return (
    <footer className="bg-[var(--footer-bg)] text-[#9BB2AC]">
      <div className="mx-auto max-w-[1260px] px-4 py-7 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 border-b border-[var(--footer-line)] pb-6 sm:gap-8 sm:pb-10 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <BrandLogo variant="dark" size="sm" className="sm:hidden" />
            <BrandLogo variant="dark" size="md" className="hidden sm:inline-flex" />
            <p className="mt-2 max-w-xs line-clamp-2 text-[12px] leading-relaxed text-[#9BB2AC] sm:mt-3 sm:line-clamp-none sm:text-[13px]">
              {t('footerDesc')}
            </p>
          </div>

          {/* Marketplace (side-by-side 2-col on mobile) */}
          <div>
            <h3 className="mb-2 text-[12px] font-bold text-[#EEF4F2] sm:mb-3 sm:text-[13px]">
              {t('footerMarketplace')}
            </h3>
            <ul className="space-y-1.5 text-[12px] sm:space-y-2 sm:text-[12.5px]">
              <li>
                <Link href="/listings" className="transition-colors hover:text-[#46D2B2]">
                  {t('navBrowse')}
                </Link>
              </li>
              <li>
                <Link href="/categories" className="transition-colors hover:text-[#46D2B2]">
                  {t('navCategories')}
                </Link>
              </li>
              <li>
                <Link href="/become-seller" className="transition-colors hover:text-[#46D2B2]">
                  {t('footerBecomeSeller')}
                </Link>
              </li>
              <li>
                <Link
                  href="/listings?featured=true"
                  className="transition-colors hover:text-[#46D2B2]"
                >
                  {t('footerFeatured')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Company (side-by-side 2-col on mobile) */}
          <div>
            <h3 className="mb-2 text-[12px] font-bold text-[#EEF4F2] sm:mb-3 sm:text-[13px]">
              {t('footerCompany')}
            </h3>
            <ul className="space-y-1.5 text-[12px] sm:space-y-2 sm:text-[12.5px]">
              <li>
                <Link href="/about" className="transition-colors hover:text-[#46D2B2]">
                  {t('navAbout')}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-[#46D2B2]">
                  {t('navContact')}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-[#46D2B2]">
                  {t('footerTerms')}
                </Link>
              </li>
              <li>
                <a
                  href="mailto:support@bechedaw.com"
                  className="block truncate transition-colors hover:text-[#46D2B2]"
                >
                  support@bechedaw.com
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="col-span-2 lg:col-span-1">
            <h3 className="mb-1 text-[12px] font-bold text-[#EEF4F2] sm:mb-3 sm:text-[13px]">
              {t('footerNewsTitle')}
            </h3>
            <p className="hidden text-[12.5px] text-[#9BB2AC] sm:block">{t('footerNewsSub')}</p>
            <form onSubmit={handleSubscribe} className="mt-2 flex gap-2 sm:mt-3">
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
                disabled={subscribing}
                className="h-9 shrink-0 cursor-pointer rounded-full bg-[#32C2A2] px-4 text-[12px] font-bold text-[#06211B] transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {subscribing ? (lang === 'bn' ? '...' : '...') : t('footerNewsBtn')}
              </button>
            </form>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-2.5 pt-4 text-[11px] sm:flex-row sm:pt-5 sm:text-xs">
          <p>
            &copy; {lang === 'bn' ? toBanglaDigits(year) : year} Bechedaw.com. {t('footerRights')}
          </p>
          <div className="flex items-center gap-4 sm:gap-5">
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="X (formerly Twitter)"
              className="text-[#9BB2AC] transition-colors hover:text-white"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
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
