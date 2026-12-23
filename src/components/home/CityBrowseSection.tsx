'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatBDTLocale, formatNumberLocale, translateLocation } from '@/lib/i18n';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Listing } from '@/types';

interface HubConfig {
  id: string;
  iata: string;
  query: string;
  nameEn: string;
  nameBn: string;
  fallbackAreasEn: string;
  fallbackAreasBn: string;
}

const DHAKA_HUB: HubConfig = {
  id: 'dhaka',
  iata: 'DAC',
  query: 'Dhaka',
  nameEn: 'Dhaka',
  nameBn: 'ঢাকা',
  fallbackAreasEn: 'Dhanmondi · Banani · Uttara · Mirpur',
  fallbackAreasBn: 'ধানমন্ডি · বনানী · উত্তরা · মিরপুর',
};

const REGIONAL_HUBS: HubConfig[] = [
  {
    id: 'chattogram',
    iata: 'CGP',
    query: 'Chattogram',
    nameEn: 'Chattogram',
    nameBn: 'চট্টগ্রাম',
    fallbackAreasEn: 'Agrabad · Nasirabad',
    fallbackAreasBn: 'আগ্রাবাদ · নাসিরাবাদ',
  },
  {
    id: 'sylhet',
    iata: 'ZYL',
    query: 'Sylhet',
    nameEn: 'Sylhet',
    nameBn: 'সিলেট',
    fallbackAreasEn: 'Zindabazar · Amberkhana',
    fallbackAreasBn: 'জিন্দাবাজার · আম্বরখানা',
  },
  {
    id: 'rajshahi',
    iata: 'RJH',
    query: 'Rajshahi',
    nameEn: 'Rajshahi',
    nameBn: 'রাজশাহী',
    fallbackAreasEn: 'Shaheb Bazar · Boalia',
    fallbackAreasBn: 'সাহেব বাজার · বোয়ালিয়া',
  },
  {
    id: 'khulna',
    iata: 'KHL',
    query: 'Khulna',
    nameEn: 'Khulna',
    nameBn: 'খুলনা',
    fallbackAreasEn: 'Sonadanga · Khalishpur',
    fallbackAreasBn: 'সোনাডাঙ্গা · খালিশপুর',
  },
];

function computeHubStats(hub: HubConfig, listings: Listing[]) {
  const needle = hub.query.toLowerCase();
  const matched = listings.filter((item) =>
    (item.location || '').toLowerCase().includes(needle),
  );
  const cover = matched.find((item) => item.images?.[0])?.images?.[0] || null;
  const minPrice =
    matched.length > 0 ? Math.min(...matched.map((item) => item.price)) : null;

  const areaCount = new Map<string, number>();
  for (const item of matched) {
    const parts = (item.location || '').split(',').map((s) => s.trim());
    if (parts.length > 1 && parts[0]) {
      areaCount.set(parts[0], (areaCount.get(parts[0]) || 0) + 1);
    }
  }
  const topAreas = Array.from(areaCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => ({ name, count }));

  return { ...hub, count: matched.length, cover, minPrice, topAreas };
}

