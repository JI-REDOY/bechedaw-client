'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Lock, LogIn, Mail, Shield, ShoppingBag, Store } from 'lucide-react';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/AuthShell';
import { Button } from '@/components/ui/Button';
import { authClient, setStoredJwt } from '@/lib/auth-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { UserRole } from '@/types';

const DEMO_ACCOUNTS = [
  { label: 'Admin', bn: 'অ্যাডমিন', email: 'admin@bechedaw.com', pass: 'Admin123', icon: Shield },
  { label: 'Seller', bn: 'সেলার', email: 'seller@bechedaw.com', pass: 'Seller123', icon: Store },
  { label: 'Buyer', bn: 'ক্রেতা', email: 'buyer@bechedaw.com', pass: 'Buyer123', icon: ShoppingBag },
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

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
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
      toast.error(tr('Please enter your email and password.', 'ইমেইল ও পাসওয়ার্ড দিন।'));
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
        toast.error(
          result.error.message || tr('Invalid email or password.', 'ভুল ইমেইল বা পাসওয়ার্ড।'),
        );
        return;
      }

      const freshUser = await refreshUser();

      if (!freshUser) {
        toast.error(
          tr(
            'Could not verify session. Please check if your account is suspended.',
            'সেশন যাচাই করা যায়নি। অ্যাকাউন্টটি সক্রিয় আছে কি না দেখুন।',
          ),
        );
        return;
      }

      toast.success(tr(`Welcome back, ${freshUser.name}!`, `স্বাগতম, ${freshUser.name}!`));
      router.replace(getSafePostLoginPath(nextPath, freshUser.role));
    } catch {
      toast.error(
        tr(
          'Login failed. Please verify your credentials.',
          'লগইন ব্যর্থ হয়েছে। তথ্য যাচাই করে আবার চেষ্টা করুন।',
        ),
      );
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
      toast.error(
        tr(
          'Google social login is not configured on this server.',
          'এই সার্ভারে Google লগইন কনফিগার করা নেই।',
        ),
      );
    }
  };

  return (
    <AuthShell mode="login">
      <div className="text-center">
        <div className="mx-auto mb-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/20 bg-[var(--brand-soft)] px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.11em] text-[var(--brand-text)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
          {tr('Welcome Back', 'স্বাগতম')}
        </div>
        <h1 className="font-display text-[25px] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)] sm:text-[27px]">
          {tr('Sign in to your account', 'আপনার অ্যাকাউন্টে লগইন করুন')}
        </h1>
        <p className="mt-1 text-[13px] text-[var(--muted)]">
          {tr(
            'Access your orders, listings, wishlist, and live chats.',
            'অর্ডার, লিস্টিং, উইশলিস্ট ও লাইভ চ্যাট দেখুন।',
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label className="text-[11.5px] font-bold text-[var(--muted)]">
            {tr('Email Address', 'ইমেইল ঠিকানা')}
          </label>
          <div className="group relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--subtle)] transition-colors group-focus-within:text-[var(--brand-text)]" />
            <input
              type="email"
              required
              suppressHydrationWarning
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-[46px] w-full rounded-[14px] border border-[var(--border)] bg-[var(--band)]/75 pl-10 pr-3.5 text-sm font-medium text-[var(--ink)] shadow-[inset_0_1px_2px_rgba(16,37,33,0.03)] transition focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:outline-none focus:ring-4 focus:ring-[var(--brand)]/12"
            />
          </div>
        </div>

        <div>
          <label className="text-[11.5px] font-bold text-[var(--muted)]">
            {tr('Password', 'পাসওয়ার্ড')}
          </label>
          <div className="group relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--subtle)] transition-colors group-focus-within:text-[var(--brand-text)]" />
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tr('Enter your password', 'পাসওয়ার্ড লিখুন')}
              className="h-[46px] w-full rounded-[14px] border border-[var(--border)] bg-[var(--band)]/75 pl-10 pr-10 text-sm font-medium text-[var(--ink)] shadow-[inset_0_1px_2px_rgba(16,37,33,0.03)] transition focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:outline-none focus:ring-4 focus:ring-[var(--brand)]/12"
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              aria-label="Toggle password visibility"
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--muted)] transition hover:text-[var(--ink)]"
            >
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-1 inline-flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-gradient-to-r from-[#0D4B3F] to-[#136656] text-sm font-extrabold text-white shadow-[0_12px_26px_-10px_rgba(13,75,63,0.55)] transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60 dark:from-[#32C2A2] dark:to-[#28A98C] dark:text-[#06211B]"
        >
          <LogIn className="h-4 w-4" />
          {loading ? tr('Signing in...', 'লগইন হচ্ছে...') : tr('Sign in', 'লগইন করুন')}
        </button>
      </form>

      <div className="my-4 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--subtle)]">
        <div className="h-px flex-1 bg-[var(--border)]" />
        <span>{tr('or continue with', 'অথবা চালিয়ে যান')}</span>
        <div className="h-px flex-1 bg-[var(--border)]" />
      </div>

      <Button
        variant="secondary"
        className="h-[44px] w-full gap-2.5 rounded-[14px] border-[var(--border)] bg-[var(--surface)] font-bold shadow-xs hover:border-[var(--brand)]/40 hover:bg-[var(--band)]/70"
        onClick={handleGoogleLogin}
      >
        <GoogleIcon />
        {tr('Continue with Google', 'Google দিয়ে চালিয়ে যান')}
      </Button>

      {/* Quick Demo Credential Buttons */}
      <div className="mt-4 rounded-2xl border border-[var(--border)] bg-gradient-to-b from-[var(--band)]/90 to-[var(--surface)] p-3 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.09em] text-[var(--muted)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
            {tr('Quick Test Credentials', 'দ্রুত টেস্ট লগইন')}
          </span>
          <span className="text-[10px] font-semibold text-[var(--subtle)]">
            {tr('Tap to autofill', 'ক্লিকে অটোফিল')}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => {
            const Icon = acc.icon;
            const active = email === acc.email;
            return (
              <button
                key={acc.label}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition active:scale-[0.97] ${
                  active
                    ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-text)] shadow-[0_6px_14px_-8px_rgba(13,75,63,0.4)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--brand)]/50 hover:text-[var(--brand-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {lang === 'bn' ? acc.bn : acc.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-4 text-center text-[13px] text-[var(--muted)]">
        {tr('New to Bechedaw.com?', 'Bechedaw.com-এ নতুন?')}{' '}
        <Link href="/register" className="font-bold text-[var(--brand-text)] hover:underline">
          {tr('Create an account', 'অ্যাকাউন্ট খুলুন')}
        </Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginFormInner />
    </Suspense>
  );
}
