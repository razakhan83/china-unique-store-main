'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePathname, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Loader2 } from 'lucide-react';

import { callbackPath } from '@/features/user/user-callback-path';
import { cn } from '@/lib/utils';

function GoogleSignInButtonContent({ className, callbackUrl }) {
  const [isLoading, setIsLoading] = useState(false);

  // Coming back from Google without signing in can restore this page as it was left,
  // spinner included. Reset when the browser restores it (pageshow) and when Next.js
  // shows a kept-alive route again (the effect runs anew).
  useEffect(() => {
    const reset = () => setIsLoading(false);
    reset();
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  const handleSignIn = async () => {
    setIsLoading(true);
    try {
      await signIn('google', { callbackUrl: callbackPath(callbackUrl, '/', window.location.origin) });
    } catch (error) {
      console.error('Sign in error:', error);
      setIsLoading(false);
    }
    // We don't necessarily set isLoading(false) in a finally block 
    // because if signIn redirects, the component will unmount. 
    // If we set it to false before navigation completes, the loader will stop spinning too early.
  };

  return (
    <Button
      variant="outline"
      disabled={isLoading}
      className={`relative flex w-full items-center justify-center gap-3 border bg-background py-6 font-medium text-foreground transition duration-300 hover:bg-muted/50 shadow-none ${className}`}
      onClick={handleSignIn}
    >
      {isLoading ? (
        <Loader2 className="size-5 animate-spin text-primary" />
      ) : (
        <svg
          className="size-5"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
      )}
      <span>{isLoading ? 'Connecting...' : 'Continue with Google'}</span>
    </Button>
  );
}

function GoogleSignInButtonCurrentUrl({ className }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get('callbackUrl') || `${pathname || '/'}${searchParams?.toString() ? `?${searchParams.toString()}` : ''}`;
  return <GoogleSignInButtonContent className={className} callbackUrl={callbackUrl} />;
}

/** Without `callbackUrl` it reads the current URL, so the page must wrap it in <Suspense>. */
export default function GoogleSignInButton({ className, callbackUrl: callbackUrlOverride }) {
  if (callbackUrlOverride) {
    return <GoogleSignInButtonContent className={className} callbackUrl={callbackUrlOverride} />;
  }

  return <GoogleSignInButtonCurrentUrl className={className} />;
}

/** Pass the height and corner classes the button gets on that page. */
export function GoogleSignInButtonSkeleton({ className }) {
  return <Skeleton className={cn('w-full', className)} />;
}
