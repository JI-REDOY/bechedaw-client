'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Ban, Check, ExternalLink, X } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { StatusBadge } from '@/components/dashboard/DashboardWidgets';
import { VerifiedPill } from '@/components/shared/VerifiedBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { toBanglaDigits } from '@/lib/i18n';
import type { SellerApplication, User } from '@/types';

export default function AdminSellersPage() {
  const { lang, tr } = useLanguage();
  const num = (v: number) => (lang === 'bn' ? toBanglaDigits(v) : String(v));
  const [tab, setTab] = useState<'applications' | 'sellers'>('applications');
  const [statusFilter, setStatusFilter] = useState('');
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [sellers, setSellers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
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
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const reviewApplication = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const res = await apiFetch<{ message: string }>(`/seller-applications/admin/${id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          rejectionReason: status === 'rejected' ? 'Verification details incomplete.' : '',
        }),
      });
      toast.success(res.message);
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Review failed');
    }
  };

  const updateSellerStatus = async (id: string, sellerStatus: 'approved' | 'rejected') => {
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${id}/seller-status`, {
        method: 'PATCH',
        body: JSON.stringify({ sellerStatus }),
      });
      toast.success(res.message);
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const toggleBan = async (seller: User) => {
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${seller._id}/ban`, {
        method: 'PATCH',
        body: JSON.stringify({ isBanned: !seller.isBanned }),
      });
      toast.success(res.message);
      void loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    }
  };

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Manage Sellers & Applications', 'সেলার ও আবেদন পরিচালনা')}
      subtitle={tr(
        'Review pending seller NID applications, approve/reject accounts, or suspend sellers',
        'সেলার এনআইডি আবেদন যাচাই, অনুমোদন বা স্থগিত করুন',
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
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

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
        >
          <option value="">{tr('All Statuses', 'সব স্ট্যাটাস')}</option>
          <option value="pending">{tr('Pending', 'অপেক্ষমাণ')}</option>
          <option value="approved">{tr('Approved', 'অনুমোদিত')}</option>
          <option value="rejected">{tr('Rejected', 'বাতিলকৃত')}</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading seller records...</div>
        ) : tab === 'applications' ? (
          applications.length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--muted)]">
              No seller applications found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                  <tr>
                    <th className="px-4 py-3.5">Applicant &amp; Store</th>
                    <th className="px-4 py-3.5">Description</th>
                    <th className="px-4 py-3.5">NID / Document</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-soft)]">
                  {applications.map((app) => (
                    <tr key={app._id} className="hover:bg-[var(--surface-soft)]">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[var(--ink)]">{app.businessName}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {app.userId?.name} &middot; {app.userId?.email}
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 text-xs text-[var(--muted)]">
                        {app.businessDescription}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {app.nidOrDocument.startsWith('http') ? (
                          <a
                            href={app.nidOrDocument}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[var(--brand-text)] hover:underline"
                          >
                            View Document <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="font-mono font-semibold">{app.nidOrDocument}</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {app.status !== 'approved' && (
                            <Button
                              size="sm"
                              onClick={() => reviewApplication(app._id, 'approved')}
                            >
                              <Check className="h-3.5 w-3.5" /> Approve
                            </Button>
                          )}
                          {app.status !== 'rejected' && (
                            <Button
                              variant="dangerOutline"
                              size="sm"
                              onClick={() => reviewApplication(app._id, 'rejected')}
                            >
                              <X className="h-3.5 w-3.5" /> Reject
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : sellers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">No seller accounts found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">Seller / Business</th>
                  <th className="px-4 py-3.5">Seller Status</th>
                  <th className="px-4 py-3.5">Account</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {sellers.map((s) => (
                  <tr key={s._id} className="hover:bg-[var(--surface-soft)]">
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5 font-bold text-[var(--ink)]">
                        <span>{s.businessName || s.name}</span>
                        {s.isIdentityVerified && <VerifiedPill variant="gold" size="xs" />}
                      </div>
                      <div className="text-xs text-[var(--muted)]">
                        {s.name} &middot; {s.email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={s.sellerStatus || 'pending'} />
                    </td>
                    <td className="px-4 py-3.5">
                      {s.isBanned ? (
                        <Badge tone="danger">SUSPENDED</Badge>
                      ) : (
                        <Badge tone="brand">GOOD STANDING</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        {s.sellerStatus !== 'approved' && (
                          <Button
                            size="sm"
                            onClick={() => updateSellerStatus(s._id, 'approved')}
                          >
                            Approve
                          </Button>
                        )}
                        {s.sellerStatus === 'pending' && (
                          <Button
                            variant="dangerOutline"
                            size="sm"
                            onClick={() => updateSellerStatus(s._id, 'rejected')}
                          >
                            Reject
                          </Button>
                        )}
                        <Button
                          variant={s.isBanned ? 'secondary' : 'dangerOutline'}
                          size="sm"
                          onClick={() => toggleBan(s)}
                        >
                          <Ban className="h-3.5 w-3.5" /> {s.isBanned ? 'Reinstate' : 'Suspend'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
