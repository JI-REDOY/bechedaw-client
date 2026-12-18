import Link from 'next/link';
import { BadgeCheck, CreditCard, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-14 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--brand-text)]">
          About Bechedaw.com
        </div>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-[var(--ink)]">
          Rebuilding trust in community second-hand commerce.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[var(--muted)]">
          Buying and selling pre-owned products on informal social media groups leaves both buyers
          and sellers exposed to fake accounts, unverified conditions, and risky manual transfers.
          Bechedaw.com replaces that chaos with verified seller onboarding, admin-moderated
          listings, server-verified online checkout, and honest post-delivery reviews.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            icon: <BadgeCheck className="h-5 w-5 text-[var(--brand-text)]" />,
            title: 'Verified Sellers',
            desc: 'Every seller submits business details & NID documentation for admin approval.',
          },
          {
            icon: <ShieldCheck className="h-5 w-5 text-[var(--brand-text)]" />,
            title: 'Moderated Inventory',
            desc: 'Listings go through moderation before appearing in public search results.',
          },
          {
            icon: <CreditCard className="h-5 w-5 text-[var(--brand-text)]" />,
            title: 'Protected Checkout',
            desc: 'Stripe and SSLCommerz payments verified strictly on our backend servers.',
          },
          {
            icon: <Sparkles className="h-5 w-5 text-[var(--brand-text)]" />,
            title: 'AI Discovery',
            desc: 'Bechedaw Assistant recommends real live items tailored to budget and location.',
          },
        ].map((item) => (
          <div key={item.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-soft)]">
              {item.icon}
            </div>
            <h2 className="mt-4 text-base font-extrabold text-[var(--ink)]">{item.title}</h2>
            <p className="mt-1.5 text-sm text-[var(--muted)]">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-3xl bg-[var(--sidebar)] p-8 text-white sm:flex-row sm:items-center sm:p-10">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#6EE7B7]">
            <Users className="h-4 w-4" /> Built for Local Communities
          </div>
          <h2 className="mt-2 text-2xl font-extrabold">Ready to explore verified listings?</h2>
        </div>
        <div className="flex gap-3">
          <Link href="/listings">
            <Button variant="primary">Browse Listings</Button>
          </Link>
          <Link href="/become-seller">
            <Button variant="secondary">Start Selling</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
