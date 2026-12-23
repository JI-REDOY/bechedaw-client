'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Ban, Check, Eye, FileText, MessageSquare, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { AdminMemberDetailModal } from '@/components/dashboard/AdminMemberDetailModal';
import {
  DocumentPreviewModal,
  type DocPreviewTarget,
} from '@/components/dashboard/DocumentPreviewModal';
import { VerifiedPill } from '@/components/shared/VerifiedBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useLiveRefresh } from '@/hooks/useLiveRefresh';
import { toBanglaDigits } from '@/lib/i18n';
import type { SellerApplication, User } from '@/types';

function IdentityCell({
  user,
  appId,
  fallbackDoc,
  onPreview,
  tr,
}: {
  user?: Partial<User>;
  appId?: string;
  fallbackDoc?: string;
  onPreview: (target: DocPreviewTarget) => void;
  tr: (en: string, bn: string) => string;
}) {
  const openUserDoc = () => {
    if (!user?._id || !user.nidDocumentUrl) return;
    onPreview({
      title: `${user.name || user.businessName || 'Member'} — ${tr('NID Document', 'NID ডকুমেন্ট')}`,
      subtitle: `${user.email || ''}${user.nidNumber ? ` · NID: ${user.nidNumber}` : ''}`,
      apiPath: `/users/admin/${user._id}/nid-document`,
      isPdf: user.nidDocumentUrl.toLowerCase().includes('.pdf'),
    });
  };

  if (user?.isIdentityVerified || user?.verificationStatus === 'verified') {
    return (
      <div className="space-y-1">
        <VerifiedPill variant="gold" size="xs" />
        {user.nidDocumentUrl ? (
          <div>
            <button
              type="button"
              onClick={openUserDoc}
              className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-bold text-[var(--brand-text)] hover:underline"
            >
              <FileText className="h-3 w-3 shrink-0" />
              {user.nidDocumentUrl.toLowerCase().includes('.pdf')
                ? tr('View NID PDF', 'NID PDF দেখুন')
                : tr('View NID File', 'NID ফাইল দেখুন')}
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  if (user?.verificationStatus === 'pending') {
    return (
      <div className="space-y-1">
        <Badge tone="accent">{tr('PENDING NID', 'NID অপেক্ষমাণ')}</Badge>
        {user.nidNumber && (
          <div className="font-mono text-[11px] font-bold text-[var(--ink)]">{user.nidNumber}</div>
        )}
        {user.nidDocumentUrl && (
          <button
            type="button"
            onClick={openUserDoc}
            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-bold text-[var(--brand-text)] hover:underline"
          >
            <FileText className="h-3 w-3 shrink-0" />
            {user.nidDocumentUrl.toLowerCase().includes('.pdf')
              ? tr('View NID PDF', 'NID PDF দেখুন')
              : tr('View NID File', 'NID ফাইল দেখুন')}
          </button>
        )}
      </div>
    );
  }

  if (user?.verificationStatus === 'rejected') {
    return <Badge tone="danger">{tr('NID REJECTED', 'NID বাতিল')}</Badge>;
  }

  if (fallbackDoc && fallbackDoc.trim()) {
    return fallbackDoc.startsWith('http') && appId ? (
      <button
        type="button"
        onClick={() =>
          onPreview({
            title: `${user?.name || 'Seller Applicant'} — ${tr('Application Document', 'আবেদন ডকুমেন্ট')}`,
            subtitle: user?.email,
            apiPath: `/seller-applications/admin/${appId}/document`,
            isPdf: fallbackDoc.toLowerCase().includes('.pdf'),
          })
        }
        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-xs font-bold text-[var(--brand-text)] hover:underline"
      >
        <FileText className="h-3.5 w-3.5 shrink-0" />
        {fallbackDoc.toLowerCase().includes('.pdf')
          ? tr('View PDF', 'PDF দেখুন')
          : tr('View Document', 'ডকুমেন্ট দেখুন')}
      </button>
    ) : (
      <span className="font-mono text-xs font-semibold text-[var(--ink)]">{fallbackDoc}</span>
    );
  }

  return (
    <span className="text-xs font-medium text-[var(--subtle)]">
      {tr('Not submitted', 'জমা দেওয়া হয়নি')}
    </span>
  );
}

export default function AdminSellersPage() {
  const { lang, tr } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [tab, setTab] = useState<'applications' | 'sellers'>('applications');
  const [statusFilter, setStatusFilter] = useState('');
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [sellers, setSellers] = useState<User[]>([]);
  const [previewDoc, setPreviewDoc] = useState<DocPreviewTarget | null>(null);
  const [detailSellerId, setDetailSellerId] = useState<string | null>(null);
  const [demoteTarget, setDemoteTarget] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const qs = statusFilter ? `?status=${statusFilter}` : '';
      const sellerQs = statusFilter ? `?role=seller&sellerStatus=${statusFilter}` : '?role=seller';
      const [appRes, selRes] = await Promise.all([
        apiFetch<{ success: boolean; data: SellerApplication[] }>(
          `/seller-applications/admin${qs}`,
        ),
        apiFetch<{ success: boolean; data: User[] }>(`/users/admin/list${sellerQs}`),
      ]);
      setApplications(appRes.data || []);
      setSellers(selRes.data || []);
    } catch {
      // ignore
    } finally {
      if (!silent) setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);
  useLiveRefresh(() => loadData(true));

  const reviewApplication = async (id: string, status: 'approved' | 'rejected') => {
    setBusyId(id);
    try {
      const res = await apiFetch<{ message: string }>(`/seller-applications/admin/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          rejectionReason: status === 'rejected' ? 'Verification details incomplete.' : '',
        }),
      });
      toast.success(res.message);
      void loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Review failed');
    } finally {
      setBusyId(null);
    }
  };

  const reviewIdentity = async (userId: string, status: 'verified' | 'rejected') => {
    setBusyId(userId);
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${userId}/verify-identity`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          rejectionReason: status === 'rejected' ? 'NID document unclear or mismatched.' : '',
        }),
      });
      toast.success(res.message);
      void loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'NID review failed');
    } finally {
      setBusyId(null);
    }
  };

  const updateSellerStatus = async (id: string, sellerStatus: 'approved' | 'rejected') => {
    setBusyId(id);
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${id}/seller-status`, {
        method: 'PATCH',
        body: JSON.stringify({ sellerStatus }),
      });
      toast.success(res.message);
      void loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const toggleBan = async (seller: User) => {
    setBusyId(seller._id);
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${seller._id}/ban`, {
        method: 'PATCH',
        body: JSON.stringify({ isBanned: !seller.isBanned }),
      });
      toast.success(res.message);
      void loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDemoteToBuyer = async () => {
    if (!demoteTarget) return;
    setConfirmBusy(true);
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${demoteTarget._id}/demote-buyer`, {
        method: 'PATCH',
      });
      toast.success(res.message);
      setDemoteTarget(null);
      void loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not switch seller to buyer');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleDeleteSeller = async () => {
    if (!deleteTarget) return;
    setConfirmBusy(true);
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${deleteTarget._id}`, {
        method: 'DELETE',
      });
      toast.success(res.message);
      setDeleteTarget(null);
      void loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setConfirmBusy(false);
    }
  };

  const pendingNidCount = sellers.filter((s) => s.verificationStatus === 'pending').length;

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Manage Sellers & Applications', 'সেলার ও আবেদন পরিচালনা')}
      subtitle={tr(
        'Store approval controls selling access separately from NID Identity Seal verification',
        'স্টোর অনুমোদন (বিক্রি করার অনুমতি) এবং NID পরিচয় যাচাই আলাদাভাবে দেখুন ও অনুমোদন করুন',
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-full border border-[var(--border-soft)] bg-[var(--surface)] p-1 shadow-[var(--shadow-card)]">
            <button
              type="button"
              onClick={() => setTab('applications')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                tab === 'applications'
                  ? 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {tr(`Applications (${applications.length})`, `আবেদন (${num(applications.length)})`)}
            </button>
            <button
              type="button"
              onClick={() => setTab('sellers')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                tab === 'sellers'
                  ? 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {tr(`All Sellers (${sellers.length})`, `সব সেলার (${num(sellers.length)})`)}
            </button>
          </div>

          {pendingNidCount > 0 && (
            <Link
              href="/dashboard/admin/users?tab=verifications"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B142]/50 bg-[#FFF5E0] px-3 py-1.5 text-[11px] font-extrabold text-[#6B4300] transition-colors hover:bg-[#FCE8BC] dark:bg-[#312510] dark:text-[#F6CA70]"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {tr(
                `${pendingNidCount} Seller NID Pending →`,
                `${num(pendingNidCount)} জন সেলারের NID অপেক্ষমাণ →`,
              )}
            </Link>
          )}
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
        >
          <option value="">{tr('All Store Statuses', 'সব স্টোর স্ট্যাটাস')}</option>
          <option value="pending">{tr('Pending', 'অপেক্ষমাণ')}</option>
          <option value="approved">{tr('Approved', 'অনুমোদিত')}</option>
          <option value="rejected">{tr('Rejected', 'বাতিলকৃত')}</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">
            {tr('Loading seller records...', 'সেলার তথ্য লোড হচ্ছে...')}
          </div>
        ) : tab === 'applications' ? (
          applications.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--muted)]">
              {tr('No seller applications found.', 'কোনো সেলার আবেদন পাওয়া যায়নি।')}
            </div>
          ) : (
            <>
              {/* Mobile Cards — Seller Applications */}
              <div className="divide-y divide-[var(--border-soft)] md:hidden">
                {applications.map((app) => {
                  const userObj = app.userId;
                  const nidPending = userObj?.verificationStatus === 'pending' && Boolean(userObj._id);
                  return (
                    <div
                      key={app._id}
                      className={`space-y-2.5 p-4 ${app.status === 'pending' ? 'action-needed-row' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[var(--ink)]">{app.businessName}</div>
                          <div className="truncate text-xs text-[var(--muted)]">
                            {userObj?.name} &middot; {userObj?.email}
                          </div>
                        </div>
                        <StatusBadge status={app.status} />
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--muted)]">
                        {app.businessDescription}
                      </p>
                      <div className="rounded-xl bg-[var(--band)] px-3 py-2 text-xs">
                        <div className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--subtle)]">
                          {tr('NID Verification', 'NID যাচাই')}
                        </div>
                        <IdentityCell
                          user={userObj}
                          appId={app._id}
                          fallbackDoc={app.status === 'pending' ? app.nidOrDocument : ''}
                          onPreview={setPreviewDoc}
                          tr={tr}
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {nidPending && userObj._id && (
                          <>
                            <Button
                              size="sm"
                              disabled={busyId === userObj._id}
                              onClick={() => reviewIdentity(userObj._id, 'verified')}
                              className="flex-1"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" /> {tr('Verify NID', 'NID অনুমোদন')}
                            </Button>
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              disabled={busyId === userObj._id}
                              onClick={() => reviewIdentity(userObj._id, 'rejected')}
                            >
                              <X className="h-3.5 w-3.5" /> {tr('Reject NID', 'বাতিল')}
                            </Button>
                          </>
                        )}
                        {app.status !== 'approved' && (
                          <Button
                            size="sm"
                            disabled={busyId === app._id}
                            onClick={() => reviewApplication(app._id, 'approved')}
                            className="flex-1"
                          >
                            <Check className="h-3.5 w-3.5" /> {tr('Approve Store', 'স্টোর অনুমোদন')}
                          </Button>
                        )}
                        {app.status !== 'rejected' && !nidPending && (
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            disabled={busyId === app._id}
                            onClick={() => reviewApplication(app._id, 'rejected')}
                          >
                            <X className="h-3.5 w-3.5" /> {tr('Reject', 'বাতিল')}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3.5">{tr('Applicant & Store', 'আবেদনকারী ও স্টোর')}</th>
                    <th className="px-4 py-3.5">{tr('Description', 'বিবরণ')}</th>
                    <th className="px-4 py-3.5">{tr('NID Verification', 'NID যাচাই')}</th>
                    <th className="px-4 py-3.5">{tr('Store Status', 'স্টোর অবস্থা')}</th>
                    <th className="px-4 py-3.5 text-right">{tr('Decision', 'সিদ্ধান্ত')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {applications.map((app) => {
                    const userObj = app.userId;
                    const nidPending = userObj?.verificationStatus === 'pending' && Boolean(userObj._id);
                    return (
                      <tr
                        key={app._id}
                        className={`hover:bg-[var(--surface-soft)] ${app.status === 'pending' ? 'action-needed-row' : ''}`}
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-[var(--ink)]">{app.businessName}</div>
                          <div className="text-xs text-[var(--muted)]">
                            {userObj?.name} &middot; {userObj?.email}
                          </div>
                        </td>
                        <td className="max-w-xs px-4 py-3.5 text-xs text-[var(--muted)]">
                          {app.businessDescription}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <IdentityCell
                            user={userObj}
                            appId={app._id}
                            fallbackDoc={app.status === 'pending' ? app.nidOrDocument : ''}
                            onPreview={setPreviewDoc}
                            tr={tr}
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap justify-end gap-1.5">
                            {nidPending && userObj._id && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => reviewIdentity(userObj._id, 'verified')}
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" /> {tr('Verify NID', 'NID অনুমোদন')}
                                </Button>
                                <Button
                                  variant="dangerOutline"
                                  size="sm"
                                  onClick={() => reviewIdentity(userObj._id, 'rejected')}
                                >
                                  <X className="h-3.5 w-3.5" /> {tr('Reject NID', 'NID বাতিল')}
                                </Button>
                              </>
                            )}
                            {app.status !== 'approved' && (
                              <Button
                                size="sm"
                                onClick={() => reviewApplication(app._id, 'approved')}
                              >
                                <Check className="h-3.5 w-3.5" /> {tr('Approve Store', 'স্টোর অনুমোদন')}
                              </Button>
                            )}
                            {app.status !== 'rejected' && !nidPending && (
                              <Button
                                variant="dangerOutline"
                                size="sm"
                                onClick={() => reviewApplication(app._id, 'rejected')}
                              >
                                <X className="h-3.5 w-3.5" /> {tr('Reject', 'বাতিল')}
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )
        ) : sellers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            {tr('No seller accounts found.', 'কোনো সেলার অ্যাকাউন্ট পাওয়া যায়নি।')}
          </div>
        ) : (
          <>
            {/* Mobile Cards — All Sellers */}
            <div className="divide-y divide-[var(--border-soft)] md:hidden">
              {sellers.map((s) => (
                <div key={s._id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/users/${s._id}`}
                        className="text-sm font-bold text-[var(--ink)] hover:text-[var(--brand-text)]"
                      >
                        {s.businessName || s.name}
                      </Link>
                      <div className="truncate text-xs text-[var(--muted)]">
                        {s.name} &middot; {s.email}
                      </div>
                    </div>
                    <StatusBadge status={s.sellerStatus || 'pending'} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <IdentityCell user={s} onPreview={setPreviewDoc} tr={tr} />
                    {s.isBanned ? (
                      <Badge tone="danger">{tr('SUSPENDED', 'স্থগিত')}</Badge>
                    ) : (
                      <Badge tone="brand">{tr('GOOD STANDING', 'সক্রিয়')}</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button variant="secondary" size="sm" onClick={() => setDetailSellerId(s._id)}>
                      <Eye className="h-3.5 w-3.5" /> {tr('Activity', 'কার্যক্রম')}
                    </Button>
                    <Link href={`/dashboard/messages?sellerId=${s._id}`}>
                      <Button variant="secondary" size="sm">
                        <MessageSquare className="h-3.5 w-3.5" /> {tr('Message', 'মেসেজ')}
                      </Button>
                    </Link>
                    {s.verificationStatus === 'pending' && (
                      <Button
                        size="sm"
                        disabled={busyId === s._id}
                        onClick={() => reviewIdentity(s._id, 'verified')}
                        className="flex-1"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" /> {tr('Verify NID', 'NID অনুমোদন')}
                      </Button>
                    )}
                    {s.sellerStatus !== 'approved' && (
                      <Button
                        size="sm"
                        disabled={busyId === s._id}
                        onClick={() => updateSellerStatus(s._id, 'approved')}
                      >
                        {tr('Approve', 'অনুমোদন')}
                      </Button>
                    )}
                    {s.sellerStatus === 'pending' && (
                      <Button
                        variant="dangerOutline"
                        size="sm"
                        disabled={busyId === s._id}
                        onClick={() => updateSellerStatus(s._id, 'rejected')}
                      >
                        <X className="h-3.5 w-3.5" /> {tr('Reject', 'বাতিল')}
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setDemoteTarget(s)}
                    >
                      <UserCheck className="h-3.5 w-3.5 text-[var(--brand-text)]" />{' '}
                      {tr('Make Buyer', 'ক্রেতা করুন')}
                    </Button>
                    <Button
                      variant={s.isBanned ? 'secondary' : 'dangerOutline'}
                      size="sm"
                      disabled={busyId === s._id}
                      onClick={() => toggleBan(s)}
                    >
                      <Ban className="h-3.5 w-3.5" />{' '}
                      {s.isBanned ? tr('Reinstate', 'পুনর্বহাল') : tr('Suspend', 'স্থগিত')}
                    </Button>
                    <Button
                      variant="dangerOutline"
                      size="sm"
                      onClick={() => setDeleteTarget(s)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> {tr('Delete', 'ডিলিট')}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">{tr('Seller / Business', 'সেলার / স্টোর')}</th>
                  <th className="px-4 py-3.5">{tr('NID Identity', 'NID পরিচয়')}</th>
                  <th className="px-4 py-3.5">{tr('Store Status', 'স্টোর অবস্থা')}</th>
                  <th className="px-4 py-3.5">{tr('Account', 'অ্যাকাউন্ট')}</th>
                  <th className="px-4 py-3.5 text-right">{tr('Actions', 'অ্যাকশন')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {sellers.map((s) => (
                  <tr key={s._id} className="hover:bg-[var(--surface-soft)]">
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/users/${s._id}`}
                        className="font-bold text-[var(--ink)] hover:text-[var(--brand-text)]"
                      >
                        {s.businessName || s.name}
                      </Link>
                      <div className="text-xs text-[var(--muted)]">
                        {s.name} &middot; {s.email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <IdentityCell user={s} onPreview={setPreviewDoc} tr={tr} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={s.sellerStatus || 'pending'} />
                    </td>
                    <td className="px-4 py-3.5">
                      {s.isBanned ? (
                        <Badge tone="danger">{tr('SUSPENDED', 'স্থগিত')}</Badge>
                      ) : (
                        <Badge tone="brand">{tr('GOOD STANDING', 'সক্রিয়')}</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <Button variant="secondary" size="sm" onClick={() => setDetailSellerId(s._id)}>
                          <Eye className="h-3.5 w-3.5" /> {tr('Activity', 'কার্যক্রম')}
                        </Button>
                        <Link href={`/dashboard/messages?sellerId=${s._id}`}>
                          <Button variant="secondary" size="sm">
                            <MessageSquare className="h-3.5 w-3.5" /> {tr('Message', 'মেসেজ')}
                          </Button>
                        </Link>
                        {s.verificationStatus === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => reviewIdentity(s._id, 'verified')}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> {tr('Verify NID', 'NID অনুমোদন')}
                          </Button>
                        )}
                        {s.sellerStatus !== 'approved' && (
                          <Button
                            size="sm"
                            onClick={() => updateSellerStatus(s._id, 'approved')}
                          >
                            {tr('Approve', 'অনুমোদন')}
                          </Button>
                        )}
                        {s.sellerStatus === 'pending' && (
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            disabled={busyId === s._id}
                            onClick={() => updateSellerStatus(s._id, 'rejected')}
                          >
                            {tr('Reject', 'বাতিল')}
                          </Button>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setDemoteTarget(s)}
                        >
                          <UserCheck className="h-3.5 w-3.5 text-[var(--brand-text)]" />{' '}
                          {tr('Make Buyer', 'ক্রেতা করুন')}
                        </Button>
                        <Button
                          variant={s.isBanned ? 'secondary' : 'dangerOutline'}
                          size="sm"
                          onClick={() => toggleBan(s)}
                        >
                          <Ban className="h-3.5 w-3.5" />{' '}
                          {s.isBanned ? tr('Reinstate', 'পুনর্বহাল') : tr('Suspend', 'স্থগিত')}
                        </Button>
                        <Button
                          variant="dangerOutline"
                          size="sm"
                          onClick={() => setDeleteTarget(s)}
                          title={tr('Delete seller permanently', 'সেলার স্থায়ীভাবে ডিলিট করুন')}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> {tr('Delete', 'ডিলিট')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
      <DocumentPreviewModal target={previewDoc} onClose={() => setPreviewDoc(null)} />
      <AdminMemberDetailModal
        userId={detailSellerId}
        initialMode="listings"
        onClose={() => setDetailSellerId(null)}
      />
      <ConfirmDialog
        open={Boolean(demoteTarget)}
        title={tr('Switch seller to Buyer?', 'সেলারকে ক্রেতা হিসেবে পরিবর্তন করবেন?')}
        description={
          demoteTarget?.isIdentityVerified
            ? tr(
                `${demoteTarget?.name} will become a Verified Buyer (their NID Verified badge stays active). Their live listings will be paused, and they can re-apply to sell anytime.`,
                `${demoteTarget?.name} একজন ভেরিফায়েড ক্রেতা হয়ে থাকবেন (তাঁর NID ভেরিফায়েড ব্যাজ অক্ষুণ্ণ থাকবে)। তাঁর চালু লিস্টিংগুলো পজ থাকবে এবং পরে চাইলে আবার সেলারের জন্য আবেদন করতে পারবেন।`,
              )
            : tr(
                `${demoteTarget?.name} will be switched back to a Buyer account and their live listings will be paused. They can re-apply to become a seller anytime.`,
                `${demoteTarget?.name}-এর অ্যাকাউন্ট ক্রেতা হিসেবে পরিবর্তন হবে এবং চালু লিস্টিংগুলো পজ থাকবে। তিনি পরে আবার সেলারের জন্য আবেদন করতে পারবেন।`,
              )
        }
        confirmLabel={tr('Make Buyer', 'ক্রেতা করুন')}
        danger={false}
        loading={confirmBusy}
        onConfirm={handleDemoteToBuyer}
        onCancel={() => setDemoteTarget(null)}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={tr('Delete this seller permanently?', 'সেলারটি স্থায়ীভাবে ডিলিট করবেন?')}
        description={tr(
          `Deleting ${deleteTarget?.businessName || deleteTarget?.name} removes their account, sessions, applications, and unsold listings permanently. Active brand promotions will be stopped.`,
          `${deleteTarget?.businessName || deleteTarget?.name}-এর অ্যাকাউন্ট, সেশন, আবেদন ও অবিক্রীত লিস্টিং স্থায়ীভাবে মুছে যাবে। চালু ব্র্যান্ড প্রমোশনও বন্ধ হয়ে যাবে।`,
        )}
        confirmLabel={tr('Delete Permanently', 'স্থায়ীভাবে ডিলিট')}
        danger
        loading={confirmBusy}
        onConfirm={handleDeleteSeller}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}
