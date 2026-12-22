import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';

export default function SignInLoading() {
  return (
    <>
      <div className="relative flex min-h-[100dvh] w-full flex-col overflow-hidden bg-primary lg:hidden">
        <div className="flex min-h-[22dvh] shrink-0 flex-col justify-end px-8 pb-12 pt-12 [&_.animate-pulse]:bg-white/25">
          <SkeletonLines className="mb-1 text-4xl sm:text-5xl" widths={['2.4em']} />
          <SkeletonLines className="text-sm sm:text-base" widths={['15em']} />
        </div>
        <div className="z-20 mt-[-20px] flex flex-1 flex-col rounded-t-3xl border-t border-border bg-background px-6 pb-6 pt-8">
          <div className="mx-auto w-full max-w-sm">
            <SkeletonLines className="mb-1 text-2xl" widths={['2.7em']} />
            <SkeletonLines className="mb-8 text-sm" widths={['16.4rem']} />
            <Skeleton className="h-12 w-full rounded-xl" />
            <SkeletonLines className="mx-auto mt-6 w-[149px] text-[13px]" />
          </div>
        </div>
      </div>

      <div className="relative hidden h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-background p-8 lg:flex">
        <div className="mx-auto flex h-[680px] w-full max-w-[1100px] overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          <div className="flex w-1/2 shrink-0 flex-col items-center justify-center border-r border-border bg-muted/30 p-14">
            <Skeleton className="mb-8 h-12 w-64" />
            <Skeleton className="aspect-4/3 w-full max-w-[280px]" />
            <SkeletonLines className="mt-8 text-base" widths={['10.25rem']} />
            <SkeletonLines className="mt-1 w-full max-w-xs text-xs leading-relaxed *:justify-center" widths={['100%', '55%']} />
          </div>
          <div className="flex w-1/2 flex-1 flex-col justify-center p-14">
            <div className="mx-auto w-full max-w-sm">
              <SkeletonLines className="text-3xl" widths={['3em']} />
              <SkeletonLines className="mb-6 mt-1 text-sm" widths={['17rem']} />
              {[0, 1].map((index) => (
                <div key={index} className="mb-5">
                  <SkeletonLines className="mb-2 text-sm leading-[19px]" widths={['3.5rem']} />
                  <Skeleton className="h-12 w-full rounded-lg" />
                </div>
              ))}
              <div className="pt-3">
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
              <div className="my-5 h-5" />
              <Skeleton className="h-12 w-full rounded-lg" />
              <SkeletonLines className="mt-6 text-xs leading-relaxed" widths={['100%']} />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
