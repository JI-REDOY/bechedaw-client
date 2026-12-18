'use client';

import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SellerApprovalGate } from '@/components/dashboard/SellerApprovalGate';
import { ListingForm } from '@/components/dashboard/ListingForm';

export default function CreateListingPage() {
  return (
    <DashboardShell
      roleScope="seller"
      title="Create New Listing"
      subtitle="New listings enter a Pending moderation queue until approved by an administrator"
    >
      <SellerApprovalGate>
        <ListingForm mode="create" />
      </SellerApprovalGate>
    </DashboardShell>
  );
}
