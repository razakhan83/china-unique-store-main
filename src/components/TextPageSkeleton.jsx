import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';

const PARAGRAPH = 'text-[15px] leading-[1.85]';
const HEADING = 'mb-3 text-xl leading-7';

/** Stands in for StoreCustomPage: the policies, "About us" and the pages made in the admin. */
export default function TextPageSkeleton({ hasLongDescription = false, hasImage = false }) {
  return (
    <div className="bg-background pb-24 pt-14 md:pt-18">
      <div className="container mx-auto max-w-2xl px-5 sm:px-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="mb-4 flex items-center gap-2">
              <Skeleton className="size-4" />
              <SkeletonLines className="text-xs" widths={['4rem']} />
            </div>
            <SkeletonLines className="text-2xl leading-tight md:text-3xl" widths={['11rem']} />
            <SkeletonLines className="mt-3 text-[15px] leading-relaxed md:hidden" widths={['95%', '60%']} />
            <SkeletonLines
              className="mt-3 hidden text-[15px] leading-relaxed md:block"
              widths={hasLongDescription ? ['100%', '45%'] : ['95%']}
            />
          </div>
          {hasImage ? <Skeleton className="h-[68px] w-[130px] shrink-0 sm:h-[78px] sm:w-[150px]" /> : null}
        </div>

        <div className="mb-8 mt-8 h-px bg-border" />

        <SkeletonLines className={HEADING} widths={['60%']} />
        <SkeletonLines className={PARAGRAPH} widths={['100%', '70%']} />
        <div className="mt-4 space-y-1.5 pl-6">
          <SkeletonLines className={PARAGRAPH} widths={['100%', '85%']} />
          <SkeletonLines className={PARAGRAPH} widths={['95%', '60%']} />
          <SkeletonLines className={PARAGRAPH} widths={['100%', '40%']} />
        </div>
        <SkeletonLines className={`mt-8 ${HEADING}`} widths={['50%']} />
        <SkeletonLines className={PARAGRAPH} widths={['100%', '95%', '55%']} />
      </div>
    </div>
  );
}
