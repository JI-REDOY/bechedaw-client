'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Megaphone, ShieldCheck, Sparkles } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch, readPublicSnapshot } from '@/lib/api';

export interface ActiveBrandPromo {
  id: string;
  sellerId: string;
  brandName: string;
  isIdentityVerified: boolean;
  profileImage?: string;
  planKey: '1d' | '7d' | '30d';
  expiresAt: string;
}

export function BrandMarquee() {
  const { lang } = useLanguage();
  const [brands, setBrands] = useState<ActiveBrandPromo[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const snap = readPublicSnapshot<{ success: boolean; data: ActiveBrandPromo[] }>(
      '/brand-promotions/active',
    );
    if (snap?.data) {
      setBrands(snap.data);
      setLoaded(true);
    }
    apiFetch<{ success: boolean; data: ActiveBrandPromo[] }>('/brand-promotions/active')
      .then((res) => {
        if (active) setBrands(res.data || []);
      })
      .catch(() => {
        if (active && !snap?.data) setBrands([]);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const hasBrands = brands.length > 0;

  // Duplicate enough copies so the horizontal track always fills wide screens seamlessly
  const repeatCount = hasBrands ? Math.max(4, Math.ceil(10 / brands.length)) : 0;
  const halfTrack: ActiveBrandPromo[] = hasBrands
    ? Array.from({ length: repeatCount }, () => brands).flat()
    : [];

  const placeholderItems =
    lang === 'bn'
      ? [
          'আপনার ব্র্যান্ডের নাম এখানে দেখান',
          '১ দিন · ৭ দিন · ৩০ দিন স্পটলাইট',
          'ক্লিক করলেই আপনার শপের সব পণ্য দেখা যাবে',
          'ভেরিফায়েড সেলারদের জন্য বিশেষ হোমপেজ মার্কি',
        ]
      : [
          'Feature your shop name on the homepage',
          '1 Day · 7 Days · 30 Days plans',
          'One click opens all your shop listings',
          'Built for verified Bechedaw sellers',
        ];

  return (
    <section
      aria-label={lang === 'bn' ? 'প্রমোটেড ব্র্যান্ড' : 'Promoted brands'}
      className="relative border-y border-white/10 text-white [background:linear-gradient(90deg,#073328_0%,#073126_50%,#073328_100%)] dark:border-[#1B3A33] dark:[background:linear-gradient(90deg,#062A21_0%,#05241C_50%,#062A21_100%)]"
    >
      <div className="flex h-[44px] w-full items-center px-3 sm:h-[46px] sm:px-6 lg:px-8">
        {/* Left static label on sm+ */}
        <div className="hidden shrink-0 items-center gap-2 border-r border-white/15 pr-4 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-[#F6CA70] sm:flex">
          <span className="h-[6px] w-[6px] rounded-full bg-[#F2B142] shadow-[0_0_0_3px_rgba(242,177,66,0.22)]" />
          <span>{lang === 'bn' ? 'ফিচার্ড ব্র্যান্ড' : 'Featured Brands'}</span>
        </div>

        {/* Scrolling Marquee Viewport */}
        <div className="brand-marquee-viewport relative min-w-0 flex-1 overflow-hidden">
          {/* Matched left & right fade masks (clean solid edge to eliminate clipped text peek) */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#073328] via-[#073328]/85 to-transparent dark:from-[#062A21] dark:via-[#062A21]/85 sm:w-14" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#073328] via-[#073328]/85 to-transparent dark:from-[#062A21] dark:via-[#062A21]/85 sm:w-14" />

          {!loaded ? (
            <div className="flex items-center gap-6 px-6 opacity-35">
              <span className="h-3 w-24 rounded-full bg-white/30" />
              <span className="h-3 w-32 rounded-full bg-white/30" />
              <span className="hidden h-3 w-28 rounded-full bg-white/30 sm:inline-block" />
            </div>
          ) : hasBrands ? (
            <div className="brand-marquee-track items-center">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex shrink-0 items-center gap-6 pr-6 sm:gap-9 sm:pr-9">
                  {halfTrack.map((brand, idx) => (
                    <Link
                      key={`${dup}-${brand.id}-${idx}`}
                      href={`/users/${brand.sellerId}`}
                      aria-hidden={dup === 1 ? true : undefined}
                      tabIndex={dup === 1 ? -1 : undefined}
                      className="group inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-bold tracking-[-0.01em] text-white transition-colors hover:bg-white/12 hover:text-[#F6CA70] dark:text-[#EEF5F2] sm:text-[13.5px]"
                    >
                      {brand.isIdentityVerified ? (
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#F2B142]" />
                      ) : (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#5CE0C1]" />
                      )}
                      <span className="font-display whitespace-nowrap">{brand.brandName}</span>
                      <ArrowUpRight className="h-3 w-3 shrink-0 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div className="brand-marquee-track items-center">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex shrink-0 items-center gap-8 pr-8">
                  {placeholderItems.map((txt, idx) => (
                    <Link
                      key={`${dup}-${idx}`}
                      href="/promote"
                      aria-hidden={dup === 1 ? true : undefined}
                      tabIndex={dup === 1 ? -1 : undefined}
                      className="inline-flex shrink-0 items-center gap-2 text-[12px] font-semibold text-white/85 transition-colors hover:text-[#F6CA70] sm:text-[12.5px]"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F2B142]" />
                      <span className="whitespace-nowrap">{txt}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Static Right-Side CTA: "Promote your brand" */}
        <div className="relative z-20 flex shrink-0 items-center border-l border-white/15 pl-3 sm:pl-4">
          <Link
            href="/promote"
            className="group inline-flex h-[32px] items-center gap-1.5 whitespace-nowrap rounded-full bg-[#F2B142] px-3 text-[11px] font-extrabold text-[#2B1C03] shadow-sm transition-all hover:brightness-95 sm:h-[34px] sm:px-3.5 sm:text-[11.5px]"
          >
            <Megaphone className="h-3.5 w-3.5 shrink-0" />
            <span className="max-[420px]:hidden">
              {lang === 'bn' ? 'ব্র্যান্ড প্রমোট করুন' : 'Promote your brand'}
            </span>
            <span className="hidden max-[420px]:inline">
              {lang === 'bn' ? 'প্রমোট' : 'Promote'}
            </span>
            <ArrowRight className="h-3 w-3 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
