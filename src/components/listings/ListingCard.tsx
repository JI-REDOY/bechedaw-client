'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Eye, Heart, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/Badge';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/components/providers/AuthProvider';
import { formatBDT } from '@/lib/utils';
import type { Category, Listing } from '@/types';

const CONDITION_LABEL: Record<string, string> = {
  new: 'New',
  'like-new': 'Like New',
  used: 'Used',
  refurbished: 'Refurbished',
};

export function ListingCard({ listing }: { listing: Listing }) {
  const { user, refreshUser } = useAuth();
  const initialSaved = Boolean(user?.wishlist?.includes(listing._id));
  const [saved, setSaved] = useState(initialSaved);
  const [toggling, setToggling] = useState(false);

  const categoryName =
    typeof listing.categoryId === 'object' ? (listing.categoryId as Category).name : 'Marketplace';
  const coverImage =
    listing.images?.[0] ||
    'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80';
  const hasPriceDrop = Boolean(listing.previousPrice && listing.previousPrice > listing.price);

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.info('Please log in to save listings to your wishlist.');
      return;
    }
    if (toggling) return;
    setToggling(true);
    try {
      const res = await apiFetch<{ success: boolean; data: { saved: boolean } }>(
        `/users/wishlist/${listing._id}`,
        { method: 'POST' },
      );
      setSaved(res.data.saved);
      toast.success(res.data.saved ? 'Saved to wishlist' : 'Removed from wishlist');
      void refreshUser();
    } catch {
      toast.error('Could not update wishlist');
    } finally {
      setToggling(false);
    }
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C9C1B2] hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFECE5]">
        <img
          src={coverImage}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge tone={listing.condition === 'used' ? 'accent' : 'brand'}>
            {CONDITION_LABEL[listing.condition] || listing.condition}
          </Badge>
          {hasPriceDrop && <Badge tone="dark">Price Drop</Badge>}
        </div>

        <span className="absolute bottom-3 left-3 rounded-md border border-[#E4DFD4] bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#141917]">
          {categoryName}
        </span>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#141917] shadow-xs transition-colors hover:bg-white cursor-pointer"
        >
          <Heart
            className={saved ? 'h-4 w-4 fill-[#C85A28] text-[#C85A28]' : 'h-4 w-4 text-[#5B645F]'}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-extrabold tracking-tight text-[#0E5A46] tabular-nums">
              {formatBDT(listing.price)}
            </span>
            {hasPriceDrop && listing.previousPrice && (
              <span className="text-xs font-medium text-[#7A847E] line-through tabular-nums">
                {formatBDT(listing.previousPrice)}
              </span>
            )}
          </div>
          <span className="flex items-center gap-1 text-[11px] font-medium text-[#5B645F] tabular-nums">
            <Eye className="h-3.5 w-3.5" />
            {listing.views || 0}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-1 text-[15px] font-bold text-[#141917] group-hover:text-[#0E5A46]">
          {listing.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5B645F]">
          {listing.description}
        </p>

        <div className="mt-auto flex items-center justify-between border-t border-[#EFECE5] pt-3 text-xs text-[#5B645F]">
          <span className="flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0E5A46]" />
            <span className="truncate">{listing.location}</span>
          </span>
          {listing.sellerId?.sellerStatus === 'approved' && (
            <span className="flex shrink-0 items-center gap-1 font-semibold text-[#0E5A46]">
              <BadgeCheck className="h-3.5 w-3.5" />
              Verified
            </span>
          )}
        </div>

        <Link
          href={`/listings/${listing._id}`}
          className="mt-3 block w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0] py-2 text-center text-xs font-bold text-[#141917] transition-colors hover:border-[#0E5A46] hover:bg-[#0E5A46] hover:text-white"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}
