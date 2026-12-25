import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Suspense } from 'react';

import MobileBottomNavLinks from '@/components/MobileBottomNavLinks';
import { buttonVariants } from '@/components/ui/button-variants';
import GoogleSignInButton, { GoogleSignInButtonSkeleton } from '@/features/user/components/GoogleSignInButton';
import { SignInDesktop, SignInMobile } from '@/features/user/components/SignIn';
import SignInBackButton from '@/features/user/components/SignInBackButton';
import SignInFormClient, { SignInFormSkeleton } from '@/features/user/components/SignInFormClient';
import { cn } from '@/lib/utils';

export const metadata = {
  title: 'Sign In',
  robots: { index: false, follow: false },
};

// Both layouts show it on the green panel, with the arrow on the text edge.
const backClass = '-ml-3 text-primary-foreground hover:bg-primary-deep hover:text-primary-foreground focus-visible:border-white focus-visible:ring-white/50';

function BackButton() {
  return (
    <Suspense fallback={
      <Link href="/" className={cn(buttonVariants({ variant: 'ghost' }), backClass)}>
        <ArrowLeft data-icon="inline-start" aria-hidden="true" />
        Back
      </Link>
    }>
      <SignInBackButton className={backClass} />
    </Suspense>
  );
}

function GoogleButton() {
  return (
    <Suspense fallback={<GoogleSignInButtonSkeleton className="h-(--control-lg) rounded-lg" />}>
      <GoogleSignInButton />
    </Suspense>
  );
}

export default function SignInPage() {
  return (
    <>
      <SignInMobile backButton={<BackButton />} googleButton={<GoogleButton />} />
      <SignInDesktop
        backButton={<BackButton />}
        form={
          <Suspense fallback={<SignInFormSkeleton />}>
            <SignInFormClient />
          </Suspense>
        }
        googleButton={<GoogleButton />}
      />
      <MobileBottomNavLinks activeHref="/auth/signin" />
    </>
  );
}
