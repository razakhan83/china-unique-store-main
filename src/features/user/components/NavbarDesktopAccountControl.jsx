'use client';

import { useTransition } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { UserRound } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

const NavbarAccountMenu = dynamic(() => import('@/features/user/components/NavbarAccountMenu'), {
  ssr: false,
  loading: () => (
    <span className="hidden size-11 items-center justify-center md:flex">
      <UserRound className="size-6" />
    </span>
  ),
});

export default function NavbarDesktopAccountControl({ navActionButtonClass = '' }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isLeaving, startTransition] = useTransition();

  function openSignIn() {
    if (status === 'loading') return;
    const returnTo = window.location.pathname + window.location.search;
    startTransition(() => router.push(`/auth/signin?callbackUrl=${encodeURIComponent(returnTo)}`));
  }

  if (session) return <NavbarAccountMenu session={session} />;

  return (
    <Button
      variant="ghost"
      size="icon"
      disabled={isLeaving}
      onClick={openSignIn}
      className={cn('nav-profile-button', navActionButtonClass, 'hidden md:inline-flex')}
      aria-label="Account"
      title="Account"
    >
      {isLeaving ? <Spinner className="size-5" /> : <UserRound className="size-6" />}
    </Button>
  );
}
