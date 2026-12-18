'use client';

import React, { useEffect, useState } from 'react';
import { Save, Upload } from 'lucide-react';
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

  return (
    <form
      onSubmit={handleSave}
      className="max-w-2xl space-y-5 rounded-2xl border border-[#E4DFD4] bg-white p-6 sm:p-8"
    >
      <div className="flex items-center gap-4 border-b border-[#EFECE5] pb-5">
        {profileImage ? (
          <img
            src={profileImage}
            alt={name}
            className="h-16 w-16 rounded-full border border-[#E4DFD4] object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#0E5A46] text-lg font-extrabold text-white">
            {(name || 'U').slice(0, 2).toUpperCase()}
          </div>
        )}
        <div>
          <div className="text-base font-extrabold text-[#141917]">{user?.name}</div>
          <div className="text-xs text-[#5B645F]">{user?.email}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="text-xs font-bold text-[#5B645F]">Full Name *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
          />
        </div>
        <div>
          <label className="text-xs font-bold text-[#5B645F]">Phone Number</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+8801XXXXXXXXX"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs font-bold text-[#5B645F]">Address</label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, Area, City"
            className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="text-xs font-bold text-[#5B645F]">Profile Image</label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              placeholder="https://..."
              className="h-10 flex-1 rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
            />
            <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E4DFD4] bg-white px-4 text-xs font-bold hover:bg-[#EFECE5]">
              <Upload className="h-3.5 w-3.5 text-[#0E5A46]" />
              {uploading ? 'Uploading...' : 'Upload'}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
        </div>

        {showSellerFields && (
          <>
            <div className="sm:col-span-2 border-t border-[#EFECE5] pt-4">
              <label className="text-xs font-bold text-[#5B645F]">Business / Store Name</label>
              <input
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] px-3 text-sm focus:border-[#0E5A46] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-bold text-[#5B645F]">Business Description</label>
              <textarea
                rows={3}
                value={businessDescription}
                onChange={(e) => setBusinessDescription(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] p-3 text-sm focus:border-[#0E5A46] focus:outline-none"
              />
            </div>
          </>
        )}
      </div>

      <Button type="submit" disabled={saving}>
        <Save className="h-4 w-4" />
        {saving ? 'Saving...' : 'Save Changes'}
      </Button>
    </form>
  );
}
