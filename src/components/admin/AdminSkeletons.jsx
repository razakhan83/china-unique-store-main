import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function AdminTableSkeleton({ rows = 5 }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="overflow-x-auto">
        <div className="w-full min-w-[850px]">
          <div className="grid grid-cols-1 gap-3 border-b border-border bg-muted/50 px-6 py-4 sm:grid-cols-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-3 w-20 rounded-md" />
            ))}
          </div>
          <div className="flex flex-col">
            {Array.from({ length: rows }).map((_, index) => (
              <div
                key={index}
                className="grid grid-cols-1 gap-3 border-b border-border px-6 py-4 last:border-b-0 sm:grid-cols-6"
              >
                {Array.from({ length: 6 }).map((__, cellIndex) => (
                  <Skeleton
                    key={cellIndex}
                    className={`h-4 rounded-md ${cellIndex === 0 ? 'w-28' : cellIndex === 5 ? 'w-24' : 'w-20'}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Label, control and help text of one form field. */
export function AdminFieldSkeleton({ control = 'h-11', help = [], tight = false, className }) {
  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      <SkeletonLines className="text-sm leading-snug" widths={['7rem']} />
      <Skeleton className={cn('w-full rounded-lg', control)} />
      {help.length ? <SkeletonLines className={cn('text-sm leading-normal', tight && '-mt-1.5')} widths={help} /> : null}
    </div>
  );
}

/** A setting with a title, a short text and a switch. */
export function AdminToggleSkeleton() {
  return (
    <div className="flex items-start justify-between gap-2 rounded-lg border border-border bg-muted/35 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <SkeletonLines className="text-sm leading-snug" widths={['8rem']} />
        <SkeletonLines className="text-sm leading-normal" widths={['20rem']} />
      </div>
      <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
    </div>
  );
}

/** Same box as SettingSection. */
export function AdminSectionSkeleton({ children }) {
  return (
    <section className="surface-card rounded-xl p-5 md:p-6">
      <div className="mb-5 flex items-center gap-3">
        <Skeleton className="size-10 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <SkeletonLines className="text-base" widths={['11rem']} />
          <SkeletonLines className="text-xs" widths={['24rem']} />
        </div>
      </div>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

/** Page intro card with a picture. imageClassName sets the picture's aspect ratio. */
export function AdminBannerSkeleton({ imageClassName }) {
  return (
    <div className="surface-card flex flex-col items-start justify-between gap-6 rounded-2xl border border-border p-6 sm:flex-row sm:items-center sm:p-8">
      <div className="w-full max-w-md">
        <SkeletonLines className="pb-2 pt-1 text-xs" widths={['8rem']} />
        <SkeletonLines className="text-2xl" widths={['15rem']} />
        <SkeletonLines className="mt-1.5 text-sm leading-relaxed" widths={['100%', '65%']} />
      </div>
      <Skeleton className={cn('w-[130px] shrink-0 rounded-xl sm:w-[150px]', imageClassName)} />
    </div>
  );
}
