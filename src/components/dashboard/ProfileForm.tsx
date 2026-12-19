'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Clock,
  ExternalLink,
  FileCheck2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { VerifiedAvatarMark, VerifiedPill, VerifiedSeal } from '@/components/shared/VerifiedBadge';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch, uploadFileToServer } from '@/lib/api';
import { translateStatus } from '@/lib/i18n';

interface VerificationState {
  isIdentityVerified: boolean;
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  verificationRejectionReason: string;
  identityVerifiedAt: string | null;
  maskedNid: string;
  hasDocument: boolean;
}

export function ProfileForm({ showSellerFields = false }: { showSellerFields?: boolean }) {
  const { user, refreshUser } = useAuth();
  const { lang, tr } = useLanguage();
  const nidInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // NID Identity Verification State (for BOTH Buyers & Sellers)
  const [verifyState, setVerifyState] = useState<VerificationState>({
    isIdentityVerified: false,
    verificationStatus: 'unverified',
    verificationRejectionReason: '',
    identityVerifiedAt: null,
    maskedNid: '',
    hasDocument: false,
  });
  const [nidNumber, setNidNumber] = useState('');
  const [nidDocumentUrl, setNidDocumentUrl] = useState('');
  const [nidFileName, setNidFileName] = useState('');
  const [uploadingNid, setUploadingNid] = useState(false);
  const [submittingNid, setSubmittingNid] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setProfileImage(user.profileImage || '');
    setPhone(user.phone || '');
    setAddress(user.address || '');
    setBusinessName(user.businessName || '');
    setBusinessDescription(user.businessDescription || '');

    apiFetch<{ success: boolean; data: VerificationState }>('/users/me/verification')
      .then((res) => {
        if (res.data) setVerifyState(res.data);
      })
      .catch(() => {});
  }, [user]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadFileToServer(file, 'bechedaw/profiles');
      setProfileImage(url);
      toast.success(tr('Profile image uploaded!', 'প্রোফাইল ছবি আপলোড হয়েছে!'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Upload failed', 'আপলোড ব্যর্থ হয়েছে'));
    } finally {
      setUploading(false);
    }
  };

  const handleNidFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingNid(true);
    try {
      const url = await uploadFileToServer(file, 'bechedaw/nid');
      setNidDocumentUrl(url);
      setNidFileName(file.name);
      toast.success(tr('NID document uploaded securely!', 'NID ডকুমেন্ট নিরাপদে আপলোড হয়েছে!'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('NID upload failed', 'NID আপলোড ব্যর্থ হয়েছে'));
    } finally {
      setUploadingNid(false);
    }
  };

  const handleSubmitNid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nidNumber.trim().length < 6) {
      toast.error(tr('Enter a valid NID / Passport number (min 6 digits).', 'সঠিক NID বা পাসপোর্ট নম্বর লিখুন (কমপক্ষে ৬ অক্ষর)।'));
      return;
    }
    setSubmittingNid(true);
    try {
      await apiFetch('/users/me/verify-identity', {
        method: 'POST',
        body: JSON.stringify({
          nidNumber: nidNumber.trim(),
          nidDocumentUrl: nidDocumentUrl.trim(),
        }),
      });
      setVerifyState((prev) => ({
        ...prev,
        verificationStatus: 'pending',
        verificationRejectionReason: '',
        maskedNid: `${'•'.repeat(Math.max(0, nidNumber.trim().length - 4))}${nidNumber.trim().slice(-4)}`,
        hasDocument: Boolean(nidDocumentUrl),
      }));
      await refreshUser();
      toast.success(
        tr(
          'NID submitted for review! Admin will verify your identity shortly.',
          'NID যাচাইয়ের জন্য পাঠানো হয়েছে! অ্যাডমিন শিগগিরই অনুমোদন করবেন।',
        ),
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Submission failed', 'সাবমিট ব্যর্থ হয়েছে'));
    } finally {
      setSubmittingNid(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch('/users/me', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          profileImage,
          phone,
          address,
          ...(showSellerFields ? { businessName, businessDescription } : {}),
        }),
      });
      await refreshUser();
      toast.success(tr('Profile updated successfully!', 'প্রোফাইল আপডেট সম্পন্ন হয়েছে!'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : tr('Failed to update profile', 'আপডেট ব্যর্থ হয়েছে'));
    } finally {
      setSaving(false);
    }
  };

  const initials = (name || user?.name || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isVerified = Boolean(verifyState.isIdentityVerified || user?.isIdentityVerified);

  return (
    <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-[0.76fr_1.24fr]">
      {/* LEFT: Live Account Identity Card — DRAMATICALLY DISTINCT when Verified! */}
      <div
        className={`flex flex-col overflow-hidden rounded-[24px] bg-[var(--surface)] shadow-[var(--shadow-card)] transition-all ${
          isVerified
            ? 'border-2 border-[#F2B142]/70 ring-4 ring-[#F2B142]/10'
            : 'border border-[var(--border-soft)]'
        }`}
      >
        <div
          className={`relative w-full px-5 pt-4 ${
            isVerified
              ? 'panel-forest h-32 border-b border-[#F2B142]/35'
              : 'panel-forest h-24'
          }`}
        >
          {isVerified && (
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#F2B142]/18 blur-2xl" />
          )}

          <div className="relative z-10 flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#32C2A2]/25 bg-[#32C2A2]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#5CE0C1]">
                <BadgeCheck className="h-3 w-3" />{' '}
                {user?.role === 'admin'
                  ? tr('Admin', 'অ্যাডমিন')
                  : user?.role === 'seller'
                    ? tr('Seller', 'সেলার')
                    : tr('Buyer', 'ক্রেতা')}
                {user?.role === 'seller' && user?.sellerStatus
                  ? ` · ${translateStatus(user.sellerStatus, lang)}`
                  : ''}
              </span>
              {isVerified && (
                <VerifiedPill variant="dark" size="xs" label={tr('NID Verified', 'NID ভেরিফায়েড')} />
              )}
            </div>

            {isVerified && (
              <div className="hidden sm:block">
                <VerifiedSeal size={66} />
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col px-5 pb-5">
          <div className="-mt-10 flex items-end justify-between">
            <div className="relative">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt={name}
                  className={`h-20 w-20 rounded-full object-cover shadow-md ${
                    isVerified
                      ? 'border-4 border-[#F2B142] ring-2 ring-[#32C2A2]'
                      : 'border-4 border-[var(--surface)]'
                  }`}
                />
              ) : (
                <div
                  className={`flex h-20 w-20 items-center justify-center rounded-full bg-[var(--brand)] text-2xl font-extrabold text-[var(--brand-ink)] shadow-md ${
                    isVerified
                      ? 'border-4 border-[#F2B142] ring-2 ring-[#32C2A2]'
                      : 'border-4 border-[var(--surface)]'
                  }`}
                >
                  {initials}
                </div>
              )}
              {isVerified && (
                <VerifiedAvatarMark size="lg" className="absolute -bottom-0.5 -right-0.5" />
              )}
            </div>

            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 text-xs font-bold text-[var(--ink)] transition-colors hover:border-[var(--brand)]">
              <Upload className="h-3.5 w-3.5 text-[var(--brand-text)]" />
              {uploading ? tr('Uploading...', 'আপলোড হচ্ছে...') : tr('Change Photo', 'ছবি পরিবর্তন')}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-extrabold text-[var(--ink)]">
              {name || user?.name}
            </h2>
            {isVerified && (
              <VerifiedPill variant="gold" size="xs" label={tr('Verified Member', 'ভেরিফায়েড সদস্য')} />
            )}
          </div>
          {showSellerFields && businessName && (
            <div className="text-xs font-bold text-[var(--brand-text)]">{businessName}</div>
          )}

          {user?._id && (
            <Link
              href={`/users/${user._id}`}
              className="mt-1.5 inline-flex w-fit items-center gap-1 text-[11.5px] font-bold text-[var(--brand-text)] hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              {tr('View Public Profile', 'পাবলিক প্রোফাইল দেখুন')}
            </Link>
          )}

          <div className="mt-4 space-y-2.5 border-t border-[var(--border-soft)] pt-4 text-xs text-[var(--muted)]">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[var(--brand-text)]" />
              <span className="truncate">{user?.email}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[var(--brand-text)]" />
              <span>{phone || tr('No phone number added yet', 'ফোন নম্বর যোগ করা হয়নি')}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-[var(--brand-text)]" />
              <span className="truncate">{address || tr('No address added yet', 'ঠিকানা যোগ করা হয়নি')}</span>
            </div>
          </div>

          {showSellerFields && businessDescription && (
            <p className="mt-4 rounded-xl bg-[var(--band)] p-3 text-xs leading-relaxed text-[var(--muted)]">
              {businessDescription}
            </p>
          )}

          <div className="mt-auto pt-4">
            <div
              className={`panel-forest rounded-2xl p-4 text-white ${
                isVerified ? 'border border-[#F2B142]/40' : ''
              }`}
            >
              <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-[#F6CA70]">
                {tr('Trust & Identity Standing', 'বিশ্বস্ততা ও পরিচয়ের অবস্থা')}
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-[#A9C4BC]">{tr('NID Identity', 'NID পরিচয়')}</span>
                {isVerified ? (
                  <span className="inline-flex items-center gap-1 font-extrabold text-[#5CE0C1]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#F6CA70]" />
                    {tr('Verified Seal Active', 'ভেরিফায়েড সিল সক্রিয়')}
                  </span>
                ) : verifyState.verificationStatus === 'pending' ? (
                  <span className="font-bold text-[#F6CA70]">
                    {tr('Pending Review', 'পর্যালোচনায় আছে')}
                  </span>
                ) : (
                  <span className="font-bold text-[#CBD5E1]">
                    {tr('Unverified', 'ভেরিফায়েড নয়')}
                  </span>
                )}
              </div>
              {isVerified && verifyState.identityVerifiedAt && (
                <div className="mt-1 flex items-center justify-between text-[11px]">
                  <span className="text-[#A9C4BC]">{tr('Verified On', 'যাচাইয়ের তারিখ')}</span>
                  <span className="font-semibold text-white">
                    {new Date(verifyState.identityVerifiedAt).toLocaleDateString()}
                  </span>
                </div>
              )}
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="text-[#A9C4BC]">{tr('Security', 'নিরাপত্তা')}</span>
                <span className="font-bold text-white">
                  {tr('Protected JWT Session', 'সুরক্ষিত JWT সেশন')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: Editable Fields + Universal NID Verification Card */}
      <div className="flex flex-col gap-4">
        {/* NID Identity Verification Module (Works for BOTH Buyers & Sellers!) */}
        <div
          className={`rounded-[22px] p-5 shadow-[var(--shadow-card)] ${
            isVerified
              ? 'panel-forest border border-[#F2B142]/45 text-white'
              : 'border border-[var(--border-soft)] bg-[var(--surface)]'
          }`}
        >
          {isVerified ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <VerifiedSeal size={60} className="shrink-0" />
              <div className="min-w-0">
                <h3 className="font-display text-base font-extrabold text-white">
                  {tr('Your Identity is NID Verified!', 'আপনার পরিচয় NID যাচাইকৃত!')}
                </h3>
                <p className="mt-0.5 text-xs text-[#A9C4BC]">
                  {tr(
                    'Your profile, listings, and chats display the official Bechedaw Verified Seal for higher community trust.',
                    'বেশি আস্থার জন্য আপনার প্রোফাইল, লিস্টিং ও চ্যাটে অফিসিয়াল ভেরিফায়েড সিল দেখা যাচ্ছে।',
                  )}
                </p>
                {verifyState.maskedNid && (
                  <div className="mt-1 font-mono text-[11px] font-bold text-[#F6CA70]">
                    NID: {verifyState.maskedNid}
                  </div>
                )}
              </div>
            </div>
          ) : verifyState.verificationStatus === 'pending' ? (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF5E0] text-[#B4690E] dark:bg-[#312510] dark:text-[#F6CA70]">
                <Clock className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-sm font-extrabold text-[var(--ink)]">
                    {tr('NID Verification Under Admin Review', 'NID যাচাই অ্যাডমিন পর্যালোচনায় আছে')}
                  </h3>
                  <span className="rounded-full bg-[#FFF5E0] px-2 py-0.5 text-[10px] font-bold text-[#8A5200] dark:bg-[#312510] dark:text-[#F6CA70]">
                    {tr('Pending', 'অপেক্ষমাণ')}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {tr(
                    `Submitted ${verifyState.maskedNid ? `(NID: ${verifyState.maskedNid})` : ''}. Once approved, your profile transforms with the gold Verified Seal.`,
                    'আপনার তথ্য জমা হয়েছে। অনুমোদন হলেই প্রোফাইলে গোল্ডেন ভেরিফায়েড সিল চালু হবে।',
                  )}
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitNid} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-text)]">
                    <ShieldAlert className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-extrabold text-[var(--ink)]">
                      {tr('Verify Your Identity with NID (Buyer & Seller)', 'NID দিয়ে অ্যাকাউন্ট ভেরিফাই করুন')}
                    </h3>
                    <p className="text-[11.5px] text-[var(--muted)]">
                      {tr(
                        'Unlock the official gold Verified Seal & badge across your profile and listings.',
                        'প্রোফাইল ও লিস্টিংয়ে গোল্ডেন ভেরিফায়েড সিল ও ব্যাজ আনলক করুন।',
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {verifyState.verificationStatus === 'rejected' && (
                <div className="flex items-center gap-2 rounded-xl border border-[#FCA5A5]/60 bg-[#FEE2E2]/80 px-3 py-2 text-xs font-semibold text-[#B42318] dark:border-[#991B1B]/60 dark:bg-[#451A1A]/70 dark:text-[#FCA5A5]">
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>
                    {tr('Previous request rejected:', 'পূর্বের আবেদন বাতিল হয়েছে:')}{' '}
                    {verifyState.verificationRejectionReason || tr('Upload a clearer NID photo.', 'স্পষ্ট NID ছবি আপলোড করুন।')}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <label className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    {tr('NID / Passport Number *', 'NID / পাসপোর্ট নম্বর *')}
                  </label>
                  <input
                    required
                    value={nidNumber}
                    onChange={(e) => setNidNumber(e.target.value)}
                    placeholder={tr('e.g., 1998261029384', 'যেমন: 1998261029384')}
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3 text-xs font-semibold text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    {tr('NID Photo / PDF', 'NID ছবি / PDF')}
                  </label>
                  <input
                    ref={nidInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={handleNidFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingNid}
                    onClick={() => nidInputRef.current?.click()}
                    className="mt-1 flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--brand)]/50 bg-[var(--band)] px-3 text-xs font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-soft)] disabled:opacity-60"
                  >
                    {uploadingNid ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : nidDocumentUrl ? (
                      <FileCheck2 className="h-3.5 w-3.5" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span className="truncate">
                      {uploadingNid
                        ? tr('Uploading...', 'আপলোড হচ্ছে...')
                        : nidFileName || tr('Upload NID File', 'NID ফাইল দিন')}
                    </span>
                  </button>
                </div>

                <div className="flex items-end sm:col-span-3">
                  <Button
                    type="submit"
                    disabled={submittingNid || uploadingNid}
                    className="h-10 w-full text-xs"
                  >
                    {submittingNid ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {tr('Verify NID', 'যাচাইয়ে পাঠান')}
                      </>
                    )}
                  </Button>
                </div>
              </div>
              <p className="text-[10.5px] text-[var(--subtle)]">
                {tr(
                  'Private & encrypted: only platform admins can view your NID document — never shown publicly.',
                  'গোপন ও নিরাপদ: শুধু অ্যাডমিন আপনার NID ডকুমেন্ট দেখতে পারবেন — পাবলিকলি কখনো দেখানো হয় না।',
                )}
              </p>
            </form>
          )}
        </div>

        {/* Editable Contact Form */}
        <form
          onSubmit={handleSave}
          className="flex flex-1 flex-col justify-between gap-4 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
        >
          <div className="space-y-3.5">
            <div className="border-b border-[var(--border-soft)] pb-2.5">
              <h3 className="font-display text-base font-extrabold text-[var(--ink)]">
                {tr('Account & Contact Information', 'অ্যাকাউন্ট ও যোগাযোগের তথ্য')}
              </h3>
              <p className="text-xs text-[var(--muted)]">
                {tr(
                  'Keep your profile up to date for smoother delivery and community trust.',
                  'সহজ ডেলিভারি ও আস্থার জন্য আপনার তথ্য হালনাগাদ রাখুন।',
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {tr('Full Name *', 'পুরো নাম *')}
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {tr('Phone Number', 'ফোন নম্বর')}
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+8801XXXXXXXXX"
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {tr('Address', 'ঠিকানা')}
                </label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={tr('Street, Area, City', 'রাস্তা, এলাকা, শহর')}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {tr('Profile Image URL', 'প্রোফাইল ছবির লিংক')}
                </label>
                <input
                  type="url"
                  value={profileImage}
                  onChange={(e) => setProfileImage(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>

              {showSellerFields && (
                <>
                  <div className="border-t border-[var(--border-soft)] pt-3.5 sm:col-span-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      {tr('Business / Store Name', 'দোকান / ব্যবসার নাম')}
                    </label>
                    <input
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      {tr('Business Description', 'ব্যবসার বিবরণ')}
                    </label>
                    <textarea
                      rows={2}
                      value={businessDescription}
                      onChange={(e) => setBusinessDescription(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end border-t border-[var(--border-soft)] pt-3.5">
            <Button size="lg" type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? tr('Saving...', 'সংরক্ষণ হচ্ছে...') : tr('Save Changes', 'পরিবর্তন সংরক্ষণ')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
