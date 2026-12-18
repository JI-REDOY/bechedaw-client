'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { DashboardShell } from '@/components/dashboard/DashboardShell';
import { SellerApprovalGate } from '@/components/dashboard/SellerApprovalGate';
import { ListingForm } from '@/components/dashboard/ListingForm';
import { apiFetch } from '@/lib/api';
import type { Listing } from '@/types';

export default function EditListingPage() {
  const params = useParams<{ id: string }>();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    apiFetch<{ success: boolean; data: { listing: Listing } }>(`/listings/${params.id}`)
      .then((res) => setListing(res.data.listing))
      .catch(() => setListing(null))
      .finally(() => setLoading(false));
  }, [params?.id]);

  return (
    <DashboardShell
      roleScope="seller"
      title="Edit Listing"
      subtitle="Update details, photos, or drop the price to notify wishlisting buyers"
    >
      <SellerApprovalGate>
        {loading ? (
          <div className="text-sm text-[var(--muted)]">Loading listing details...</div>
        ) : !listing ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-sm text-[var(--muted)]">
            Listing not found.
          </div>
        ) : (
          <ListingForm mode="edit" initialListing={listing} />
        )}
      </SellerApprovalGate>
    </DashboardShell>
  );
}