export function CityBrowseSection({
  listings,
  loading,
}: {
  listings: Listing[];
  loading: boolean;
}) {
  const { lang, tr } = useLanguage();

  const { dhakaStats, regionalStats } = useMemo(
    () => ({
      dhakaStats: computeHubStats(DHAKA_HUB, listings),
      regionalStats: REGIONAL_HUBS.map((h) => computeHubStats(h, listings)),
    }),
    [listings],
  );

  return (
    <section className="site-aura-surface relative bg-[#F4F7F5] py-10 dark:bg-[var(--bg)] sm:py-12">
      <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-4 flex items-end justify-between gap-3 sm:mb-6">
          <div className="min-w-0">
            <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#C2D9D0] bg-[#E6F2EE] px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.11em] text-[#0D4B3F] dark:border-[#32C2A2]/25 dark:bg-[#19302A] dark:text-[#5CE0C1] sm:px-3 sm:py-1 sm:text-[10.5px]">
              <MapPin className="h-3 w-3 text-[#F2B142]" />
              {tr('Local Dispatch Atlas', 'শহরভিত্তিক ডিসপ্যাচ')}
            </div>
            <h2 className="font-display text-[21px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#102521] dark:text-[var(--ink)] sm:text-[30px]">
              {lang === 'bn' ? (
                'সারা বাংলাদেশের পিকআপ হাব'
              ) : (
                <>
                  Pickup hubs{' '}
                  <span className="font-serif font-semibold italic text-[#136656] dark:text-[#46D2B2]">
                    across Bangladesh
                  </span>
                </>
              )}
            </h2>
          </div>

          <Link
            href="/listings"
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-[1.5px] border-[#B2CFC3] bg-white px-3.5 text-[11.5px] font-bold text-[#0D4B3F] shadow-xs transition hover:border-[#0D4B3F] hover:bg-[#E6F2EE] dark:border-[#2C5349] dark:bg-[var(--surface)] dark:text-[#5CE0C1] sm:h-9 sm:px-4 sm:text-[12.5px]"
          >
            {tr('All cities', 'সব শহর')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.05fr_1.35fr]">
            <Skeleton className="h-[252px] rounded-[24px] lg:h-[304px]" />
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[142px] rounded-[20px]" />
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.05fr_1.35fr] lg:items-stretch">
            {/* LEFT: Dhaka Flagship Dispatch Hub Card (NO nested <a> inside <a>) */}
            <div className="group relative flex min-h-[246px] flex-col justify-between overflow-hidden rounded-[24px] border border-[#0D4B3F] bg-[#0B332A] p-5 text-white shadow-[0_22px_44px_-22px_rgba(13,75,63,0.52)] dark:border-[#32C2A2]/35 sm:p-6 lg:min-h-[304px]">
              {dhakaStats.cover ? (
                <img
                  src={dhakaStats.cover}
                  alt={tr('Dhaka local listings', 'ঢাকার পণ্যসমূহ')}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-106"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(50,194,162,0.36),transparent_52%),linear-gradient(155deg,#124E40_0%,#062019_100%)]"
                />
              )}

              {/* Forest editorial gradient + radar arcs */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#031712]/96 via-[#072920]/74 to-[#072920]/42"
              />
              <svg
                aria-hidden="true"
                viewBox="0 0 200 200"
                className="pointer-events-none absolute -right-6 -top-6 h-52 w-52 opacity-22"
                fill="none"
              >
                <circle cx="140" cy="60" r="45" stroke="#5CE0C1" strokeDasharray="4 5" />
                <circle cx="140" cy="60" r="82" stroke="#F2B142" strokeOpacity="0.7" />
                <circle cx="140" cy="60" r="118" stroke="#5CE0C1" strokeOpacity="0.4" />
              </svg>

              {/* Top Badges */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F2B142] px-2.5 py-1 text-[9.5px] font-extrabold uppercase tracking-[0.07em] text-[#352203] shadow-sm sm:px-3 sm:text-[10px]">
                  ★ {tr('Flagship Hub', 'প্রধান হাব')}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/26 bg-white/15 px-3 py-1 text-[10.5px] font-bold text-white backdrop-blur-md tabular-nums">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#32C2A2]" />
                  {formatNumberLocale(dhakaStats.count, lang)}{' '}
                  {tr(dhakaStats.count === 1 ? 'item' : 'items', 'টি পণ্য')}
                  {dhakaStats.minPrice !== null && (
                    <> · {tr('from', 'শুরু')} {formatBDTLocale(dhakaStats.minPrice, lang)}</>
                  )}
                </span>
              </div>

              {/* Bottom Content: DAC code + Dhaka + clickable area pills + Explore CTA */}
              <div className="relative z-10 mt-8">
                <div className="font-mono text-[10.5px] font-bold tracking-[0.15em] text-[#5CE0C1]">
                  {dhakaStats.iata} · {tr('BANGLADESH', 'বাংলাদেশ')}
                </div>
                <h3 className="mt-1 font-serif text-[36px] font-bold italic leading-none text-white sm:text-[44px]">
                  {lang === 'bn' ? dhakaStats.nameBn : dhakaStats.nameEn}
                </h3>

                {/* Clickable Neighborhood Pills inside Dhaka Hub */}
                {dhakaStats.topAreas.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {dhakaStats.topAreas.map((area) => (
                      <Link
                        key={area.name}
                        href={`/listings?location=${encodeURIComponent(area.name)}`}
                        className="inline-flex items-center gap-1 rounded-full border border-white/24 bg-white/14 px-2.5 py-1 text-[10.5px] font-semibold text-[#EEFBF6] backdrop-blur-sm transition hover:border-[#F2B142] hover:bg-[#F2B142] hover:text-[#352203]"
                      >
                        {translateLocation(area.name, lang)}
                        <span className="font-price text-[9.5px] opacity-80">
                          {formatNumberLocale(area.count, lang)}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}

                <Link
                  href="/listings?location=Dhaka"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[12px] font-extrabold text-[#0D4B3F] shadow-md transition hover:bg-[#F2B142] hover:text-[#352203]"
                >
                  {tr('Explore Dhaka', 'ঢাকায় খুঁজুন')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* RIGHT: 2×2 Regional Boarding-Pass Dispatch Hubs (CGP / ZYL / RJH / KHL) */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5">
              {regionalStats.map((hub) => {
                const cityLabel = lang === 'bn' ? hub.nameBn : hub.nameEn;
                const areaLine =
                  hub.topAreas.length > 0
                    ? hub.topAreas
                        .slice(0, 2)
                        .map((a) => translateLocation(a.name, lang))
                        .join(' · ')
                    : lang === 'bn'
                      ? hub.fallbackAreasBn
                      : hub.fallbackAreasEn;

                return (
                  <Link
                    key={hub.id}
                    href={`/listings?location=${encodeURIComponent(hub.query)}`}
                    className="group flex flex-col overflow-hidden rounded-[18px] border-[1.5px] border-[#B2CFC3] bg-white shadow-[0_10px_24px_-16px_rgba(13,75,63,0.24)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#0D4B3F] hover:shadow-[0_18px_34px_-18px_rgba(13,75,63,0.34)] dark:border-[#2C5549] dark:bg-[var(--surface)] dark:hover:border-[#32C2A2] sm:rounded-[20px]"
                  >
                    {/* Top Forest Photo Half with Dispatch Code */}
                    <div className="relative flex flex-1 flex-col justify-between overflow-hidden bg-[#0A2C24] p-3 text-white sm:p-4">
                      {hub.cover ? (
                        <img
                          src={hub.cover}
                          alt={cityLabel}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-108"
                        />
                      ) : (
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-[radial-gradient(circle_at_90%_15%,rgba(50,194,162,0.32),transparent_58%),linear-gradient(155deg,#144B3E_0%,#0A2C24_100%)]"
                        />
                      )}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#051F19]/90 via-[#072920]/62 to-[#072920]/45"
                      />

                      <div className="relative z-10 flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-[16px] font-black leading-none tracking-[0.08em] text-[#F6CA70] sm:text-[21px]">
                            {hub.iata}
                          </div>
                          <h3 className="font-display mt-1 text-[13.5px] font-extrabold leading-tight text-white sm:text-[16px]">
                            {cityLabel}
                          </h3>
                        </div>

                        <span className="shrink-0 rounded-full border border-white/25 bg-white/16 px-2 py-0.5 text-[9.5px] font-bold text-white backdrop-blur-sm tabular-nums sm:px-2.5 sm:text-[10.5px]">
                          {hub.count > 0
                            ? `${formatNumberLocale(hub.count, lang)} ${tr(
                                hub.count === 1 ? 'item' : 'items',
                                'টি',
                              )}`
                            : tr('Open hub', 'চালু')}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Textured Sage Ticket Stub */}
                    <div className="flex items-center justify-between gap-2 border-t-[2px] border-t-white [border-top-style:dashed] bg-[repeating-linear-gradient(-45deg,transparent_0_8px,rgba(13,75,63,0.036)_8px_9px),linear-gradient(135deg,#D5ECE2_0%,#BCE0D1_100%)] px-3 py-2.5 dark:border-t-white/28 dark:bg-[repeating-linear-gradient(-45deg,transparent_0_8px,rgba(255,255,255,0.04)_8px_9px),linear-gradient(135deg,#21594B_0%,#184237_100%)] sm:px-4 sm:py-3">
                      <div className="min-w-0">
                        <div className="truncate text-[10px] font-bold text-[#274B40] dark:text-[#CBE6DC] sm:text-[11px]">
                          {areaLine}
                        </div>
                        <div className="font-price mt-0.5 text-[10px] font-extrabold text-[#083B30] tabular-nums dark:text-[#EAFBF5] sm:text-[11px]">
                          {hub.minPrice !== null
                            ? `${tr('from', 'শুরু')} ${formatBDTLocale(hub.minPrice, lang)}`
                            : tr('Start listing here', 'পণ্য যোগ করুন')}
                        </div>
                      </div>

                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D4B3F] text-white transition-all duration-200 group-hover:scale-105 group-hover:bg-[#F2B142] group-hover:text-[#352203] dark:bg-[#32C2A2] dark:text-[#06211B] dark:group-hover:bg-[#F2B142] sm:h-7 sm:w-7">
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
