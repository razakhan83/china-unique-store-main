import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Same boxes and text sizes as ProductCard, so the grid keeps its height when products arrive. */
export default function ProductCardSkeleton({ className }) {
  return (
    <div className={cn('@container flex h-full flex-col overflow-hidden rounded-xl bg-card', className)}>
      <Skeleton className="aspect-square w-full rounded-none rounded-t-[11px]" />
      <div className="flex flex-1 flex-col gap-2 px-3 pb-3 pt-3 @max-[220px]:gap-1.5 @max-[220px]:p-2.5 sm:p-4">
        <SkeletonLines
          className="text-xs leading-[1.3] @min-[260px]:text-[13px] sm:text-sm sm:leading-[1.3]"
          widths={['90%', '55%']}
        />
        <div className="mt-auto flex items-center justify-between gap-3 pt-3 sm:pt-4">
          <div className="flex min-h-[40px] flex-1 flex-col justify-center gap-1 sm:gap-1.5">
            <SkeletonLines className="text-sm leading-none @min-[260px]:text-[15px] sm:text-base sm:leading-none" widths={['4em']} />
            <SkeletonLines className="text-[10px] leading-none @min-[260px]:text-[11px] sm:text-[13px]" widths={['4em']} />
          </div>
          <Skeleton className="size-8 shrink-0 rounded-full sm:size-10" />
        </div>
      </div>
    </div>
  );
}
