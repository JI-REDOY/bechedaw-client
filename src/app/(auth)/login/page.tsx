'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LanguageToggle } from '@/components/shared/LanguageToggle';
import { Button } from '@/components/ui/Button';
import { authClient, setStoredJwt } from '@/lib/auth-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { UserRole } from '@/types';

const DEMO_ACCOUNTS = [
  { label: 'Admin', bn: 'অ্যাডমিন', email: 'admin@bechedaw.com', pass: 'Admin123' },
  { label: 'Seller', bn: 'সেলার', email: 'seller@bechedaw.com', pass: 'Seller123' },
  { label: 'Buyer', bn: 'ক্রেতা', email: 'buyer@bechedaw.com', pass: 'Buyer123' },
];

function getRoleDefaultDashboard(role: UserRole): string {
  if (role === 'admin') return '/dashboard/admin';
  if (role === 'seller') return '/dashboard/seller';
  return '/dashboard/user';
}

function getSafePostLoginPath(nextPath: string | null, role: UserRole): string {
  const fallback = getRoleDefaultDashboard(role);
  if (!nextPath || !nextPath.startsWith('/') || nextPath.startsWith('//')) {
    return fallback;
  }
  if (nextPath.startsWith('/dashboard/admin') && role !== 'admin') {
    return fallback;
  }
  if (nextPath.startsWith('/dashboard/seller') && role !== 'seller' && role !== 'admin') {
    return fallback;
  }
  if (nextPath === '/dashboard/user' && role !== 'user') {
    return fallback;
  }
  return nextPath;
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const { refreshUser } = useAuth();
  const { lang, tr } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      setStoredJwt(null);
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        toast.error(result.error.message || 'Invalid email or password.');
        return;
      }

      const freshUser = await refreshUser();

      if (!freshUser) {
        toast.error('Could not verify session. Please check if your account is suspended.');
        return;
      }

      toast.success(`Welcome back, ${freshUser.name}!`);
      router.replace(getSafePostLoginPath(nextPath, freshUser.role));
    } catch {
      toast.error('Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await authClient.signIn.social({
        provider: 'google',
        callbackURL: `${window.location.origin}/dashboard/user`,
      });
    } catch {
      toast.error('Google social login is not configured on this server.');
    }
  };

  return (
    <div className="hero-bg relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <LanguageToggle compact />
        <ThemeToggle className="h-8 w-8" />
      </div>
      <div className="w-full max-w-md rounded-[26px] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow-float)]">
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>

        <h1 className="mt-6 text-center text-2xl font-extrabold tracking-tight text-[var(--ink)]">
          {tr('Sign in to your account', 'আপনার অ্যাকাউন্টে লগইন করুন')}
        </h1>
        <p className="mt-1.5 text-center text-sm text-[var(--muted)]">
          {tr(
            'Access your orders, listings, wishlist, and real-time chats.',
            'অর্ডার, লিস্টিং, উইশলিস্ট ও লাইভ চ্যাট দেখুন।',
          )}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-bold text-[var(--muted)]">
              {tr('Email Address', 'ইমেইল ঠিকানা')}
            </label>
            <input
              type="email"
              required
              suppressHydrationWarning
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[var(--muted)]">
              {tr('Password', 'পাসওয়ার্ড')}
            </label>
            <div className="relative mt-1.5">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tr('Enter your password', 'পাসওয়ার্ড লিখুন')}
                className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] pl-3.5 pr-10 text-sm focus:border-[var(--brand)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] cursor-pointer"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button size="lg" type="submit" disabled={loading} className="w-full">
            <LogIn className="h-4 w-4" />
            {loading ? tr('Signing in...', 'লগইন হচ্ছে...') : tr('Log in', 'লগইন করুন')}
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[var(--subtle)]">
          <div className="h-px flex-1 bg-[var(--border)]" />
          <span>{tr('or', 'অথবা')}</span>
          <div className="h-px flex-1 bg-[var(--border)]" />
        </div>

        <Button variant="secondary" className="w-full" onClick={handleGoogleLogin}>
          {tr('Continue with Google', 'Google দিয়ে চালিয়ে যান')}
        </Button>

        {/* Quick Demo Credential Buttons */}
        <div className="mt-6 rounded-2xl border border-[var(--border-soft)] bg-[var(--surface-soft)] p-3.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--muted)]">
            {tr('Quick Test Credentials', 'দ্রুত টেস্ট লগইন')}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.label}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1.5 text-xs font-bold text-[var(--brand-text)] hover:border-[var(--brand)] hover:bg-[var(--brand-soft)] cursor-pointer"
              >
                {lang === 'bn' ? acc.bn : acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-[var(--muted)]">
          {tr('New to Bechedaw.com?', 'Bechedaw.com-এ নতুন?')}{' '}
          <Link href="/register" className="font-bold text-[var(--brand-text)] hover:underline">
            {tr('Create an account', 'অ্যাকাউন্ট খুলুন')}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormInner />
    </Suspense>
  );
}
