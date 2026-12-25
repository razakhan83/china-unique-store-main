import Link from 'next/link';
import { Check } from 'lucide-react';

import { StoreBrandLogo } from '@/components/StoreBrand';
import { FieldSeparator } from '@/components/ui/field';
import { cn } from '@/lib/utils';

const BENEFITS = [
  { title: 'Faster checkout', text: 'Your saved delivery details are filled in for you.' },
  { title: 'Track your orders', text: 'See your order history and where each delivery is.' },
  { title: 'Save favorites', text: 'Keep a wishlist of products to buy later.' },
];

function Benefits({ className }) {
  return (
    <ul className={cn('flex flex-col gap-4', className)}>
      {BENEFITS.map(({ title, text }) => (
        <li key={title} className="flex gap-3">
          <Check className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="text-base font-semibold">{title}</p>
            <p className="text-sm text-(--benefit-text)">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The sign-in screen below the desktop breakpoint. The page passes in the parts that load on their own. */
export function SignInMobile({ backButton, googleButton }) {
  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-background lg:hidden">
      <div className="bg-primary px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-8 text-primary-foreground">
        <div className="mx-auto w-full max-w-sm">
          {backButton}
          <h1 className="type-page mt-4">Sign in</h1>
          <p className="mt-2 text-base text-primary-muted">See your orders and save your delivery details.</p>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+var(--mobile-bottom-nav-offset)+1rem)] md:pb-6">
        {googleButton}
        <Benefits className="mt-8 text-foreground [--benefit-text:var(--color-muted-foreground)] [&_svg]:text-primary" />

        <div className="mt-auto flex gap-5 pt-8 text-sm text-muted-foreground">
          <Link href="/terms-of-service" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground">
            Terms of service
          </Link>
          <Link href="/privacy-policy" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground">
            Privacy policy
          </Link>
        </div>
      </div>
    </div>
  );
}

/** The sign-in screen from the desktop breakpoint up. */
export function SignInDesktop({ backButton, form, googleButton }) {
  return (
    <div className="hidden min-h-[100dvh] w-full bg-card lg:grid lg:grid-cols-[2fr_3fr]">
      <div className="flex flex-col justify-between gap-10 bg-primary p-10 text-primary-foreground xl:p-14">
        <div>{backButton}</div>
        <div className="max-w-sm">
          <p className="type-section">Your orders, addresses and wishlist in one place</p>
          <Benefits className="mt-8 [--benefit-text:var(--color-primary-muted)]" />
        </div>
        <div aria-hidden="true" className="h-11" />
      </div>

      <div className="flex flex-col items-center justify-center p-10">
        <div className="w-full max-w-sm">
          <StoreBrandLogo variant="light-surface" trimmed className="w-fit" />
          <h1 className="type-page mt-8">Sign in</h1>
          <p className="mt-2 mb-6 text-sm text-muted-foreground">Enter your details to access your account.</p>

          {form}

          <FieldSeparator className="my-4 [&>[data-slot=field-separator-content]]:bg-card">or</FieldSeparator>

          {googleButton}

          <p className="mt-6 text-sm text-muted-foreground">
            By continuing, you agree to our{' '}
            <Link href="/terms-of-service" className="font-medium underline underline-offset-4 hover:text-foreground">Terms of service</Link>{' '}
            and{' '}
            <Link href="/privacy-policy" className="font-medium underline underline-offset-4 hover:text-foreground">Privacy policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
