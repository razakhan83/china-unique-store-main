import { Suspense } from 'react';

import { EditInvoice } from '@/features/invoice/components/admin/EditInvoice';
import { InvoiceFormSkeleton } from '@/features/invoice/components/admin/NewInvoice';

export const metadata = {
  title: 'Edit Invoice | China Unique Admin',
};

export default function EditInvoicePage({ params }) {
  return (
    <Suspense fallback={<InvoiceFormSkeleton edit />}>
      {params.then(({ id }) => (
        <EditInvoice id={id} />
      ))}
    </Suspense>
  );
}
