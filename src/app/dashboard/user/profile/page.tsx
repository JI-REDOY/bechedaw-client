'use client';

import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { ProfileForm } from '@/components/dashboard/ProfileForm';

export default function UserProfilePage() {
  return (
    <DashboardShell
      roleScope="user"
      title="Profile Settings"
      subtitle="Update your name, profile photo, phone number, and shipping address"
    >
      <ProfileForm />
    </DashboardShell>
  );
}
