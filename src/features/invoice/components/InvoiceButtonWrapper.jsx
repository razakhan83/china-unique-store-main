'use client';

import dynamic from 'next/dynamic';

import { Skeleton } from '@/components/ui/skeleton';

const InvoiceButton = dynamic(() => import('@/features/invoice/components/InvoiceButton'), {
  ssr: false,
  loading: () => <Skeleton className="h-11 w-[103px] rounded-lg" />,
});

export default function InvoiceButtonWrapper(props) {
  return <InvoiceButton {...props} />;
}
