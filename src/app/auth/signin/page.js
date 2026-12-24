import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Suspense } from 'react';

import GoogleSignInButton, { GoogleSignInButtonSkeleton } from '@/features/user/components/GoogleSignInButton';
import { SignInDesktop, SignInMobile } from '@/features/user/components/SignIn';
import SignInBackButton from '@/features/user/components/SignInBackButton';
import SignInFormClient, { SignInFormSkeleton } from '@/features/user/components/SignInFormClient';

export const metadata = {
  title: 'Sign In',
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <>
      <SignInMobile
        backButton={
          <Suspense fallback={
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90 transition-colors hover:text-white">
              <ArrowLeft className="size-6 drop-shadow-sm" />
            </Link>
          }>
            <SignInBackButton iconClassName="size-6 drop-shadow-sm" text="" className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90 transition-colors hover:text-white" />
          </Suspense>
        }
        googleButton={
          <Suspense fallback={<GoogleSignInButtonSkeleton className="h-12 rounded-xl" />}>
            <GoogleSignInButton className="h-12 rounded-xl text-sm font-medium bg-card ring-1 ring-inset ring-border hover:bg-muted/50 border-0" />
          </Suspense>
        }
      />
      <SignInDesktop
        backButton={
          <Suspense fallback={
            <Link href="/" className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              <ArrowLeft className="size-4" />
              <span>Back</span>
            </Link>
          }>
            <SignInBackButton />
          </Suspense>
        }
        form={
          <Suspense fallback={<SignInFormSkeleton />}>
            <SignInFormClient />
          </Suspense>
        }
        googleButton={
          <Suspense fallback={<GoogleSignInButtonSkeleton className="h-11 rounded-lg" />}>
            <GoogleSignInButton className="h-11 text-sm bg-card ring-1 ring-inset ring-border hover:bg-muted/50 border-0" />
          </Suspense>
        }
      />
    </>
  );
}
