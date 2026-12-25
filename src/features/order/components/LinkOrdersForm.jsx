'use client';

import { useState, useTransition } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { linkOrdersAction } from '@/features/order/order-actions';
import { toast } from 'sonner';

export default function LinkOrdersForm() {
  const [phone, setPhone] = useState('');
  const [isPending, startTransition] = useTransition();
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!phone.trim()) return;
    setSubmitError('');

    startTransition(async () => {
      try {
        const result = await linkOrdersAction(phone.trim());
        if (result.success) {
          setIsSuccess(true);
          toast.success(result.message);
        } else {
          const message = result.error || 'Could not find any orders with this phone number.';
          setSubmitError(message);
          toast.error(message);
        }
      } catch {
        setSubmitError('Unable to link your orders. Check your connection and try again.');
        toast.error('Unable to link your orders. Check your connection and try again.');
      }
    });
  }

  if (isSuccess) {
    return (
      <Alert role="status" className="border-success/20 bg-success/10 text-success">
        <CheckCircle2 />
        <AlertTitle>Orders linked</AlertTitle>
        <AlertDescription className="text-success">
          Refreshing your orders so the newly linked items appear.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <section aria-labelledby="link-orders-title" className="max-w-xl">
      <h2 id="link-orders-title" className="type-title">Missing an order?</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Enter the phone number used in previous orders to link them to your account.
      </p>
      <form onSubmit={handleSubmit} className="mt-4">
        <Field data-invalid={submitError ? 'true' : undefined}>
          <FieldLabel htmlFor="link-orders-phone">Phone number</FieldLabel>
          <div className="flex gap-2">
            <Input
              id="link-orders-phone"
              type="tel"
              autoComplete="tel"
              placeholder="0300 1234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isPending}
              aria-invalid={Boolean(submitError)}
              aria-describedby={submitError ? 'link-orders-error' : undefined}
              required
            />
            <Button type="submit" variant="outline" loading={isPending}>Link orders</Button>
          </div>
          <FieldError id="link-orders-error">{submitError}</FieldError>
        </Field>
      </form>
    </section>
  );
}
