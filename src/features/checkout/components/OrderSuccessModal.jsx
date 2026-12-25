'use client';

import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Check } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import CopyButton from '@/features/order/components/CopyButton';

export default function OrderSuccessModal({ isOpen, onClose, orderId, paymentMethod = 'cod', whatsappUrl = '' }) {
  const isBankDeposit = paymentMethod === 'bank';
  const router = useRouter();
  const { status } = useSession();
  const isSignedIn = status === 'authenticated';

  const handleClose = () => {
    if (onClose) onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) handleClose();
    }}>
      <DialogContent className="gap-6 rounded-2xl bg-card p-6 sm:max-w-md sm:p-8">
        <DialogHeader className="items-center text-center">
          <span className="success-pop mb-2 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-7" strokeWidth={2.5} aria-hidden />
          </span>
          <DialogTitle><span className="type-section">Order confirmed</span></DialogTitle>
          <DialogDescription>Thank you for your purchase. Keep this order ID for tracking.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted py-1 pr-1 pl-4">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Order ID</p>
            <p className="text-base font-bold break-all tabular-nums">{orderId}</p>
          </div>
          <CopyButton text={orderId} />
        </div>

        {isBankDeposit ? (
          <div className="border-t border-border pt-5">
            <p className="font-semibold">Next step: send your payment slip</p>
            <p className="mt-1 text-muted-foreground">
              Transfer the order total to the bank account shown at checkout, then send the payment slip with your order ID on WhatsApp. We dispatch after the payment is verified.
            </p>
            {whatsappUrl ? (
              <Button
                variant="soft"
                className="mt-3 w-full"
                render={<a href={whatsappUrl} target="_blank" rel="noopener noreferrer" />}
                nativeButton={false}
              >
                Send slip on WhatsApp
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          {isSignedIn ? (
            <>
              <Button type="button" size="lg" onClick={handleClose}>Continue shopping</Button>
              <Button type="button" size="lg" variant="outline" onClick={() => router.push('/orders')}>View my order</Button>
            </>
          ) : (
            <>
              <Button type="button" size="lg" onClick={() => router.push('/orders')}>Track your order</Button>
              <Button type="button" size="lg" variant="outline" onClick={() => router.push('/auth/signin?callbackUrl=/orders')}>
                Sign in to your account
              </Button>
              <p className="mt-1 text-center text-xs text-muted-foreground">Sign in to see your full order history.</p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
