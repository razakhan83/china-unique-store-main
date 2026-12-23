import { Suspense } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { CouponList, CouponListSkeleton } from '@/features/coupon/components/admin/CouponList';

export default function CouponCodesPage() {
  return (
    <div className="flex flex-col gap-6 w-full p-4 md:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Coupon Codes</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage discount codes and promotional offers.
          </p>
        </div>
        <Button nativeButton={false} render={<Link href="/admin/marketing/coupons/create" />}>
          <Plus className="mr-2 size-4" />
          Create Coupon
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Coupons</CardTitle>
          <CardDescription>A list of all coupons configured in your store.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<CouponListSkeleton />}>
            <CouponList />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
