import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('shimmer rounded-xl', className)} />;
}

export function ListingCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[15px] border border-[var(--border-soft)] bg-[var(--surface)] shadow-[var(--shadow-card)] sm:rounded-[22px]">
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="space-y-2.5 p-2.5 sm:p-4">
        <div className="flex justify-between gap-2">
          <Skeleton className="h-5 w-20 sm:w-24" />
          <Skeleton className="hidden h-4 w-16 sm:block" />
        </div>
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="hidden h-3.5 w-full sm:block" />
        <div className="flex justify-between gap-2 border-t border-[var(--border-soft)] pt-2">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-12" />
        </div>
        <div className="grid grid-cols-[1fr_30px] gap-1.5 sm:grid-cols-[1fr_38px]">
          <Skeleton className="h-8 rounded-[10px] sm:h-9" />
          <Skeleton className="h-8 rounded-[10px] sm:h-9" />
        </div>
      </div>
    </div>
  );
}
