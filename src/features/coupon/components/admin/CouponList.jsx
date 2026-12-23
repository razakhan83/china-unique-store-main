import Link from 'next/link';
import { Ticket } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia } from '@/components/ui/empty';
import { CouponActions } from '@/features/coupon/components/admin/CouponActions';
import { getCoupons } from '@/features/coupon/coupon-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function CouponList() {
  await requireAdmin({ permission: 'viewProducts' });
  const coupons = await getCoupons();

  return coupons.length === 0 ? (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Ticket /></EmptyMedia>
        <EmptyTitle>No coupons found</EmptyTitle>
        <EmptyDescription>You haven&apos;t created any coupons yet.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<Link href="/admin/marketing/coupons/create" />} variant="outline">
          Create your first coupon
        </Button>
      </EmptyContent>
    </Empty>
  ) : (
    <div className="overflow-x-auto">
      <Table>
        <CouponTableHead />
        <TableBody>
          {coupons.map((coupon) => (
            <TableRow key={coupon._id.toString()}>
              <TableCell className="font-mono font-medium">{coupon.code}</TableCell>
              <TableCell className="capitalize">{coupon.discountType.replace('_', ' ')}</TableCell>
              <TableCell>
                {coupon.discountType === 'percentage' && `${coupon.discountValue}%`}
                {coupon.discountType === 'fixed_amount' && `Rs. ${coupon.discountValue}`}
                {coupon.discountType === 'free_shipping' && 'Free'}
              </TableCell>
              <TableCell className="text-sm">
                {new Date(coupon.startDate).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' })} - {new Date(coupon.endDate).toLocaleDateString('en-PK', { timeZone: 'Asia/Karachi' })}
              </TableCell>
              <TableCell className="text-sm">
                {coupon.usedCount} / {coupon.usageLimitPerCoupon || '∞'}
              </TableCell>
              <TableCell>
                <Badge variant={coupon.isActive ? "default" : "secondary"}>
                  {coupon.isActive ? "Active" : "Inactive"}
                </Badge>
              </TableCell>
              <TableCell>
                <CouponActions couponId={coupon._id.toString()} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function CouponTableHead() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Code</TableHead>
        <TableHead>Type</TableHead>
        <TableHead>Discount</TableHead>
        <TableHead>Validity</TableHead>
        <TableHead>Usage</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="w-[80px]"></TableHead>
      </TableRow>
    </TableHeader>
  );
}

export function CouponListSkeleton() {
  return (
    <div className="overflow-x-auto">
      <Table>
        <CouponTableHead />
        <TableBody>
          {Array.from({ length: 5 }).map((_, index) => (
            <TableRow key={index}>
              <TableCell><Skeleton className="h-4 w-24" /></TableCell>
              <TableCell><Skeleton className="h-4 w-20" /></TableCell>
              <TableCell><Skeleton className="h-4 w-14" /></TableCell>
              <TableCell><Skeleton className="h-4 w-40" /></TableCell>
              <TableCell><Skeleton className="h-4 w-12" /></TableCell>
              <TableCell><Skeleton className="h-6 w-16" /></TableCell>
              <TableCell><Skeleton className="size-8 rounded-lg" /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
