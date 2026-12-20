'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Megaphone, ShieldCheck, Sparkles } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch } from '@/lib/api';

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
    apiFetch<{ success: boolean; data: ActiveBrandPromo[] }>('/brand-promotions/active')
      .then((res) => {
        if (active) setBrands(res.data || []);
      })
      .catch(() => {
        if (active) setBrands([]);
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
      className="relative border-y border-[var(--border-soft)] bg-[var(--surface)]"
    >
      <div className="mx-auto flex h-[50px] max-w-[1260px] items-center px-3 sm:h-[54px] sm:px-6 lg:px-8">
        {/* Left subtle static label on md+ */}
        <div className="hidden shrink-0 items-center gap-1.5 border-r border-[var(--border-soft)] pr-4 text-[10.5px] font-extrabold uppercase tracking-[0.09em] text-[var(--muted)] sm:flex">
          <span className="h-[6px] w-[6px] rounded-full bg-[var(--honey)] shadow-[0_0_0_3px_var(--honey-soft)]" />
          <span>{lang === 'bn' ? 'ফিচার্ড ব্র্যান্ড' : 'Featured Brands'}</span>
        </div>

        {/* Scrolling Marquee Viewport */}
        <div className="brand-marquee-viewport relative min-w-0 flex-1 overflow-hidden">
          {/* Left & Right edge soft gradient fades */}
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-[var(--surface)] to-transparent sm:w-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-[var(--surface)] to-transparent sm:w-10" />

          {!loaded ? (
            <div className="flex items-center gap-6 px-6 opacity-40">
              <span className="h-3 w-24 rounded-full bg-[var(--surface-tint)]" />
              <span className="h-3 w-32 rounded-full bg-[var(--surface-tint)]" />
              <span className="hidden h-3 w-28 rounded-full bg-[var(--surface-tint)] sm:inline-block" />
            </div>
          ) : hasBrands ? (
            <div className="brand-marquee-track items-center">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex shrink-0 items-center gap-6 pr-6 sm:gap-8 sm:pr-8">
                  {halfTrack.map((brand, idx) => (
                    <Link
                      key={`${dup}-${brand.id}-${idx}`}
                      href={`/users/${brand.sellerId}`}
                      aria-hidden={dup === 1 ? true : undefined}
                      tabIndex={dup === 1 ? -1 : undefined}
                      className="group inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-bold tracking-[-0.01em] text-[var(--ink)] transition-colors hover:bg-[var(--brand-soft)] hover:text-[var(--brand-text)] sm:text-[13.5px]"
                    >
                      {brand.isIdentityVerified ? (
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#D99315]" />
                      ) : (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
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
                      className="inline-flex shrink-0 items-center gap-2 text-[12px] font-semibold text-[var(--muted)] transition-colors hover:text-[var(--brand-text)] sm:text-[12.5px]"
                    >
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D99315]" />
                      <span className="whitespace-nowrap">{txt}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Static Right-Side CTA: "Promote your brand" */}
        <div className="relative z-20 flex shrink-0 items-center border-l border-[var(--border-soft)] bg-[var(--surface)] pl-3 sm:pl-4">
          <Link
            href="/promote"
            className="group inline-flex h-[32px] items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3 text-[11px] font-bold text-[var(--ink)] transition-all hover:border-[var(--brand)] hover:bg-[var(--brand)] hover:text-[var(--brand-ink)] sm:h-[34px] sm:px-3.5 sm:text-[11.5px]"
          >
            <Megaphone className="h-3.5 w-3.5 shrink-0 text-[var(--brand-text)] transition-colors group-hover:text-[var(--brand-ink)]" />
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
