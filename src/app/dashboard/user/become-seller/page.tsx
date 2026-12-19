'use client';

import React from 'react';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { BecomeSellerView } from '@/components/dashboard/BecomeSellerView';
import { useLanguage } from '@/components/providers/LanguageProvider';

export default function DashboardBecomeSellerPage() {
  const { tr } = useLanguage();
  return (
    <DashboardShell
      roleScope="user"
      title={tr('Become a Verified Seller', 'ভেরিফায়েড সেলার হোন')}
      subtitle={tr(
        'Upgrade your buyer account to sell pre-owned products on Bechedaw.com',
        'Bechedaw.com-এ পণ্য বিক্রি করতে আপনার অ্যাকাউন্ট আপগ্রেড করুন',
      )}
    >
      <BecomeSellerView embedded />
    </DashboardShell>
  );
}
