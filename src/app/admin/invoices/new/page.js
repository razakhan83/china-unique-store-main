import { Suspense } from 'react';

import { NewInvoice, InvoiceFormSkeleton } from '@/features/invoice/components/admin/InvoiceEditor';

export const metadata = {
  title: 'New Invoice | China Unique Admin',
};

export default function NewInvoicePage() {
  return (
    <Suspense fallback={<InvoiceFormSkeleton />}>
      <NewInvoice />
    </Suspense>
  );
}
