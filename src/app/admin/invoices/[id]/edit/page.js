import { Suspense } from 'react';

import { EditInvoice, InvoiceFormSkeleton } from '@/features/invoice/components/admin/InvoiceEditor';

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
