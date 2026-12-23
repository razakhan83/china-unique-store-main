import { Suspense } from 'react';

import { InvoiceDetail, InvoiceDetailSkeleton } from '@/features/invoice/components/admin/InvoiceDetail';
import { getInvoiceMetadata } from '@/features/invoice/invoice-metadata';

export function generateMetadata({ params }) {
  return params.then(({ id }) => getInvoiceMetadata(id));
}

export default function InvoiceDetailPage({ params }) {
  return (
    <Suspense fallback={<InvoiceDetailSkeleton />}>
      {params.then(({ id }) => (
        <InvoiceDetail id={id} />
      ))}
    </Suspense>
  );
}
