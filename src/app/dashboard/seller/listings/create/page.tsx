'use client';

import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SellerApprovalGate } from '@/components/dashboard/SellerApprovalGate';
import { ListingForm } from '@/components/dashboard/ListingForm';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function CreateListingPage() {
  const { tr } = useLanguage();
  return (
    <DashboardShell
      roleScope="seller"
      title={tr('Create New Listing', 'নতুন লিস্টিং তৈরি করুন')}
      subtitle={tr(
        'New listings enter a Pending moderation queue until approved by an administrator',
        'প্রকাশের আগে নতুন লিস্টিং অ্যাডমিন যাচাইয়ের জন্য অপেক্ষমাণ থাকে',
      )}
    >
      <SellerApprovalGate>
        <ListingForm mode="create" />
      </SellerApprovalGate>
    </DashboardShell>
  );
}
