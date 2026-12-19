'use client';

import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileForm } from '@/components/dashboard/ProfileForm';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function SellerProfilePage() {
  const { tr } = useLanguage();
  return (
    <DashboardShell
      roleScope="seller"
      title={tr('Store & Profile Settings', 'স্টোর ও প্রোফাইল সেটিংস')}
      subtitle={tr(
        'Manage your verified business profile, contact details, and avatar',
        'ভেরিফায়েড ব্যবসার তথ্য, যোগাযোগ ও প্রোফাইল ছবি আপডেট করুন',
      )}
    >
      <ProfileForm showSellerFields />
    </DashboardShell>
  );
}
