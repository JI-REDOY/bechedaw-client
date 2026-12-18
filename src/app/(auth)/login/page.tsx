'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';
import { authClient, fetchAndStoreJwt } from '@/lib/auth-client';
import { useAuth } from '@/components/providers/AuthProvider';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@bechedaw.com', pass: 'Admin123' },
  { label: 'Seller', email: 'seller@bechedaw.com', pass: 'Seller123' },
  { label: 'Buyer', email: 'buyer@bechedaw.com', pass: 'Buyer123' },
];

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const { refreshUser } = useAuth();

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
      const result = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        toast.error(result.error.message || 'Invalid email or password.');
        return;
      }

      await fetchAndStoreJwt();
      const freshUser = await refreshUser();

      if (!freshUser) {
        toast.error('Could not verify session. Please check if your account is suspended.');
        return;
      }

      toast.success(`Welcome back, ${freshUser.name}!`);
      if (nextPath) {
        router.push(nextPath);
      } else if (freshUser.role === 'admin') {
        router.push('/dashboard/admin');
      } else if (freshUser.role === 'seller') {
        router.push('/dashboard/seller');
      } else {
        router.push('/dashboard/user');
      }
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
    <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-[#E4DFD4] bg-white p-8 shadow-sm">
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>

        <h1 className="mt-6 text-center text-2xl font-extrabold tracking-tight text-[#141917]">
          Sign in to your account
        </h1>
        <p className="mt-1.5 text-center text-sm text-[#5B645F]">
          Access your orders, listings, wishlist, and real-time chats.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-bold text-[#5B645F]">Email Address</label>
            <input
              type="email"
              required
              suppressHydrationWarning
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3.5 text-sm focus:border-[#0E5A46] focus:outline-none"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-[#5B645F]">Password</label>
            <div className="relative mt-1.5">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] pl-3.5 pr-10 text-sm focus:border-[#0E5A46] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B645F] cursor-pointer"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button size="lg" type="submit" disabled={loading} className="w-full">
            <LogIn className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Log in'}
          </Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[#7A847E]">
          <div className="h-px flex-1 bg-[#E4DFD4]" />
          <span>or</span>
          <div className="h-px flex-1 bg-[#E4DFD4]" />
        </div>

        <Button variant="secondary" className="w-full" onClick={handleGoogleLogin}>
          Continue with Google
        </Button>

        {/* Quick Demo Credential Buttons */}
        <div className="mt-6 rounded-2xl border border-[#EFECE5] bg-[#FAF9F6] p-3.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#5B645F]">
            Quick Test Credentials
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
                className="rounded-lg border border-[#E4DFD4] bg-white py-1.5 text-xs font-bold text-[#0E5A46] hover:border-[#0E5A46] hover:bg-[#E6F2EE] cursor-pointer"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-[#5B645F]">
          New to Bechedaw.com?{' '}
          <Link href="/register" className="font-bold text-[#0E5A46] hover:underline">
            Create an account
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
