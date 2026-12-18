'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Bike,
  CheckCircle2,
  CreditCard,
  Home as HomeIcon,
  Layers,
  ShieldCheck,
  Shirt,
  Smartphone,
  Sofa,
  Sparkles,
  Star,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ListingCard } from '@/components/listings/ListingCard';
import { ListingCardSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { apiFetch } from '@/lib/api';
import { formatBDT } from '@/lib/utils';
import type { Category, Listing, Review } from '@/types';

const CATEGORY_ICON_MAP: Record<string, React.ReactNode> = {
  electronics: <Smartphone className="h-5 w-5" />,
  furniture: <Sofa className="h-5 w-5" />,
  vehicles: <Bike className="h-5 w-5" />,
  books: <BookOpen className="h-5 w-5" />,
  fashion: <Shirt className="h-5 w-5" />,
  'home-appliances': <HomeIcon className="h-5 w-5" />,
};

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Create Your Account',
    desc: 'Register immediately as a Buyer, or apply to become an Admin-verified Seller with NID review.',
  },
  {
    step: '02',
    title: 'List or Browse Safely',
    desc: 'Approved sellers submit moderated listings; buyers filter by price, condition, location, or AI chat.',
  },
  {
    step: '03',
    title: 'Complete Secure Payment',
    desc: 'Pay online through Stripe or SSLCommerz with server-verified DB totals and unique transaction IDs.',
  },
  {
    step: '04',
    title: 'Receive & Leave a Review',
    desc: 'Confirm delivery once received and submit one authentic review to strengthen community trust.',
  },
];

const WHY_CHOOSE = [
  {
    icon: <UserCheck className="h-5 w-5 text-[#0E5A46]" />,
    title: 'Verified Sellers',
    desc: 'Every seller undergoes admin review before publishing a single item.',
  },
  {
    icon: <ShieldCheck className="h-5 w-5 text-[#0E5A46]" />,
    title: 'Moderated Listings',
    desc: 'Listings stay pending until admins check quality, condition, and legitimacy.',
  },
  {
    icon: <CreditCard className="h-5 w-5 text-[#0E5A46]" />,
    title: 'Secure Payments',
    desc: 'Stripe & SSLCommerz server-side verification eliminates cash-transfer risk.',
  },
  {
    icon: <Star className="h-5 w-5 text-[#0E5A46]" />,
    title: 'Community Reviews',
    desc: 'Only delivered orders unlock seller ratings — zero fake or duplicate reviews.',
  },
  {
    icon: <Sparkles className="h-5 w-5 text-[#0E5A46]" />,
    title: 'AI Shopping Assistant',
    desc: 'Describe what you want and Bechedaw AI surfaces real live inventory instantly.',
  },
];

