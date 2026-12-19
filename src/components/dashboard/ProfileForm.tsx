'use client';

import React, { useEffect, useState } from 'react';
import { BadgeCheck, Mail, MapPin, Phone, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/components/providers/AuthProvider';
import { apiFetch, uploadFileToServer } from '@/lib/api';

export function ProfileForm({ showSellerFields = false }: { showSellerFields?: boolean }) {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState('');
  const [profileImage, setProfileImage] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setProfileImage(user.profileImage || '');
    setPhone(user.phone || '');
    setAddress(user.address || '');
    setBusinessName(user.businessName || '');
    setBusinessDescription(user.businessDescription || '');
  }, [user]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadFileToServer(file, 'bechedaw/profiles');
      setProfileImage(url);
      toast.success('Profile image uploaded!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed — paste an image URL instead.');
    } finally {
      setUploading(false);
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
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update profile');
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

  return (
    <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-[0.72fr_1.28fr]">
      {/* LEFT: Live Account Identity Card */}
      <div className="overflow-hidden rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)] flex flex-col">
        <div className="panel-forest h-24 w-full px-5 pt-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#32C2A2]/25 bg-[#32C2A2]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#5CE0C1]">
            <BadgeCheck className="h-3 w-3" /> {user?.role}
            {user?.role === 'seller' && user?.sellerStatus ? ` · ${user.sellerStatus}` : ''}
          </span>
        </div>

        <div className="flex flex-1 flex-col px-5 pb-5">
          <div className="-mt-10 flex items-end justify-between">
            {profileImage ? (
              <img
                src={profileImage}
                alt={name}
                className="h-20 w-20 rounded-full border-4 border-[var(--surface)] object-cover shadow-md"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[var(--surface)] bg-[var(--brand)] text-2xl font-extrabold text-[var(--brand-ink)] shadow-md">
                {initials}
              </div>
            )}

            <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-3.5 text-xs font-bold text-[var(--ink)] transition-colors hover:border-[var(--brand)]">
              <Upload className="h-3.5 w-3.5 text-[var(--brand-text)]" />
              {uploading ? 'Uploading...' : 'Change Photo'}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>

          <h2 className="font-display mt-3 text-xl font-extrabold text-[var(--ink)]">
            {name || user?.name}
          </h2>
          {showSellerFields && businessName && (
            <div className="text-xs font-bold text-[var(--brand-text)]">{businessName}</div>
          )}

          <div className="mt-4 space-y-2.5 border-t border-[var(--border-soft)] pt-4 text-xs text-[var(--muted)]">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[var(--brand-text)]" />
              <span className="truncate">{user?.email}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[var(--brand-text)]" />
              <span>{phone || 'No phone number added yet'}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-[var(--brand-text)]" />
              <span className="truncate">{address || 'No address added yet'}</span>
            </div>
          </div>

          {showSellerFields && businessDescription && (
            <p className="mt-4 rounded-xl bg-[var(--band)] p-3 text-xs leading-relaxed text-[var(--muted)]">
              {businessDescription}
            </p>
          )}

          <div className="mt-auto pt-4">
            <div className="panel-forest rounded-2xl p-4 text-white">
              <div className="text-[10px] font-bold uppercase tracking-[0.09em] text-[#F6CA70]">
                Account Standing
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs">
                <span className="text-[#A9C4BC]">Role Access</span>
                <span className="font-bold uppercase text-[#5CE0C1]">{user?.role}</span>
              </div>
              <div className="mt-1 flex items-center justify-between text-xs">
                <span className="text-[#A9C4BC]">Security</span>
                <span className="font-bold text-white">Protected JWT Session</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: Editable Fields */}
      <form
        onSubmit={handleSave}
        className="flex flex-col justify-between gap-5 rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] sm:p-6"
      >
        <div className="space-y-4">
          <div className="border-b border-[var(--border-soft)] pb-3">
            <h3 className="font-display text-base font-extrabold text-[var(--ink)]">
              Account &amp; Contact Information
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Keep your profile up to date for smoother delivery and buyer trust.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Full Name *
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
                Phone Number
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
                Address
              </label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, Area, City"
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Profile Image URL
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
                <div className="border-t border-[var(--border-soft)] pt-4 sm:col-span-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Business / Store Name
                  </label>
                  <input
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] px-3.5 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    Business Description
                  </label>
                  <textarea
                    rows={3}
                    value={businessDescription}
                    onChange={(e) => setBusinessDescription(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--band)] p-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-[var(--border-soft)] pt-4">
          <Button size="lg" type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}
