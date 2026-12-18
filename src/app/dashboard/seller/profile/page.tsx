'use client';

import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileForm } from '@/components/dashboard/ProfileForm';

export default function SellerProfilePage() {
  return (
    <DashboardShell
      roleScope="seller"
      title="Store & Profile Settings"
      subtitle="Manage your verified business profile, contact details, and avatar"
    >
      <ProfileForm showSellerFields />
    </DashboardShell>
  );
}