export default function HomePage() {
  const [featured, setFeatured] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [testimonials, setTestimonials] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ success: boolean; data: Listing[] }>('/listings/featured').catch(() => ({
        success: false,
        data: [],
      })),
      apiFetch<{ success: boolean; data: Category[] }>('/categories').catch(() => ({
        success: false,
        data: [],
      })),
      apiFetch<{ success: boolean; data: Review[] }>('/reviews/testimonials').catch(() => ({
        success: false,
        data: [],
      })),
    ]).then(([featRes, catRes, revRes]) => {
      if (!active) return;
      setFeatured(featRes.data || []);
      setCategories(catRes.data || []);
      setTestimonials(revRes.data || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="border-b border-[#E4DFD4] bg-[#F7F5F0] py-12 lg:py-16">
        <div className="mx-auto grid max-w-[1260px] grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-[#E6F2EE] px-3.5 py-1.5 text-xs font-bold text-[#0E5A46]">
              <span className="h-2 w-2 rounded-full bg-[#0E5A46]" />
              Verified Local Pre-Owned Marketplace &middot; Bangladesh
            </div>

            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-[#141917] sm:text-5xl lg:text-[54px]">
              Buy &amp; sell pre-owned goods with verified locals.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5B645F] sm:text-lg">
              Leave chaotic social groups behind. Every seller is admin-verified, every listing is
              moderated before going live, and every checkout stays protected via Stripe &amp;
              SSLCommerz.
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link href="/become-seller">
                <Button size="lg" variant="primary">
                  Start Selling <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/listings">
                <Button size="lg" variant="secondary">
                  Explore Listings
                </Button>
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-[#E4DFD4] pt-6 tabular-nums">
              <div>
                <div className="text-xl font-extrabold text-[#141917] sm:text-2xl">100%</div>
                <div className="text-xs text-[#5B645F]">Verified Sellers</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-[#141917] sm:text-2xl">2 Gateways</div>
                <div className="text-xs text-[#5B645F]">Stripe &amp; SSLCommerz</div>
              </div>
              <div>
                <div className="text-xl font-extrabold text-[#141917] sm:text-2xl">Gemini AI</div>
                <div className="text-xs text-[#5B645F]">Live Search Assistant</div>
              </div>
            </div>
          </motion.div>

          {/* Editorial 3-Tile Bento Showcase */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="grid grid-cols-2 gap-4 lg:col-span-6"
          >
            <Link
              href="/listings?category=electronics"
              className="group col-span-1 row-span-2 flex flex-col overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative flex-1 min-h-[260px] overflow-hidden bg-[#E6F2EE]">
                <img
                  src="https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=800&q=80"
                  alt="Pre-owned verified smartphone"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#0E5A46]">
                  <BadgeCheck className="h-3.5 w-3.5" /> Verified Seller
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-[#E4DFD4] p-3.5">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#141917]">iPhone 13 128GB</div>
                  <div className="text-xs text-[#5B645F]">Dhanmondi, Dhaka</div>
                </div>
                <div className="text-sm font-extrabold text-[#0E5A46] tabular-nums">
                  {formatBDT(29000)}
                </div>
              </div>
            </Link>

            <Link
              href="/listings?category=electronics"
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="h-36 overflow-hidden bg-[#EFECE5]">
                <img
                  src="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&q=80"
                  alt="Mirrorless camera kit"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex items-center justify-between border-t border-[#E4DFD4] p-3">
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#141917]">Sony A6400 Kit</div>
                  <div className="text-[11px] text-[#5B645F]">Banani, Dhaka</div>
                </div>
                <div className="text-xs font-extrabold text-[#0E5A46] tabular-nums">
                  {formatBDT(58500)}
                </div>
              </div>
            </Link>

            <Link
              href="/listings?category=furniture"
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="h-36 overflow-hidden bg-[#EFECE5]">
                <img
                  src="https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=600&q=80"
                  alt="Solid teak study desk"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex items-center justify-between border-t border-[#E4DFD4] p-3">
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#141917]">Teak Study Desk</div>
                  <div className="text-[11px] text-[#5B645F]">Uttara, Dhaka</div>
                </div>
                <div className="text-xs font-extrabold text-[#0E5A46] tabular-nums">
                  {formatBDT(14500)}
                </div>
              </div>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* 2. POPULAR CATEGORIES */}
      <section className="border-b border-[#E4DFD4] py-16">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#0E5A46]">
                Browse by Department
              </div>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#141917] sm:text-3xl">
                Popular Categories
              </h2>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-sm font-bold text-[#0E5A46] hover:underline"
            >
              View all categories <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-32 w-full rounded-2xl" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="rounded-2xl border border-[#E4DFD4] bg-white p-8 text-center text-sm text-[#5B645F]">
              No active categories found yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat._id}
                  href={`/categories/${cat.slug}`}
                  className="group flex h-full flex-col justify-between rounded-2xl border border-[#E4DFD4] bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#0E5A46] hover:shadow-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E6F2EE] text-[#0E5A46] transition-colors group-hover:bg-[#0E5A46] group-hover:text-white">
                    {CATEGORY_ICON_MAP[cat.slug] || <Layers className="h-5 w-5" />}
                  </div>
                  <div className="mt-4">
                    <div className="text-sm font-bold text-[#141917]">{cat.name}</div>
                    <div className="mt-0.5 text-xs text-[#5B645F] tabular-nums">
                      {cat.listingCount ?? 0} verified items
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. FEATURED LISTINGS (DYNAMIC) */}
      <section className="border-b border-[#E4DFD4] py-16">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#0E5A46]">
                Admin Moderated &middot; Live Inventory
              </div>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#141917] sm:text-3xl">
                Featured Listings
              </h2>
            </div>
            <Link
              href="/listings"
              className="inline-flex items-center gap-1 text-sm font-bold text-[#0E5A46] hover:underline"
            >
              Explore all listings <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          ) : featured.length === 0 ? (
            <div className="rounded-2xl border border-[#E4DFD4] bg-white p-12 text-center">
              <p className="text-base font-bold text-[#141917]">No featured listings available yet</p>
              <p className="mt-1 text-sm text-[#5B645F]">
                Browse all verified marketplace listings or become a seller to list your items.
              </p>
              <Link href="/listings" className="mt-5 inline-block">
                <Button variant="primary">Browse All Listings</Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.slice(0, 8).map((item) => (
                <ListingCard key={item._id} listing={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. HOW BECHEDAW.COM WORKS */}
      <section className="border-b border-[#E4DFD4] py-16">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#0E5A46]">
              Simple &amp; Accountable
            </div>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#141917] sm:text-3xl">
              How Bechedaw.com Works
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col rounded-2xl border border-[#E4DFD4] bg-white p-6"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0E5A46] text-xs font-extrabold text-white">
                  {item.step}
                </div>
                <h3 className="mt-4 text-base font-bold text-[#141917]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5B645F]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. WHY CHOOSE BECHEDAW.COM */}
      <section className="border-b border-[#E4DFD4] py-16">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#0E5A46]">
              Built for Community Trust
            </div>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#141917] sm:text-3xl">
              Why Choose Bechedaw.com?
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {WHY_CHOOSE.map((pillar) => (
              <div
                key={pillar.title}
                className="rounded-2xl border border-[#E4DFD4] bg-white p-5 transition-colors hover:border-[#0E5A46]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F2EE]">
                  {pillar.icon}
                </div>
                <h3 className="mt-4 text-sm font-bold text-[#141917]">{pillar.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5B645F]">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. DYNAMIC COMMUNITY TESTIMONIALS + SELLER CTA */}
      <section className="py-16">
        <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8">
          {testimonials.length > 0 && (
            <div className="mb-14">
              <div className="mb-8">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#0E5A46]">
                  Verified Delivered Orders
                </div>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#141917] sm:text-3xl">
                  What Our Community Says
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {testimonials.slice(0, 3).map((rev) => (
                  <div
                    key={rev._id}
                    className="flex flex-col rounded-2xl border border-[#E4DFD4] bg-white p-6"
                  >
                    <div className="flex items-center gap-0.5 text-[#C85A28]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-[#141917]">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                    <div className="mt-5 flex items-center gap-3 border-t border-[#EFECE5] pt-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E6F2EE] text-xs font-extrabold text-[#0E5A46]">
                        {(rev.reviewerId?.name || 'B').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[#141917]">
                          {rev.reviewerId?.name || 'Verified Buyer'}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-[#5B645F]">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#0E5A46]" />
                          Verified Purchase
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Seller CTA Band */}
          <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-[#10211B] p-8 text-white sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Turn unused items into verified sales.
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#B4C8C0] sm:text-base">
                Apply for a verified seller account in 2 minutes. Reach thousands of serious local
                buyers with moderated visibility and protected payouts.
              </p>
            </div>
            <Link href="/become-seller" className="shrink-0">
              <button
                type="button"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-extrabold text-[#10211B] transition-colors hover:bg-[#E6F2EE] cursor-pointer"
              >
                Become a Verified Seller <ArrowRight className="h-4 w-4" />
              </button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
