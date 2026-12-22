'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Home, MapPin, Package, Search, User, X } from 'lucide-react';

import { useCartActions, useCartUi } from '@/context/CartContext';
import { scrollBehavior } from '@/lib/motion';
import { cn } from '@/lib/utils';

const MobileAccountDrawer = dynamic(() => import('@/components/MobileAccountDrawer'), { ssr: false });

function MobileNavButton({
  active = false,
  icon: Icon,
  label,
  onClick,
  href,
  iconSwap,
}) {
  const content = (
    <div className="relative flex flex-col items-center gap-1 justify-center w-full h-full">
      <span
        className={cn(
          'flex items-center justify-center transition-colors duration-200',
          active ? 'text-primary' : 'text-muted-foreground'
        )}
      >
        {iconSwap ? (
          iconSwap
        ) : (
          <Icon className={cn('w-6 h-6', active ? 'stroke-[2.2]' : 'stroke-[1.5]')} />
        )}
      </span>
      <span
        className={cn(
          'text-xs font-medium transition-colors duration-200',
          active ? 'text-primary font-bold' : 'text-muted-foreground'
        )}
      >
        {label}
      </span>
    </div>
  );

  const baseClassName = 'relative flex flex-1 flex-col items-center justify-center pt-2 pb-1.5 outline-none w-full h-full min-h-[50px]';

  if (href) {
    return (
      <Link href={href} aria-current={active ? 'page' : undefined} onClick={onClick} className={baseClassName}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={baseClassName}>
      {content}
    </button>
  );
}

export default function MobileBottomNav({
  pathname,
  isSearchOpen,
  onSearchOpenChange,
  accountOpen,
  onAccountOpenChange,
  onNavigate,
}) {
  const { data: session } = useSession();
  const router = useRouter();
  const { setIsCartOpen, setIsSidebarOpen } = useCartActions();
  const { isCartOpen, isSidebarOpen } = useCartUi();
  const accountClosedAt = useRef(0);

  const isCoveredByPanel = isSidebarOpen || isCartOpen;
  const hidesOnScroll = !isSearchOpen && (pathname === '/' || pathname.startsWith('/products'));

  useEffect(() => {
    router.prefetch('/orders');
    router.prefetch('/auth/signin');
  }, [router]);

  function changeAccountPanel(open) {
    if (!open) accountClosedAt.current = Date.now();
    onAccountOpenChange(open);
  }

  function closeMobilePanels() {
    onSearchOpenChange(false);
    if (accountOpen) changeAccountPanel(false);
    setIsCartOpen(false);
    setIsSidebarOpen(false);
  }

  function handleAccountClick() {
    if (accountOpen) {
      changeAccountPanel(false);
      return;
    }

    closeMobilePanels();
    if (!session) {
      const returnTo = window.location.pathname + window.location.search;
      router.push(`/auth/signin?callbackUrl=${encodeURIComponent(returnTo)}`);
      return;
    }
    // The tap that closed the panel must not open it again.
    if (Date.now() - accountClosedAt.current >= 300) changeAccountPanel(true);
  }

  return (
    <>
      <div
        className={cn(
          'fixed inset-x-0 bottom-0 z-[350] md:hidden bg-background border-t border-border/70 shadow-[0_-8px_22px_rgba(0,0,0,0.05)] transition duration-300 ease-in-out',
          isCoveredByPanel ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100',
          hidesOnScroll && 'in-data-[nav-hidden=true]:translate-y-full in-data-[nav-hidden=true]:opacity-0 in-data-[nav-hidden=true]:pointer-events-none',
        )}
      >
        <div className="mx-auto w-full max-w-xl">
          <nav
            aria-label="Mobile navigation"
            className="flex items-stretch justify-around px-1 pb-[calc(env(safe-area-inset-bottom)+0.4rem)]"
          >
            <MobileNavButton
              icon={Home}
              label="Home"
              href="/"
              onClick={() => {
                closeMobilePanels();
                window.scrollTo({ top: 0, behavior: scrollBehavior() });
              }}
              active={pathname === '/'}
            />
            <MobileNavButton
              icon={Search}
              label="Search"
              onClick={() => {
                if (isSearchOpen) {
                  onSearchOpenChange(false);
                  return;
                }
                closeMobilePanels();
                onSearchOpenChange(true);
              }}
              active={isSearchOpen}
              iconSwap={isSearchOpen ? <X className="size-5" strokeWidth={2.5} /> : undefined}
            />
            <MobileNavButton
              icon={session ? Package : MapPin}
              label={session ? 'My Orders' : 'Track Order'}
              onClick={() => {
                closeMobilePanels();
                onNavigate('/orders');
              }}
              active={pathname.startsWith('/orders')}
            />
            <MobileNavButton
              icon={User}
              label="Account"
              onClick={handleAccountClick}
              active={accountOpen || pathname.startsWith('/settings')}
              iconSwap={accountOpen ? <X className="size-5" strokeWidth={2.5} /> : undefined}
            />
          </nav>
        </div>
      </div>

      {session ? (
        <MobileAccountDrawer
          session={session}
          open={accountOpen}
          onOpenChange={changeAccountPanel}
          onNavigate={onNavigate}
        />
      ) : null}
    </>
  );
}
