'use client';

import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileForm } from '@/components/dashboard/ProfileForm';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function UserProfilePage() {
  const { tr } = useLanguage();
  return (
    <DashboardShell
      roleScope="user"
      title={tr('Profile Settings', 'প্রোফাইল সেটিংস')}
      subtitle={tr(
        'Update your name, profile photo, phone number, and shipping address',
        'নাম, প্রোফাইল ছবি, ফোন নম্বর ও ডেলিভারি ঠিকানা আপডেট করুন',
      )}
    >
      <ProfileForm />
    </DashboardShell>
  );
}
