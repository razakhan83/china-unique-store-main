'use client';

import { callbackPath } from '@/features/user/user-callback-path';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

/** Reads the URL, so the page must wrap it in <Suspense>. */
export default function SignInBackButton({ className, iconClassName = 'size-4', text = 'Back' }) {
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
    <button
      type="button"
      onClick={handleClick}
      className={className || "group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"}
    >
      <ArrowLeft className={iconClassName} />
      {text ? <span>{text}</span> : null}
    </button>
  );
}
