import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-xl bg-[var(--surface-tint)]', className)}
    />
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[15px] sm:rounded-[22px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="p-2.5 sm:p-4 space-y-2.5">
        <div className="flex justify-between gap-2">
          <Skeleton className="h-5 w-20 sm:w-24" />
          <Skeleton className="hidden sm:block h-4 w-16" />
        </div>
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="hidden sm:block h-3.5 w-full" />
        <div className="pt-2 border-t border-[var(--border-soft)] flex justify-between gap-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-12" />
        </div>
        <div className="grid grid-cols-[1fr_30px] sm:grid-cols-[1fr_38px] gap-1.5">
          <Skeleton className="h-8 sm:h-9 rounded-[10px]" />
          <Skeleton className="h-8 sm:h-9 rounded-[10px]" />
        </div>
      </div>
    </div>
  );
}
