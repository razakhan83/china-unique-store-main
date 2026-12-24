import { AdminFieldSkeleton } from '@/components/admin/AdminSkeletons';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import CouponUnavailable from '@/features/coupon/components/admin/CouponUnavailable';
import CreateCouponForm from '@/features/coupon/components/admin/CreateCouponForm';
import EditCouponForm from '@/features/coupon/components/admin/EditCouponForm';
import { getCouponById } from '@/features/coupon/coupon-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function CreateCoupon() {
  await requireAdmin({ permission: 'viewProducts' });
  return <CreateCouponForm />;
}

export async function EditCoupon({ id }) {
  await requireAdmin({ permission: 'viewProducts' });
  const coupon = await getCouponById(id).catch((error) => {
    console.error('Error fetching coupon:', error);
    return null;
  });

  return coupon ? <EditCouponForm coupon={coupon} /> : <CouponUnavailable />;
}

/** Used by the create and edit pages, which show the same form. */
export function CouponFormSkeleton() {
  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto p-4 md:p-6 pb-24">
      <div className="flex items-center gap-4">
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1">
          <SkeletonLines className="text-2xl" widths={['16rem']} />
          <SkeletonLines className="text-sm" widths={['20rem']} />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <div className="flex flex-col gap-6 w-full lg:w-2/3">
          <Card>
            <CardHeader>
              <SkeletonLines className="text-base leading-snug" widths={['10rem']} />
              <SkeletonLines className="text-sm" widths={['16rem']} />
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <AdminFieldSkeleton help={['18rem']} />
              <AdminFieldSkeleton control="h-[100px]" help={['12rem']} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <SkeletonLines className="text-base leading-snug" widths={['11rem']} />
              <SkeletonLines className="text-sm" widths={['20rem']} />
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <AdminFieldSkeleton control="h-10" />
                <AdminFieldSkeleton />
              </div>
              <Skeleton className="my-2 h-px w-full" />
              <AdminFieldSkeleton help={['20rem']} />
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 w-full lg:w-1/3">
          <Card>
            <CardHeader>
              <SkeletonLines className="text-base leading-snug" widths={['8rem']} />
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-2 bg-muted/30 p-4 rounded-xl border border-border/50">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <SkeletonLines className="text-sm leading-snug" widths={['6rem']} />
                  <SkeletonLines className="text-sm leading-normal" widths={['11rem']} />
                </div>
                <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
              </div>
              <div className="flex flex-col gap-5 mt-2">
                <AdminFieldSkeleton />
                <AdminFieldSkeleton />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <SkeletonLines className="text-base leading-snug" widths={['7rem']} />
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <AdminFieldSkeleton help={['100%', '45%']} />
              <AdminFieldSkeleton help={['90%']} />
            </CardContent>
            <CardFooter className="bg-muted/20 border-t flex-col items-stretch p-4 pt-4 mt-2 gap-3">
              <Skeleton className="h-11 w-full rounded-lg" />
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
