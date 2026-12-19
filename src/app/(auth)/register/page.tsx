'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Store, Upload, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { ThemeToggle } from '@/components/shared/ThemeToggle';
import { LanguageToggle } from '@/components/shared/LanguageToggle';
import { Button } from '@/components/ui/Button';
import { authClient, fetchAndStoreJwt, setStoredJwt } from '@/lib/auth-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { tr } = useLanguage();

  const [roleChoice, setRoleChoice] = useState<'user' | 'seller'>('user');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error('Name and email are required.');
      return;
    }
    if (!PASSWORD_REGEX.test(password)) {
      toast.error(
        'Password must be at least 6 characters with at least one uppercase and one lowercase letter.',
      );
      return;
    }

    setLoading(true);
    try {
      setStoredJwt(null);
      const signUpPayload: Record<string, unknown> = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        image: profileImage.trim() || undefined,
        role: roleChoice,
        businessName: roleChoice === 'seller' ? businessName.trim() : '',
      };

      const res = await authClient.signUp.email(
        signUpPayload as Parameters<typeof authClient.signUp.email>[0],
      );

      if (res.error) {
        toast.error(res.error.message || 'Registration failed.');
        return;
      }

      await fetchAndStoreJwt();
      await refreshUser();

      if (roleChoice === 'seller') {
        toast.success('Seller account created! Status is Pending until admin approval.');
        router.push('/dashboard/seller');
      } else {
        toast.success('Account created! Welcome to Bechedaw.com.');
        router.push('/dashboard/user');
      }
    } catch {
      toast.error('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hero-bg relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="fixed right-4 top-4 flex items-center gap-2">
        <LanguageToggle compact />
        <ThemeToggle className="h-8 w-8" />
      </div>
      <div className="w-full max-w-lg rounded-[26px] border border-[var(--border)] bg-[var(--surface)] p-8 shadow-[var(--shadow-float)]">
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>

        <h1 className="mt-5 text-center text-2xl font-extrabold tracking-tight text-[var(--ink)]">
          {tr('Create your Bechedaw account', 'Bechedaw অ্যাকাউন্ট খুলুন')}
        </h1>
        <p className="mt-1 text-center text-sm text-[var(--muted)]">
          {tr(
            'Choose how you want to participate in our verified community marketplace.',
            'আপনি ক্রেতা নাকি বিক্রেতা হিসেবে যুক্ত হতে চান তা বেছে নিন।',
          )}
        </p>

        {/* Role Selector */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRoleChoice('user')}
            className={`rounded-2xl border-2 p-4 text-left transition-all cursor-pointer ${
              roleChoice === 'user'
                ? 'border-[var(--brand)] bg-[var(--brand-soft)]/70'
                : 'border-[var(--border)] bg-[var(--band)]'
            }`}
          >
            <ShoppingBag className="h-5 w-5 text-[var(--brand-text)]" />
            <div className="mt-2 text-sm font-extrabold text-[var(--ink)]">
              {tr('I want to Buy', 'আমি কিনতে চাই')}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              {tr('Active immediately', 'সাথে সাথেই সক্রিয়')}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setRoleChoice('seller')}
            className={`rounded-2xl border-2 p-4 text-left transition-all cursor-pointer ${
              roleChoice === 'seller'
                ? 'border-[var(--brand)] bg-[var(--brand-soft)]/70'
                : 'border-[var(--border)] bg-[var(--band)]'
            }`}
          >
            <Store className="h-5 w-5 text-[var(--brand-text)]" />
            <div className="mt-2 text-sm font-extrabold text-[var(--ink)]">
              {tr('I want to Sell', 'আমি বিক্রি করতে চাই')}
            </div>
            <div className="text-[11px] font-semibold text-[var(--accent)]">
              {tr('Requires Admin Approval', 'অ্যাডমিন অনুমোদন প্রয়োজন')}
            </div>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-bold text-[var(--muted)]">
              {tr('Full Name *', 'পুরো নাম *')}
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={tr('e.g., Rafiq Ahmed', 'যেমন: রফিক আহমেদ')}
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </div>

          {roleChoice === 'seller' && (
            <div>
              <label className="text-xs font-bold text-[var(--muted)]">
                {tr('Store / Business Name', 'দোকান / ব্যবসার নাম')}
              </label>
              <input
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder={tr('e.g., Dhaka Tech Vault', 'যেমন: ঢাকা টেক ভল্ট')}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-[var(--muted)]">
              {tr('Email Address *', 'ইমেইল ঠিকানা *')}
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
              {tr(
                'Password * (min 6 chars, 1 uppercase, 1 lowercase)',
                'পাসওয়ার্ড * (কমপক্ষে ৬ অক্ষর, ১টি বড় ও ১টি ছোট হাতের)',
              )}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tr('Create a strong password', 'একটি শক্তিশালী পাসওয়ার্ড দিন')}
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--muted)]">
              <Upload className="h-3.5 w-3.5" /> {tr('Profile Image URL (Optional)', 'প্রোফাইল ছবির লিংক (ঐচ্ছিক)')}
            </label>
            <input
              type="url"
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
            />
          </div>

          <Button size="lg" type="submit" disabled={loading} className="w-full">
            <UserPlus className="h-4 w-4" />
            {loading ? tr('Creating Account...', 'অ্যাকাউন্ট তৈরি হচ্ছে...') : tr('Create Account', 'অ্যাকাউন্ট খুলুন')}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--muted)]">
          {tr('Already registered?', 'আগেই অ্যাকাউন্ট আছে?')}{' '}
          <Link href="/login" className="font-bold text-[var(--brand-text)] hover:underline">
            {tr('Sign in', 'লগইন করুন')}
          </Link>
        </p>
      </div>
    </div>
  );
}
