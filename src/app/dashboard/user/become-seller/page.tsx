'use client';

import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { BecomeSellerView } from '@/components/dashboard/BecomeSellerView';

export default function DashboardBecomeSellerPage() {
  return (
    <DashboardShell
      roleScope="user"
      title="Become a Verified Seller"
      subtitle="Upgrade your buyer account to sell pre-owned products on Bechedaw.com"
    >
      <BecomeSellerView embedded />
    </DashboardShell>
  );
}
