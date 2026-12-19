'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle, Search, Store } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { apiFetch } from '@/lib/api';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { formatDateLocale } from '@/lib/i18n';
import type { User } from '@/types';

export default function AdminUsersPage() {
  const { lang, tr } = useLanguage();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [banTarget, setBanTarget] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ role: 'user' });
      if (search.trim()) qs.set('search', search.trim());
      const res = await apiFetch<{ success: boolean; data: User[] }>(
        `/users/admin/list?${qs.toString()}`,
      );
      setUsers(res.data || []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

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
      void loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
    }
  };

  const handlePromote = async (id: string) => {
    try {
      const res = await apiFetch<{ message: string }>(`/users/admin/${id}/promote-seller`, {
        method: 'PATCH',
      });
      toast.success(res.message);
      void loadUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Promotion failed');
    }
  };

  return (
    <DashboardShell
      roleScope="admin"
      title={tr('Manage Users', 'ইউজার পরিচালনা')}
      subtitle={tr(
        'Search buyer accounts, ban/unban abusive accounts, or promote users to Verified Seller',
        'ক্রেতা অ্যাকাউন্ট খুঁজুন, ব্যান/আনব্যান করুন অথবা ভেরিফায়েড সেলার বানান',
      )}
    >
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr('Search users by name or email...', 'নাম বা ইমেইল দিয়ে খুঁজুন...')}
          className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-10 pr-4 text-sm text-[var(--ink)] shadow-[var(--shadow-card)] focus:border-[var(--brand)] focus:outline-none"
        />
      </div>

      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--muted)]">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">No users found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-[11px] font-extrabold uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3.5">{tr('User', 'ইউজার')}</th>
                  <th className="px-4 py-3.5">{tr('Contact', 'যোগাযোগ')}</th>
                  <th className="px-4 py-3.5">{tr('Account Status', 'অ্যাকাউন্ট অবস্থা')}</th>
                  <th className="px-4 py-3.5">{tr('Joined', 'যোগদান')}</th>
                  <th className="px-4 py-3.5 text-right">{tr('Actions', 'অ্যাকশন')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-soft)]">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-[var(--surface-soft)]">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-[var(--ink)]">{u.name}</div>
                      <div className="text-xs text-[var(--muted)]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--muted)]">
                      <div>{u.phone || '—'}</div>
                      <div>{u.address || ''}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      {u.isBanned ? (
                        <Badge tone="danger">{tr('BANNED', 'নিষিদ্ধ')}</Badge>
                      ) : (
                        <Badge tone="success">{tr('ACTIVE', 'সক্রিয়')}</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--muted)]">
                      {formatDateLocale(u.createdAt, lang)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex justify-end gap-2">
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
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
    </DashboardShell>
  );
}
