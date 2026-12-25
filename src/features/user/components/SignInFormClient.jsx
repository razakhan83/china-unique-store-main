'use client';

import { runTask } from '@/lib/runTask';
import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { callbackPath } from '@/features/user/user-callback-path';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { FieldGroup, Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';

export default function SignInFormClient() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get('callbackUrl') || '/';
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email');
    const password = formData.get('password');
    
    await runTask(async () => {
      const res = await signIn('credentials', {
        email,
        password,
        redirect: false,
        callbackUrl: callbackPath(callbackUrl, '/', window.location.origin),
      });

      if (res?.error) {
        const message = 'The email or password is not correct.';
        setError(message);
        toast.error(message);
      } else if (res?.url) {
        window.location.href = callbackPath(res.url, '/', window.location.origin);
      }
    }, () => {
      const message = 'Unable to sign in. Check your connection and try again.';
      setError(message);
      toast.error(message);
    }, () => {
      setIsLoading(false);
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" name="email" type="email" placeholder="name@example.com" required autoComplete="email" aria-invalid={Boolean(error)} aria-describedby={error ? 'signin-error' : undefined} />
        </Field>
        <Field data-invalid={error ? true : undefined}>
          <FieldLabel htmlFor="password">Password</FieldLabel>
          <Input id="password" name="password" type="password" placeholder="••••••••" required autoComplete="current-password" aria-invalid={Boolean(error)} aria-describedby={error ? 'signin-error' : undefined} />
        </Field>
        {error ? <FieldError id="signin-error">{error}</FieldError> : null}
      </FieldGroup>

      <Button type="submit" disabled={isLoading} size="lg" className="mt-6 w-full">
        {isLoading ? <Spinner data-icon="inline-start" /> : null}
        {isLoading ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  );
}

/** Same fields and button as the form. */
export function SignInFormSkeleton() {
  return (
    <div>
      <div className="flex flex-col gap-5">
        {['2.5rem', '4.25rem'].map((width) => (
          <div key={width} className="flex flex-col gap-2">
            <SkeletonLines className="text-sm leading-snug" widths={[width]} />
            <Skeleton className="h-(--control-field) w-full rounded-lg" />
          </div>
        ))}
      </div>
      <Skeleton className="mt-6 h-(--control-lg) w-full rounded-lg" />
    </div>
  );
}
