'use client';

import React from 'react';
import { MyOrdersView } from '@/components/dashboard/MyOrdersView';

export default function UserOrdersPage() {
  return <MyOrdersView roleScope="user" />;
}
