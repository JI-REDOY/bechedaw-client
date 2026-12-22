'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BadgeCheck, Clock, ShieldCheck, Store, Upload, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { apiFetch, uploadFileToServer } from '@/lib/api';
import type { SellerApplication } from '@/types';

export function BecomeSellerView({ embedded = false }: { embedded?: boolean }) {
  const router = useRouter();
  const { user, isLoading, refreshUser } = useAuth();
  const { tr } = useLanguage();

  const [existingApp, setExistingApp] = useState<SellerApplication | null>(null);
  const [fetching, setFetching] = useState(false);
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [nidOrDocument, setNidOrDocument] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (user.role === 'seller' && user.sellerStatus === 'approved') {
      router.replace('/dashboard/seller');
      return;
    }
    setFetching(true);
    apiFetch<{ success: boolean; data: { application: SellerApplication | null } }>(
      '/seller-applications/me',
    )
      .then((res) => setExistingApp(res.data.application))
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [user, router]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadFileToServer(file, 'bechedaw/nid');
      setNidOrDocument(url);
      toast.success('Document uploaded to Cloudinary!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed — paste a document URL or NID number instead.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim() || !businessDescription.trim() || !nidOrDocument.trim()) {
      toast.error('Please fill in all fields.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ success: boolean; data: SellerApplication; message: string }>(
        '/seller-applications',
        {
          method: 'POST',
          body: JSON.stringify({ businessName, businessDescription, nidOrDocument }),
        },
      );
      setExistingApp(res.data);
      toast.success(res.message);
      await refreshUser();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  const wrapperClass = embedded
    ? 'w-full'
    : 'mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8';

  return (
    <div className={wrapperClass}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[0.78fr_1.22fr]">
        {/* Left Forest Onboarding Guide */}
        <div className="panel-forest flex flex-col justify-between rounded-[22px] p-6 text-white shadow-[var(--shadow-card)] sm:p-7">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#32C2A2]/30 bg-[#32C2A2]/15 px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[#5CE0C1]">
              <Store className="h-3.5 w-3.5" /> {tr('Seller Onboarding', 'সেলার অনবোর্ডিং')}
            </div>
            <h2 className="font-display mt-4 text-2xl font-extrabold leading-tight tracking-tight sm:text-[26px]">
              {tr('Sell with trust across Bangladesh.', 'পুরো বাংলাদেশে আস্থার সাথে বিক্রি করুন।')}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#A9C4BC]">
              {tr(
                'Verified sellers unlock listing creation, live sales analytics, direct buyer chat, and instant payout tracking.',
                'ভেরিফায়েড সেলাররা পাবেন লিস্টিং পোস্ট, লাইভ বিক্রির হিসাব, ক্রেতার সাথে চ্যাট ও নিরাপদ পেমেন্ট ট্র্যাকিং।',
              )}
            </p>

            <ul className="mt-6 space-y-3 border-t border-white/10 pt-5 text-xs text-[#D5E6E1]">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#32C2A2]/20 text-[10px] font-extrabold text-[#5CE0C1]">1</span>
                <span>{tr('Submit your store name, category plans, and NID document.', 'স্টোরের নাম, ব্যবসার বিবরণ ও এনআইডি আপলোড করুন।')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#32C2A2]/20 text-[10px] font-extrabold text-[#5CE0C1]">2</span>
                <span>{tr('Platform admins review applications quickly to prevent scams.', 'প্রতারণা রোধে অ্যাডমিন দ্রুত আবেদন যাচাই করবেন।')}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F2B142]/25 text-[10px] font-extrabold text-[#F6CA70]">3</span>
                <span>{tr('Start listing items and receiving protected Stripe / SSLCommerz orders.', 'পণ্য লিস্ট করে নিরাপদ Stripe ও SSLCommerz অর্ডার নিন।')}</span>
              </li>
            </ul>
          </div>

          <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] p-3.5 text-xs text-[#A9C4BC]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#5CE0C1]" />
            <span>{tr('Your NID is strictly private and visible only to platform admins.', 'আপনার এনআইডি শুধুমাত্র অ্যাডমিন দেখতে পারবেন।')}</span>
          </div>
        </div>

        {/* Right Application Card */}
        <div className="rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-7">
          <h3 className="font-display text-lg font-extrabold text-[var(--ink)]">
            {tr('Seller Verification Application', 'সেলার ভেরিফিকেশন আবেদন')}
          </h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {tr('Complete the form below to request Verified Seller privileges.', 'ভেরিফায়েড সেলার হতে নিচের ফর্মটি পূরণ করুন।')}
          </p>

          {isLoading || fetching ? (
            <div className="mt-6 h-48 animate-pulse rounded-2xl bg-[var(--band)]" />
          ) : !user ? (
            <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--band)] p-6 text-center">
              <p className="text-sm font-bold text-[var(--ink)]">
                Sign in or register as a seller to submit your verification application.
              </p>
              <div className="mt-4 flex justify-center gap-3">
                <Link href="/login?next=/become-seller">
                  <Button variant="secondary">Log in</Button>
                </Link>
                <Link href="/register">
                  <Button>Register as Seller</Button>
                </Link>
              </div>
            </div>
          ) : existingApp?.status === 'pending' ||
            (user.role === 'seller' && user.sellerStatus === 'pending') ? (
            <div className="mt-6 rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-soft)]/50 p-6">
              <div className="flex items-center gap-2.5 text-base font-extrabold text-[var(--accent)]">
                <Clock className="h-5 w-5" /> Application Under Admin Review
              </div>
              <p className="mt-2 text-sm text-[var(--muted)]">
                We received your seller request for{' '}
                <strong className="text-[var(--ink)]">
                  {existingApp?.businessName || user.businessName || 'your store'}
                </strong>
                . You will receive an email &amp; notification as soon as an admin approves your account.
              </p>
              <Link href="/dashboard/user" className="mt-4 inline-block">
                <Button variant="secondary" size="sm">
                  Back to Buyer Dashboard
                </Button>
              </Link>
            </div>
          ) : existingApp?.status === 'approved' && user.role === 'seller' && user.sellerStatus === 'approved' ? (
            <div className="mt-6 rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-6">
              <div className="flex items-center gap-2 text-base font-extrabold text-[var(--brand-text)]">
                <BadgeCheck className="h-5 w-5" /> Seller Account Approved!
              </div>
              <Link href="/dashboard/seller" className="mt-4 inline-block">
                <Button>Open Seller Dashboard</Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {user.role === 'user' && user.isIdentityVerified && (
                <div className="rounded-xl border border-[var(--brand)]/25 bg-[var(--brand-soft)]/70 p-4 text-xs text-[var(--brand-text)]">
                  <div className="flex items-center gap-1.5 font-bold">
                    <BadgeCheck className="h-4 w-4" />{' '}
                    {tr('Verified Buyer Account', 'ভেরিফায়েড ক্রেতা অ্যাকাউন্ট')}
                  </div>
                  <p className="mt-1 text-[var(--ink)]/80">
                    {tr(
                      'Your NID verification is already active. You can submit a new seller application below anytime.',
                      'আপনার NID যাচাই এখনো সক্রিয় আছে। আপনি যেকোনো সময় নিচে নতুন করে সেলার হওয়ার আবেদন করতে পারবেন।',
                    )}
                  </p>
                </div>
              )}
              {existingApp?.status === 'rejected' && (
                <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2]/60 p-4 text-xs text-[#D92D20] dark:border-[#7F1D1D] dark:bg-[#450A0A]/40 dark:text-[#FCA5A5]">
                  <div className="flex items-center gap-1.5 font-bold">
                    <XCircle className="h-4 w-4" /> Previous Application Rejected
                  </div>
                  {existingApp.rejectionReason && (
                    <p className="mt-1">Reason: {existingApp.rejectionReason}</p>
                  )}
                  <p className="mt-1">You may update your details and reapply below.</p>
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {tr('Business / Store Name *', 'দোকান / ব্যবসার নাম *')}
                </label>
                <input
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder={tr('e.g., Dhanmondi Gadget Hub', 'যেমন: ধানমন্ডি গ্যাজেট হাব')}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {tr('Business Description *', 'ব্যবসার বিবরণ *')}
                </label>
                <textarea
                  required
                  rows={4}
                  value={businessDescription}
                  onChange={(e) => setBusinessDescription(e.target.value)}
                  placeholder={tr(
                    'Describe the categories, condition quality, and your local delivery coverage...',
                    'কোন ধরনের পণ্য বিক্রি করবেন এবং ডেলিভারি এলাকা লিখুন...',
                  )}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  {tr('NID Number or Verification Document *', 'এনআইডি নম্বর বা ভেরিফিকেশন ডকুমেন্ট *')}
                </label>
                <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                  <input
                    required
                    value={nidOrDocument}
                    onChange={(e) => setNidOrDocument(e.target.value)}
                    placeholder={tr('Enter NID number or document URL', 'এনআইডি নম্বর বা ডকুমেন্ট লিংক লিখুন')}
                    className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  />
                  <label className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-4 text-xs font-bold text-[var(--ink)] hover:border-[var(--brand)]">
                    <Upload className="h-4 w-4 text-[var(--brand-text)]" />
                    {uploading ? tr('Uploading...', 'আপলোড হচ্ছে...') : tr('Upload NID', 'এনআইডি আপলোড')}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end border-t border-[var(--border-soft)] pt-4">
                <Button size="lg" type="submit" disabled={submitting} className="w-full sm:w-auto">
                  {submitting
                    ? tr('Submitting Application...', 'আবেদন পাঠানো হচ্ছে...')
                    : tr('Submit Seller Application', 'আবেদন জমা দিন')}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
