'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { trackGuestOrderAction } from '@/features/order/order-actions';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

export default function GuestOrderLookupForm() {
  const router = useRouter();
  const [orderId, setOrderId] = useState('');
  const [phone, setPhone] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event) {
    event.preventDefault();
    if (!orderId.trim() || !phone.trim()) return;
    setSubmitError('');

    startTransition(async () => {
      try {
        const result = await trackGuestOrderAction({
          orderId: orderId.trim(),
          phone: phone.trim(),
        });

        if (result?.success && result.redirectUrl) {
          toast.success('Order found. Opening tracking details.');
          router.push(result.redirectUrl);
          return;
        }

        const message = result?.error || 'No order matches these details. Check the order ID and phone number.';
        setSubmitError(message);
        toast.error(message);
      } catch {
        const message = 'Unable to check your order. Check your connection and try again.';
        setSubmitError(message);
        toast.error(message);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="guest-order-id">Order ID</FieldLabel>
          <Input
            id="guest-order-id"
            name="orderId"
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="ORD-ABC123"
            value={orderId}
            onChange={(event) => setOrderId(event.target.value.toUpperCase())}
            aria-invalid={Boolean(submitError)}
            aria-describedby={submitError ? 'guest-order-error' : undefined}
            disabled={isPending}
            required
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="guest-order-phone">Phone number</FieldLabel>
          <Input
            id="guest-order-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="0300 1234567"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            aria-invalid={Boolean(submitError)}
            aria-describedby={submitError ? 'guest-order-error' : undefined}
            disabled={isPending}
            required
          />
          <FieldError id="guest-order-error">{submitError}</FieldError>
        </Field>

        <Button type="submit" size="lg" loading={isPending}>
          {isPending ? 'Checking order…' : 'Track order'}
        </Button>
      </FieldGroup>
    </form>
  );
}
