'use client';

import { callbackPath } from '@/features/user/user-callback-path';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { Button } from '@/components/ui/button';

/** Reads the URL, so the page must wrap it in <Suspense>. */
export default function SignInBackButton({ className }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get('callbackUrl');

  const handleClick = (e) => {
    e.preventDefault();
    if (callbackUrl) {
      router.push(callbackPath(callbackUrl, '/', window.location.origin));
    } else {
      router.back();
    }
  };

  return (
    <Button type="button" variant="ghost" onClick={handleClick} className={className}>
      <ArrowLeft data-icon="inline-start" aria-hidden="true" />
      Back
    </Button>
  );
}
