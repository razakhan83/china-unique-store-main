'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const WebsiteFeedbackModal = dynamic(() => import('@/features/feedback/components/WebsiteFeedbackModal'), {
  ssr: false,
});

export default function WebsiteFeedbackButton({ className = '', variant = 'list-item', children }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {variant === 'button' ? (
        <Button type="button" variant="soft" size="sm" onClick={() => setOpen(true)} className={className}>
          {children || 'Give website feedback'}
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn('inline-flex items-center text-left', className)}
        >
          {children || 'Website feedback'}
        </button>
      )}

      {open && <WebsiteFeedbackModal open={open} onOpenChange={setOpen} />}
    </>
  );
}
