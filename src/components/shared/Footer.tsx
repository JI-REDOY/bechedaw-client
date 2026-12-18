'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, MapPin, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from './BrandLogo';
import { Button } from '@/components/ui/Button';

export function Footer() {
  const [email, setEmail] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please enter a valid email address.');
      return;
    }
    toast.success('Subscribed to Bechedaw.com weekly curated deals!');
    setEmail('');
  };

  return (
    <footer className="bg-[#101816] text-[#A9B5B0]">
      <div className="mx-auto max-w-[1260px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 border-b border-[#222F2B] pb-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <BrandLogo variant="dark" size="md" />
            <p className="mt-4 text-sm leading-relaxed text-[#A9B5B0]">
              Bangladesh&apos;s trusted community buy &amp; sell marketplace for pre-owned goods —
              with admin-verified sellers, moderated listings, and protected payments.
            </p>
            <div className="mt-5 space-y-2 text-xs text-[#91A39C]">
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#6EE7B7]" />
                <span>Road 11, Banani, Dhaka, Bangladesh</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#6EE7B7]" />
                <span>support@bechedaw.com</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#6EE7B7]" />
                <span>+880 9612-004820</span>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold text-white">Marketplace</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/listings" className="hover:text-[#6EE7B7] transition-colors">
                  Browse Listings
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-[#6EE7B7] transition-colors">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/become-seller" className="hover:text-[#6EE7B7] transition-colors">
                  Become a Seller
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#6EE7B7] transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Company Links */}
          <div>
            <h3 className="text-sm font-bold text-white">Company &amp; Trust</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/about" className="hover:text-[#6EE7B7] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[#6EE7B7] transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#6EE7B7] transition-colors">
                  Terms &amp; Privacy
                </Link>
              </li>
              <li>
                <Link href="/listings?featured=true" className="hover:text-[#6EE7B7] transition-colors">
                  Featured Listings
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h3 className="text-sm font-bold text-white">Stay Updated</h3>
            <p className="mt-4 text-sm leading-relaxed text-[#A9B5B0]">
              Get curated weekly second-hand deals from verified local sellers.
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Newsletter email address"
                suppressHydrationWarning
                className="h-10 min-w-0 flex-1 rounded-lg border border-[#2C3D38] bg-[#1A2622] px-3 text-sm text-white placeholder:text-[#748A82] focus:border-[#6EE7B7] focus:outline-none"
              />
              <Button type="submit" size="sm" className="h-10 shrink-0 px-4">
                Join
              </Button>
            </form>
          </div>
        </div>

        {/* Bottom Row with New X Logo */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 text-xs sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Bechedaw.com. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="X (formerly Twitter)"
              className="text-[#A9B5B0] hover:text-white transition-colors"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              Facebook
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
