'use client';

import { runTask } from '@/lib/runTask';
import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { generateInvoice } from '@/features/invoice/invoice-generator';
import { toast } from 'sonner';

export default function InvoiceButton({ order, branding }) {
  const [loading, setLoading] = useState(false);

  const handleDownload = async () => {
    await runTask(async () => {
      setLoading(true);
      await generateInvoice(order, branding);
      toast.success('Invoice downloaded');
    }, (error) => {
      console.error('Invoice generation failed:', error);
      toast.error('Unable to create the invoice. Check your connection and try again.');
    }, () => {
      setLoading(false);
    });
  };

  return (
    <Button variant="outline" onClick={handleDownload} loading={loading}>
      {loading ? null : <Download data-icon="inline-start" />}
      Invoice
    </Button>
  );
}
