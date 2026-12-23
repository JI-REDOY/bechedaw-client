'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Ban,
  Check,
  CheckCircle,
  Eye,
  FileText,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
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
import { useHighlightParam } from '@/hooks/useHighlightParam';
import { formatDateLocale } from '@/lib/i18n';
import type { User } from '@/types';

function AdminUsersInner() {
  const { lang, tr } = useLanguage();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'verifications' ? 'verifications' : 'users';

  const [tab, setTab] = useState<'users' | 'verifications'>(initialTab);
  const [users, setUsers] = useState<User[]>([]);
  const [verifications, setVerifications] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [verifyFilter, setVerifyFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [banTarget, setBanTarget] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [previewDoc, setPreviewDoc] = useState<DocPreviewTarget | null>(null);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const highlightId = useHighlightParam(!loading && verifications.length > 0);

  useEffect(() => {
    if (searchParams.get('tab') === 'verifications') {
      setTab('verifications');
    }
  }, [searchParams]);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const qs = new URLSearchParams({ role: 'user' });
      if (search.trim()) qs.set('search', search.trim());
      const vQs = verifyFilter ? `?status=${verifyFilter}` : '';

      const [uRes, vRes] = await Promise.all([
        apiFetch<{ success: boolean; data: User[] }>(`/users/admin/list?${qs.toString()}`),
        apiFetch<{ success: boolean; data: User[] }>(`/users/admin/verifications${vQs}`),
      ]);
      setUsers(uRes.data || []);
      setVerifications(vRes.data || []);
    } catch {
      // ignore
    } finally {
      if (!silent) setLoading(false);
    }
  }, [search, verifyFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);
  useLiveRefresh(() => loadData(true));

  const handleToggleBan = async () => {
    if (!banTarget) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${banTarget._id}/ban`, {
        method: 'PATCH',
        body: JSON.stringify({ isBanned: !banTarget.isBanned }),
      });
      toast.success(res.message);
      setBanTarget(null);
      void loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${deleteTarget._id}`, {
        method: 'DELETE',
      });
      toast.success(res.message || tr('User deleted.', 'ইউজার ডিলিট করা হয়েছে।'));
      setDeleteTarget(null);
      void loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  const handlePromote = async (id: string) => {
    setBusyId(id);
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${id}/promote-seller`, {
        method: 'PATCH',
      });
      toast.success(res.message);
      void loadData(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Promotion failed');
    } finally {
      setBusyId(null);
    }
  };

  const reviewIdentity = async (id: string, status: 'verified' | 'rejected') => {
    setBusyId(id);
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${id}/verify-identity`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          rejectionReason: status === 'rejected' ? 'NID document unclear or mismatched.' : '',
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

  const pendingCount = verifications.filter((v) => v.verificationStatus === 'pending').length;

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Manage Users & NID Verification', 'ইউজার ও NID যাচাই পরিচালনা')}
      subtitle={tr(
        'Manage buyer accounts and approve NID identity verification requests for both buyers & sellers',
        'ক্রেতা অ্যাকাউন্ট পরিচালনা করুন এবং ক্রেতা ও সেলার উভয়ের NID যাচাই অনুমোদন করুন',
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex rounded-full border border-[var(--border-soft)] bg-[var(--surface)] p-1 shadow-[var(--shadow-card)]">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              tab === 'users'
                ? 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-sm'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            {tr(`All Buyers (${users.length})`, `সব ক্রেতা (${users.length})`)}
          </button>
          <button
            type="button"
            onClick={() => setTab('verifications')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              tab === 'verifications'
                ? 'bg-[var(--brand)] text-[var(--brand-ink)] shadow-sm'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {tr(`NID Requests (${verifications.length})`, `NID আবেদন (${verifications.length})`)}
            {pendingCount > 0 && (
              <span className="rounded-full bg-[#F2B142] px-1.5 py-0.2 text-[10px] font-black text-[#2B1C03]">
                {pendingCount}
              </span>
            )}
          </button>
        </div>

        {tab === 'users' ? (
          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Search users by name or email...', 'নাম বা ইমেইল দিয়ে খুঁজুন...')}
              className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-xs text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
            />
          </div>
        ) : (
          <select
            value={verifyFilter}
            onChange={(e) => setVerifyFilter(e.target.value)}
            className="h-10 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
          >
            <option value="">{tr('All Statuses', 'সব স্ট্যাটাস')}</option>
            <option value="pending">{tr('Pending', 'অপেক্ষমাণ')}</option>
            <option value="verified">{tr('Verified', 'ভেরিফায়েড')}</option>
            <option value="rejected">{tr('Rejected', 'বাতিলকৃত')}</option>
          </select>
        )}
      </div>

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading...</div>
        ) : tab === 'verifications' ? (
          verifications.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--muted)]">
              {tr('No NID verification requests yet.', 'কোনো NID যাচাই আবেদন এখনো নেই।')}
            </div>
          ) : (
            <>
              {/* Mobile Cards — NID Requests */}
              <div className="divide-y divide-[var(--border-soft)] md:hidden">
                {verifications.map((v) => (
                  <div
                    key={v._id}
                    data-highlight-id={v._id}
                    className={`space-y-2.5 p-4 transition-colors ${v.verificationStatus === 'pending' ? 'action-needed-row' : ''} ${highlightId === v._id ? 'notif-highlight' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/users/${v._id}`}
                          className="text-sm font-bold text-[var(--ink)] hover:text-[var(--brand-text)]"
                        >
                          {v.name}
                        </Link>
                        <div className="truncate text-xs text-[var(--muted)]">{v.email}</div>
                      </div>
                      <Badge tone="neutral">{v.role.toUpperCase()}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-[var(--ink)]">
                        NID: {v.nidNumber || '—'}
                      </span>
                      {v.verificationStatus === 'verified' ? (
                        <VerifiedPill variant="gold" size="xs" />
                      ) : (
                        <StatusBadge status={v.verificationStatus || 'pending'} />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {v.nidDocumentUrl && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            setPreviewDoc({
                              title: `${v.name} — ${tr('NID Document', 'NID ডকুমেন্ট')}`,
                              subtitle: `${v.email}${v.nidNumber ? ` · NID: ${v.nidNumber}` : ''}`,
                              apiPath: `/users/admin/${v._id}/nid-document`,
                              isPdf: v.nidDocumentUrl?.toLowerCase().includes('.pdf'),
                            })
                          }
                          className="flex-1"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          {v.nidDocumentUrl.toLowerCase().includes('.pdf')
                            ? tr('View PDF', 'PDF দেখুন')
                            : tr('View File', 'ফাইল দেখুন')}
                        </Button>
                      )}
                      {v.verificationStatus !== 'verified' && (
                        <Button
                          size="sm"
                          disabled={busyId === v._id}
                          onClick={() => reviewIdentity(v._id, 'verified')}
                          className="flex-1"
                        >
                          <Check className="h-3.5 w-3.5" /> {busyId === v._id ? '...' : tr('Verify', 'অনুমোদন')}
                        </Button>
                      )}
                      {v.verificationStatus !== 'rejected' && (
                        <Button
                          variant="dangerOutline"
                          size="sm"
                          disabled={busyId === v._id}
                          onClick={() => reviewIdentity(v._id, 'rejected')}
                        >
                          <X className="h-3.5 w-3.5" /> {tr('Reject', 'বাতিল')}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3.5">{tr('Member', 'সদস্য')}</th>
                    <th className="px-4 py-3.5">{tr('Role', 'রোল')}</th>
                    <th className="px-4 py-3.5">{tr('NID Number', 'NID নম্বর')}</th>
                    <th className="px-4 py-3.5">{tr('Document', 'ডকুমেন্ট')}</th>
                    <th className="px-4 py-3.5">{tr('Status', 'অবস্থা')}</th>
                    <th className="px-4 py-3.5 text-right">{tr('Decision', 'সিদ্ধান্ত')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {verifications.map((v) => (
                    <tr
                      key={v._id}
                      data-highlight-id={v._id}
                      className={`hover:bg-[var(--surface-soft)] transition-colors ${v.verificationStatus === 'pending' ? 'action-needed-row' : ''} ${highlightId === v._id ? 'notif-highlight' : ''}`}
                    >
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/users/${v._id}`}
                          className="font-bold text-[var(--ink)] hover:text-[var(--brand-text)]"
                        >
                          {v.name}
                        </Link>
                        <div className="text-xs text-[var(--muted)]">{v.email}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone="neutral">{v.role.toUpperCase()}</Badge>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-[var(--ink)]">
                        {v.nidNumber || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {v.nidDocumentUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewDoc({
                                title: `${v.name} — ${tr('NID Document', 'NID ডকুমেন্ট')}`,
                                subtitle: `${v.email}${v.nidNumber ? ` · NID: ${v.nidNumber}` : ''}`,
                                apiPath: `/users/admin/${v._id}/nid-document`,
                                isPdf: v.nidDocumentUrl?.toLowerCase().includes('.pdf'),
                              })
                            }
                            className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap font-bold text-[var(--brand-text)] hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" />
                            {v.nidDocumentUrl.toLowerCase().includes('.pdf')
                              ? tr('View NID PDF', 'NID PDF দেখুন')
                              : tr('View NID File', 'NID ফাইল দেখুন')}
                          </button>
                        ) : (
                          <span className="text-[var(--subtle)]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {v.verificationStatus === 'verified' ? (
                          <VerifiedPill variant="gold" size="xs" />
                        ) : (
                          <StatusBadge status={v.verificationStatus || 'pending'} />
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {v.verificationStatus !== 'verified' && (
                            <Button
                              size="sm"
                              onClick={() => reviewIdentity(v._id, 'verified')}
                            >
                              <Check className="h-3.5 w-3.5" /> {tr('Verify', 'অনুমোদন')}
                            </Button>
                          )}
                          {v.verificationStatus !== 'rejected' && (
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              onClick={() => reviewIdentity(v._id, 'rejected')}
                            >
                              <X className="h-3.5 w-3.5" /> {tr('Reject', 'বাতিল')}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">No users found.</div>
        ) : (
          <>
            {/* Mobile Cards — Users */}
            <div className="divide-y divide-[var(--border-soft)] md:hidden">
              {users.map((u) => (
                <div
                  key={u._id}
                  className={`space-y-2.5 p-4 ${u.verificationStatus === 'pending' ? 'action-needed-row' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/users/${u._id}`}
                        className="text-sm font-bold text-[var(--ink)] hover:text-[var(--brand-text)]"
                      >
                        {u.name}
                      </Link>
                      <div className="truncate text-xs text-[var(--muted)]">{u.email}</div>
                    </div>
                    {u.isBanned ? (
                      <Badge tone="danger">{tr('BANNED', 'নিষিদ্ধ')}</Badge>
                    ) : (
                      <Badge tone="success">{tr('ACTIVE', 'সক্রিয়')}</Badge>
                    )}
                  </div>
                  {(u.violationCount || 0) > 0 && (
                    <div>
                      <Badge tone="danger">
                        {tr(
                          `${u.violationCount} Violation${u.violationCount === 1 ? '' : 's'}`,
                          `${u.violationCount}টি ভায়োলেশন`,
                        )}
                      </Badge>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    {u.isIdentityVerified ? (
                      <VerifiedPill variant="gold" size="xs" />
                    ) : u.verificationStatus === 'pending' ? (
                      <Badge tone="accent">{tr('PENDING NID', 'NID অপেক্ষমাণ')}</Badge>
                    ) : (
                      <span className="text-[var(--subtle)]">{tr('Unverified', 'ভেরিফায়েড নয়')}</span>
                    )}
                    <span className="text-[11px] text-[var(--muted)]">
                      {formatDateLocale(u.createdAt, lang)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Button variant="secondary" size="sm" onClick={() => setDetailUserId(u._id)}>
                      <Eye className="h-3.5 w-3.5" /> {tr('Orders', 'অর্ডার')}
                    </Button>
                    {!u.isBanned && (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={busyId === u._id}
                        onClick={() => handlePromote(u._id)}
                        className="flex-1"
                      >
                        <Store className="h-3.5 w-3.5 text-[var(--brand-text)]" />{' '}
                        {busyId === u._id ? '...' : tr('Promote', 'প্রমোট')}
                      </Button>
                    )}
                    <Button
                      variant={u.isBanned ? 'primary' : 'dangerOutline'}
                      size="sm"
                      onClick={() => setBanTarget(u)}
                    >
                      {u.isBanned ? (
                        <>
                          <CheckCircle className="h-3.5 w-3.5" /> Unban
                        </>
                      ) : (
                        <>
                          <Ban className="h-3.5 w-3.5" /> Ban
                        </>
                      )}
                    </Button>
                    <Button
                      variant="dangerOutline"
                      size="sm"
                      onClick={() => setDeleteTarget(u)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> {tr('Delete', 'ডিলিট')}
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">{tr('User', 'ইউজার')}</th>
                  <th className="px-4 py-3.5">{tr('Identity', 'পরিচয়')}</th>
                  <th className="px-4 py-3.5">{tr('Account Status', 'অ্যাকাউন্ট অবস্থা')}</th>
                  <th className="px-4 py-3.5">{tr('Joined', 'যোগদান')}</th>
                  <th className="px-4 py-3.5 text-right">{tr('Actions', 'অ্যাকশন')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {users.map((u) => (
                  <tr
                    key={u._id}
                    className={`hover:bg-[var(--surface-soft)] ${u.verificationStatus === 'pending' ? 'action-needed-row' : ''}`}
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/users/${u._id}`}
                        className="font-bold text-[var(--ink)] hover:text-[var(--brand-text)]"
                      >
                        {u.name}
                      </Link>
                      <div className="text-xs text-[var(--muted)]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      {u.isIdentityVerified ? (
                        <VerifiedPill variant="gold" size="xs" />
                      ) : u.verificationStatus === 'pending' ? (
                        <Badge tone="accent">{tr('PENDING NID', 'NID অপেক্ষমাণ')}</Badge>
                      ) : (
                        <span className="text-xs text-[var(--subtle)]">
                          {tr('Unverified', 'ভেরিফায়েড নয়')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {u.isBanned ? (
                          <Badge tone="danger">{tr('BANNED', 'নিষিদ্ধ')}</Badge>
                        ) : (
                          <Badge tone="success">{tr('ACTIVE', 'সক্রিয়')}</Badge>
                        )}
                        {(u.violationCount || 0) > 0 && (
                          <Badge tone="danger">
                            {tr(
                              `${u.violationCount} Violation${u.violationCount === 1 ? '' : 's'}`,
                              `${u.violationCount}টি ভায়োলেশন`,
                            )}
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--muted)]">
                      {formatDateLocale(u.createdAt, lang)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setDetailUserId(u._id)}>
                          <Eye className="h-3.5 w-3.5" /> {tr('Orders', 'অর্ডার')}
                        </Button>
                        {!u.isBanned && (
                          <Button variant="secondary" size="sm" onClick={() => handlePromote(u._id)}>
                            <Store className="h-3.5 w-3.5 text-[var(--brand-text)]" /> Promote Seller
                          </Button>
                        )}
                        <Button
                          variant={u.isBanned ? 'primary' : 'dangerOutline'}
                          size="sm"
                          onClick={() => setBanTarget(u)}
                        >
                          {u.isBanned ? (
                            <>
                              <CheckCircle className="h-3.5 w-3.5" /> Unban
                            </>
                          ) : (
                            <>
                              <Ban className="h-3.5 w-3.5" /> Ban
                            </>
                          )}
                        </Button>
                        <Button
                          variant="dangerOutline"
                          size="sm"
                          onClick={() => setDeleteTarget(u)}
                          title={tr('Delete user permanently', 'ইউজার স্থায়ীভাবে ডিলিট করুন')}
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

      <ConfirmDialog
        open={Boolean(banTarget)}
        title={banTarget?.isBanned ? 'Unban this user?' : 'Ban this user account?'}
        description={
          banTarget?.isBanned
            ? `Reinstating ${banTarget?.name} will restore their access to Bechedaw.com.`
            : `Banning ${banTarget?.name} immediately blocks them from logging in or calling protected APIs.`
        }
        confirmLabel={banTarget?.isBanned ? 'Unban User' : 'Ban User'}
        danger={!banTarget?.isBanned}
        loading={busy}
        onConfirm={handleToggleBan}
        onCancel={() => setBanTarget(null)}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={tr('Delete this user permanently?', 'ইউজারটি স্থায়ীভাবে ডিলিট করবেন?')}
        description={tr(
          `Deleting ${deleteTarget?.name} removes their account, login sessions, applications, and notifications permanently. Historical orders remain kept for audit.`,
          `${deleteTarget?.name}-এর অ্যাকাউন্ট, লগইন সেশন ও নোটিফিকেশন স্থায়ীভাবে মুছে যাবে। পুরোনো অর্ডার হিসাব অডিটের জন্য সংরক্ষিত থাকবে।`,
        )}
        confirmLabel={tr('Delete Permanently', 'স্থায়ীভাবে ডিলিট')}
        danger
        loading={busy}
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteTarget(null)}
      />
      <DocumentPreviewModal target={previewDoc} onClose={() => setPreviewDoc(null)} />
      <AdminMemberDetailModal
        userId={detailUserId}
        initialMode="orders"
        onClose={() => setDetailUserId(null)}
      />
    </DashboardShell>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={null}>
      <AdminUsersInner />
    </Suspense>
  );
}
