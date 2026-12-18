'use client';

import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import BecomeSellerPage from '@/app/(public)/become-seller/page';

export default function DashboardBecomeSellerPage() {
  return (
    <DashboardShell
      roleScope="user"
      title="Become a Verified Seller"
      subtitle="Upgrade your buyer account to sell pre-owned products on Bechedaw.com"
    >
      <BecomeSellerPage />
    </DashboardShell>
  );
}
