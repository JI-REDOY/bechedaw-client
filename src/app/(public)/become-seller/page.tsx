'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BadgeCheck, Clock, ShieldCheck, Store, Upload, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { apiFetch, uploadFileToServer } from '@/lib/api';
import type { SellerApplication } from '@/types';

export default function BecomeSellerPage() {
  const router = useRouter();
  const { user, isLoading, refreshUser } = useAuth();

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

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-xs font-bold text-[var(--brand-text)]">
          <Store className="h-3.5 w-3.5" /> Seller Onboarding
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--ink)]">
          Become a Verified Seller on Bechedaw.com
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          Submit your business profile and NID/verification document. Once approved by an admin, you
          unlock listing creation, sales analytics, and buyer messaging.
        </p>

        {isLoading || fetching ? (
          <div className="mt-8 h-40 animate-pulse rounded-2xl bg-[var(--band)]" />
        ) : !user ? (
          <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--band)] p-6 text-center">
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
          <div className="mt-8 rounded-2xl border border-[#F3D1BF] bg-[var(--accent-soft)]/60 p-6">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-[var(--accent)]">
              <Clock className="h-5 w-5" /> Application Under Admin Review
            </div>
            <p className="mt-2 text-sm text-[var(--muted)]">
              We received your seller request for{' '}
              <strong>{existingApp?.businessName || user.businessName || 'your store'}</strong>. You
              will receive an email &amp; notification as soon as an admin approves your account.
            </p>
            <Link href="/dashboard/user" className="mt-4 inline-block">
              <Button variant="secondary" size="sm">
                Back to Buyer Dashboard
              </Button>
            </Link>
          </div>
        ) : existingApp?.status === 'approved' ? (
          <div className="mt-8 rounded-2xl border border-[var(--brand)]/25 bg-[var(--brand-soft)] p-6">
            <div className="flex items-center gap-2 text-base font-extrabold text-[var(--brand-text)]">
              <BadgeCheck className="h-5 w-5" /> Seller Account Approved!
            </div>
            <Link href="/dashboard/seller" className="mt-4 inline-block">
              <Button>Open Seller Dashboard</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {existingApp?.status === 'rejected' && (
              <div className="rounded-xl border border-[#FECACA] bg-[#FEE2E2]/60 p-4 text-xs text-[#D92D20] dark:text-[#FCA5A5]">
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
              <label className="text-xs font-bold text-[var(--muted)]">Business / Store Name *</label>
              <input
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g., Dhanmondi Gadget Hub"
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[var(--muted)]">
                What do you plan to sell? (Business Description) *
              </label>
              <textarea
                required
                rows={4}
                value={businessDescription}
                onChange={(e) => setBusinessDescription(e.target.value)}
                placeholder="Describe the categories, condition quality, and your local delivery coverage..."
                className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-[var(--muted)]">
                NID Number or Verification Document (Upload or URL) *
              </label>
              <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row">
                <input
                  required
                  value={nidOrDocument}
                  onChange={(e) => setNidOrDocument(e.target.value)}
                  placeholder="Enter NID number or uploaded document URL"
                  className="h-11 flex-1 rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm focus:border-[var(--brand)] focus:outline-none"
                />
                <label className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] hover:bg-[var(--surface-soft)]">
                  <Upload className="h-4 w-4 text-[var(--brand-text)]" />
                  {uploading ? 'Uploading...' : 'Upload NID'}
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-[var(--brand-soft)]/70 p-3.5 text-xs text-[var(--brand-text)]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Your NID/document is visible strictly to platform administrators for seller safety.
            </div>

            <Button size="lg" type="submit" disabled={submitting} className="w-full sm:w-auto">
              {submitting ? 'Submitting Application...' : 'Submit Seller Application'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
