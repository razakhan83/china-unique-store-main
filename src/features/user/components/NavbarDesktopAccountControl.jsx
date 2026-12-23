'use client';

import { useTransition } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { User } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

const NavbarAccountMenu = dynamic(() => import('@/features/user/components/NavbarAccountMenu'), {
  ssr: false,
  loading: () => (
    <span className="hidden size-10 items-center justify-center md:flex">
      <User strokeWidth={1.5} className="size-[1.45rem]" />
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
    <div className="hidden md:block">
      <Button
        variant="ghost"
        size="icon-lg"
        disabled={isLeaving}
        onClick={openSignIn}
        className={`nav-profile-button overflow-hidden ${navActionButtonClass}`}
        title="Account"
      >
        <span className="relative flex size-6 items-center justify-center">
          {isLeaving ? <Spinner className="size-5" /> : <User strokeWidth={1.5} className="size-[1.45rem]" />}
        </span>
      </Button>
    </div>
  );
}
