'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingBag, Store, Upload, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';
import { authClient, fetchAndStoreJwt } from '@/lib/auth-client';
import { useAuth } from '@/components/providers/AuthProvider';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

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
    <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-4 py-12">
      <div className="w-full max-w-lg rounded-3xl border border-[#E4DFD4] bg-white p-8 shadow-sm">
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>

        <h1 className="mt-5 text-center text-2xl font-extrabold tracking-tight text-[#141917]">
          Create your Bechedaw account
        </h1>
        <p className="mt-1 text-center text-sm text-[#5B645F]">
          Choose how you want to participate in our verified community marketplace.
        </p>

        {/* Role Selector */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRoleChoice('user')}
            className={`rounded-2xl border-2 p-4 text-left transition-all cursor-pointer ${
              roleChoice === 'user'
                ? 'border-[#0E5A46] bg-[#E6F2EE]/60'
                : 'border-[#E4DFD4] bg-[#F7F5F0]'
            }`}
          >
            <ShoppingBag className="h-5 w-5 text-[#0E5A46]" />
            <div className="mt-2 text-sm font-extrabold text-[#141917]">I want to Buy</div>
            <div className="text-[11px] text-[#5B645F]">Active immediately</div>
          </button>

          <button
            type="button"
            onClick={() => setRoleChoice('seller')}
            className={`rounded-2xl border-2 p-4 text-left transition-all cursor-pointer ${
              roleChoice === 'seller'
                ? 'border-[#0E5A46] bg-[#E6F2EE]/60'
                : 'border-[#E4DFD4] bg-[#F7F5F0]'
            }`}
          >
            <Store className="h-5 w-5 text-[#0E5A46]" />
            <div className="mt-2 text-sm font-extrabold text-[#141917]">I want to Sell</div>
            <div className="text-[11px] text-[#C85A28] font-semibold">Requires Admin Approval</div>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-bold text-[#5B645F]">Full Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Rafiq Ahmed"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3.5 text-sm focus:border-[#0E5A46] focus:outline-none"
            />
          </div>

          {roleChoice === 'seller' && (
            <div>
              <label className="text-xs font-bold text-[#5B645F]">Store / Business Name</label>
              <input
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Dhaka Tech Vault"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3.5 text-sm focus:border-[#0E5A46] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-[#5B645F]">Email Address *</label>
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
            <label className="text-xs font-bold text-[#5B645F]">
              Password * (min 6 chars, 1 uppercase, 1 lowercase)
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Create a strong password"
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3.5 text-sm focus:border-[#0E5A46] focus:outline-none"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-bold text-[#5B645F]">
              <Upload className="h-3.5 w-3.5" /> Profile Image URL (Optional)
            </label>
            <input
              type="url"
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              className="mt-1.5 h-11 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3.5 text-sm focus:border-[#0E5A46] focus:outline-none"
            />
          </div>

          <Button size="lg" type="submit" disabled={loading} className="w-full">
            <UserPlus className="h-4 w-4" />
            {loading ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-[#5B645F]">
          Already registered?{' '}
          <Link href="/login" className="font-bold text-[#0E5A46] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
