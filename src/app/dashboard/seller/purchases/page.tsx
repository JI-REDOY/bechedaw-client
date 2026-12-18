'use client';

import React from 'react';
import { MyOrdersView } from '@/components/dashboard/MyOrdersView';

export default function SellerPurchasesPage() {
  return <MyOrdersView roleScope="seller" />;
}
