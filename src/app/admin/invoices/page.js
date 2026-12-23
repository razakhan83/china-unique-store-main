import { Suspense } from 'react';

import { AdminInvoices, AdminInvoicesSkeleton } from '@/features/invoice/components/admin/AdminInvoices';

export const metadata = {
  title: 'Invoices | China Unique Admin',
};

export default function AdminInvoicesPage() {
  return (
    <Suspense fallback={<AdminInvoicesSkeleton />}>
      <AdminInvoices />
    </Suspense>
  );
}
