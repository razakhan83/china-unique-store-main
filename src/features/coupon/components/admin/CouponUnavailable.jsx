'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { Spinner } from '@/components/ui/spinner';

/** Sends the admin back to the list when the coupon to edit cannot be loaded. */
export default function CouponUnavailable() {
  const router = useRouter();

  useEffect(() => {
    toast.error('Failed to fetch coupon details');
    router.push('/admin/marketing/coupons');
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <Spinner className="size-8 text-primary" />
    </div>
  );
}
