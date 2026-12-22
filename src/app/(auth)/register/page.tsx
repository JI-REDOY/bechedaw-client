'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Check,
  Eye,
  EyeOff,
  Link2,
  Lock,
  Mail,
  ShoppingBag,
  Store,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { AuthShell } from '@/components/auth/AuthShell';
import { apiFetch, uploadFileToServer } from '@/lib/api';
import { authClient, fetchAndStoreJwt, setStoredJwt } from '@/lib/auth-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const { tr } = useLanguage();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [roleChoice, setRoleChoice] = useState<'user' | 'seller'>('user');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [businessName, setBusinessName] = useState('');

  // Local device upload OR optional URL fallback
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [profileImageUrl, setProfileImageUrl] = useState('');
  const [loading, setLoading] = useState(false);

  // Clean up object URLs on change/unmount
  useEffect(() => {
    return () => {
      if (avatarPreview && avatarPreview.startsWith('blob:')) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const handleSelectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error(
        tr('Please pick a JPG, PNG, or WebP image.', 'অনুগ্রহ করে JPG, PNG বা WebP ছবি নির্বাচন করুন।'),
      );
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(tr('Image must be 5MB or smaller.', 'ছবির আকার ৫MB বা তার কম হতে হবে।'));
      e.target.value = '';
      return;
    }

    if (avatarPreview && avatarPreview.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setProfileImageUrl('');
    setShowUrlInput(false);
  };

  const clearAvatar = () => {
    if (avatarPreview && avatarPreview.startsWith('blob:')) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarFile(null);
    setAvatarPreview('');
    setProfileImageUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const hasMinLen = password.length >= 6;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const strengthScore = Number(hasMinLen) + Number(hasUpper) + Number(hasLower);
  const displayAvatar = avatarPreview || profileImageUrl.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error(tr('Name and email are required.', 'নাম ও ইমেইল অবশ্যই দিতে হবে।'));
      return;
    }
    if (!PASSWORD_REGEX.test(password)) {
      toast.error(
        tr(
          'Password must be at least 6 characters with at least one uppercase and one lowercase letter.',
          'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে এবং ১টি বড় ও ১টি ছোট হাতের অক্ষর থাকতে হবে।',
        ),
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
        image: !avatarFile && profileImageUrl.trim() ? profileImageUrl.trim() : undefined,
        role: roleChoice,
        businessName: roleChoice === 'seller' ? businessName.trim() : '',
      };

      const res = await authClient.signUp.email(
        signUpPayload as Parameters<typeof authClient.signUp.email>[0],
      );

      if (res.error) {
        toast.error(res.error.message || tr('Registration failed.', 'রেজিস্ট্রেশন ব্যর্থ হয়েছে।'));
        return;
      }

      await fetchAndStoreJwt();

      // Upload local device photo securely after authentication (protects /api/upload with requireAuth)
      if (avatarFile) {
        try {
          const uploadedUrl = await uploadFileToServer(avatarFile, 'bechedaw/avatars');
          await apiFetch('/users/me', {
            method: 'PATCH',
            body: JSON.stringify({ profileImage: uploadedUrl }),
          });
        } catch {
          toast.warning(
            tr(
              'Account created, but profile photo could not be uploaded. You can update it in Profile Settings.',
              'অ্যাকাউন্ট খোলা হয়েছে, কিন্তু ছবি আপলোড হয়নি। প্রোফাইল সেটিংস থেকে পরে যুক্ত করতে পারবেন।',
            ),
          );
        }
      }

      await refreshUser();

      if (roleChoice === 'seller') {
        toast.success(
          tr(
            'Seller account created! Status is Pending until admin approval.',
            'সেলার অ্যাকাউন্ট খোলা হয়েছে! অ্যাডমিন অনুমোদনের পর সক্রিয় হবে।',
          ),
        );
        router.push('/dashboard/seller');
      } else {
        toast.success(
          tr(
            'Account created! Welcome to Bechedaw.com.',
            'অ্যাকাউন্ট তৈরি হয়েছে! Bechedaw.com-এ স্বাগতম।',
          ),
        );
        router.push('/dashboard/user');
      }
    } catch {
      toast.error(
        tr('Registration failed. Please try again.', 'রেজিস্ট্রেশন ব্যর্থ হয়েছে। আবার চেষ্টা করুন।'),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell mode="register">
      <div className="text-center">
        <div className="mx-auto mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand)]/20 bg-[var(--brand-soft)] px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.11em] text-[var(--brand-text)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F2B142]" />
          {tr('Join Bechedaw', 'যুক্ত হোন')}
        </div>
        <h1 className="font-display text-[23px] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)] sm:text-[25px]">
          {tr('Create your account', 'Bechedaw অ্যাকাউন্ট খুলুন')}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-[var(--muted)]">
          {tr(
            'Join Bangladesh’s verified pre-owned marketplace.',
            'বাংলাদেশের ভেরিফায়েড পুরোনো পণ্যের মার্কেটপ্লেসে যুক্ত হন।',
          )}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
        {/* Compact Local Avatar Uploader (PC / Mobile Device Picker + Optional URL) */}
        <div className="rounded-2xl border border-[var(--border)] bg-gradient-to-r from-[var(--brand-soft)]/45 via-[var(--band)]/80 to-[var(--surface)] p-2.5 shadow-xs">
          <div className="flex items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelectFile}
              className="hidden"
              aria-label="Upload profile photo"
            />
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`group relative flex h-14 w-14 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 transition ${
                  displayAvatar
                    ? 'border-[var(--brand)] bg-[var(--surface)]'
                    : 'border-dashed border-[var(--brand)]/50 bg-[var(--surface)] hover:border-[var(--brand)]'
                }`}
                title={tr('Choose photo from device', 'ডিভাইস থেকে ছবি নিন')}
              >
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-5 w-5 text-[var(--brand-text)] transition group-hover:scale-110" />
                )}
              </button>
              {displayAvatar && (
                <button
                  type="button"
                  onClick={clearAvatar}
                  aria-label="Remove photo"
                  className="absolute -right-1 -top-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-[#D92D20] text-white shadow-sm hover:opacity-90"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--ink)] transition hover:border-[var(--brand)] hover:text-[var(--brand-text)]"
                >
                  <Upload className="h-3.5 w-3.5 text-[var(--brand-text)]" />
                  {avatarFile
                    ? tr('Change photo', 'ছবি পাল্টান')
                    : tr('Upload from device', 'ডিভাইস থেকে ছবি দিন')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowUrlInput((s) => !s)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[var(--muted)] transition hover:text-[var(--brand-text)]"
                >
                  <Link2 className="h-3 w-3" />
                  {showUrlInput ? tr('Hide URL', 'লিংক লুকান') : tr('or URL', 'বা লিংক')}
                </button>
              </div>
              <p className="mt-1 truncate text-[10.5px] text-[var(--subtle)]">
                {avatarFile
                  ? `${avatarFile.name} · ${(avatarFile.size / 1024).toFixed(0)} KB`
                  : tr('Optional · JPG, PNG, WebP (max 5MB)', 'ঐচ্ছিক · JPG, PNG, WebP (সর্বোচ্চ ৫MB)')}
              </p>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {showUrlInput && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16 }}
                className="overflow-hidden"
              >
                <input
                  type="url"
                  value={profileImageUrl}
                  onChange={(e) => {
                    setAvatarFile(null);
                    if (avatarPreview.startsWith('blob:')) URL.revokeObjectURL(avatarPreview);
                    setAvatarPreview('');
                    setProfileImageUrl(e.target.value);
                  }}
                  placeholder="https://images.unsplash.com/..."
                  className="mt-2 h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setRoleChoice('user')}
            className={`relative flex cursor-pointer items-center gap-2.5 rounded-[14px] border-[1.5px] py-2.5 pl-3 pr-7 text-left transition active:scale-[0.99] ${
              roleChoice === 'user'
                ? 'border-[var(--brand)] bg-gradient-to-br from-[var(--brand-soft)]/85 to-[var(--surface)] shadow-[0_8px_18px_-12px_rgba(13,75,63,0.45)]'
                : 'border-[var(--border)] bg-[var(--band)]/75 hover:border-[var(--brand)]/40'
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)] text-[var(--brand-text)] shadow-xs">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold leading-tight text-[var(--ink)]">
                {tr('Buy', 'কিনতে চাই')}
              </div>
              <div className="text-[10px] text-[var(--muted)]">
                {tr('Instant access', 'সাথে সাথেই সক্রিয়')}
              </div>
            </div>
            {roleChoice === 'user' && (
              <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--brand)] text-[var(--brand-ink)]">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setRoleChoice('seller')}
            className={`relative flex cursor-pointer items-center gap-2.5 rounded-[14px] border-[1.5px] py-2.5 pl-3 pr-7 text-left transition active:scale-[0.99] ${
              roleChoice === 'seller'
                ? 'border-[var(--brand)] bg-gradient-to-br from-[var(--brand-soft)]/85 to-[var(--surface)] shadow-[0_8px_18px_-12px_rgba(13,75,63,0.45)]'
                : 'border-[var(--border)] bg-[var(--band)]/75 hover:border-[var(--brand)]/40'
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)] text-[var(--brand-text)] shadow-xs">
              <Store className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold leading-tight text-[var(--ink)]">
                {tr('Sell', 'বিক্রি করতে চাই')}
              </div>
              <div className="text-[10px] font-semibold text-[#9A650A] dark:text-[#F6CA70]">
                {tr('Admin approval', 'অ্যাডমিন অনুমোদন')}
              </div>
            </div>
            {roleChoice === 'seller' && (
              <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--brand)] text-[var(--brand-ink)]">
                <Check className="h-2.5 w-2.5 stroke-[3]" />
              </span>
            )}
          </button>
        </div>

        {/* Name + Email 2-col row */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label className="text-[11px] font-bold text-[var(--muted)]">
              {tr('Full Name *', 'পুরো নাম *')}
            </label>
            <div className="group relative mt-1">
              <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)] transition-colors group-focus-within:text-[var(--brand-text)]" />
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr('Rafiq Ahmed', 'রফিক আহমেদ')}
                className="h-[42px] w-full rounded-[13px] border border-[var(--border)] bg-[var(--band)]/75 pl-9 pr-3 text-xs font-medium text-[var(--ink)] transition focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:outline-none focus:ring-4 focus:ring-[var(--brand)]/12"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold text-[var(--muted)]">
              {tr('Email Address *', 'ইমেইল ঠিকানা *')}
            </label>
            <div className="group relative mt-1">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)] transition-colors group-focus-within:text-[var(--brand-text)]" />
              <input
                type="email"
                required
                suppressHydrationWarning
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-[42px] w-full rounded-[13px] border border-[var(--border)] bg-[var(--band)]/75 pl-9 pr-3 text-xs font-medium text-[var(--ink)] transition focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:outline-none focus:ring-4 focus:ring-[var(--brand)]/12"
              />
            </div>
          </div>
        </div>

        {/* Store Name (Seller only) */}
        <AnimatePresence initial={false}>
          {roleChoice === 'seller' && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.16 }}
              className="overflow-hidden"
            >
              <label className="text-[11px] font-bold text-[var(--muted)]">
                {tr('Store / Business Name', 'দোকান / ব্যবসার নাম')}
              </label>
              <div className="group relative mt-1">
                <Store className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)] transition-colors group-focus-within:text-[var(--brand-text)]" />
                <input
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder={tr('e.g., Dhaka Tech Vault', 'যেমন: ঢাকা টেক ভল্ট')}
                  className="h-[42px] w-full rounded-[13px] border border-[var(--border)] bg-[var(--band)]/75 pl-9 pr-3 text-xs font-medium text-[var(--ink)] transition focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:outline-none focus:ring-4 focus:ring-[var(--brand)]/12"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Password + Live Strength Bar & Rule Pills */}
        <div>
          <label className="text-[11px] font-bold text-[var(--muted)]">
            {tr('Password *', 'পাসওয়ার্ড *')}
          </label>
          <div className="group relative mt-1">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--subtle)] transition-colors group-focus-within:text-[var(--brand-text)]" />
            <input
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tr('Create a strong password', 'শক্তিশালী পাসওয়ার্ড দিন')}
              className="h-[42px] w-full rounded-[13px] border border-[var(--border)] bg-[var(--band)]/75 pl-9 pr-9 text-xs font-medium text-[var(--ink)] transition focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:outline-none focus:ring-4 focus:ring-[var(--brand)]/12"
            />
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              aria-label="Toggle password visibility"
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[var(--muted)] transition hover:text-[var(--ink)]"
            >
              {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-1">
            {[1, 2, 3].map((step) => (
              <span
                key={step}
                className={`h-1 rounded-full transition-all duration-200 ${
                  strengthScore >= step
                    ? strengthScore === 3
                      ? 'bg-[#2AAD80]'
                      : strengthScore === 2
                        ? 'bg-[#F2B142]'
                        : 'bg-[var(--brand)]/60'
                    : 'bg-[var(--border)]'
                }`}
              />
            ))}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {[
              { ok: hasMinLen, en: '6+ chars', bn: '৬+ অক্ষর' },
              { ok: hasUpper, en: '1 uppercase (A–Z)', bn: 'বড় হাতের (A–Z)' },
              { ok: hasLower, en: '1 lowercase (a–z)', bn: 'ছোট হাতের (a–z)' },
            ].map((rule) => (
              <span
                key={rule.en}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold transition ${
                  rule.ok
                    ? 'bg-[var(--brand-soft)] text-[var(--brand-text)]'
                    : 'bg-[var(--band)] text-[var(--subtle)]'
                }`}
              >
                <Check className={`h-2.5 w-2.5 ${rule.ok ? 'opacity-100' : 'opacity-35'}`} />
                {tr(rule.en, rule.bn)}
              </span>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-1 inline-flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-gradient-to-r from-[#0D4B3F] to-[#136656] text-sm font-extrabold text-white shadow-[0_12px_26px_-10px_rgba(13,75,63,0.55)] transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60 dark:from-[#32C2A2] dark:to-[#28A98C] dark:text-[#06211B]"
        >
          <UserPlus className="h-4 w-4" />
          {loading
            ? tr('Creating Account...', 'অ্যাকাউন্ট তৈরি হচ্ছে...')
            : tr('Create Account', 'অ্যাকাউন্ট খুলুন')}
        </button>
      </form>

      <p className="mt-3.5 text-center text-[13px] text-[var(--muted)]">
        {tr('Already registered?', 'আগেই অ্যাকাউন্ট আছে?')}{' '}
        <Link href="/login" className="font-bold text-[var(--brand-text)] hover:underline">
          {tr('Sign in', 'লগইন করুন')}
        </Link>
      </p>
    </AuthShell>
  );
}
