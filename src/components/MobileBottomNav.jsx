'use client';

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { MapPin, Package, Search, ShoppingBag, UserRound, X } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCartActions, useCartItems, useCartUi } from '@/context/CartContext';
import { scrollBehavior } from '@/lib/motion';
import { cn } from '@/lib/utils';

const MobileAccountDrawer = dynamic(() => import('@/components/MobileAccountDrawer'), { ssr: false });

function HomeIcon({ active }) {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'}>
      <path
        d="M2 10.8Q2 9 3.35 7.8L9.7 2.35Q12 .4 14.3 2.35L20.65 7.8Q22 9 22 10.8V19Q22 22 19 22H16Q14.6 22 14.6 20.6V15A2.6 2.6 0 0 0 9.4 15V20.6Q9.4 22 8 22H5Q2 22 2 19Z"
        stroke="currentColor"
        strokeWidth={active ? 0.6 : 2}
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MobileNavButton({
  active = false,
  icon: Icon,
  label,
  onClick,
  href,
  iconSwap,
  badge,
}) {
  const content = (
    <>
      <span aria-hidden="true" className="relative grid place-items-center">
        {iconSwap ?? <Icon size={25} strokeWidth={active ? 2.4 : 2.1} />}
        {badge > 0 && (
          <span className="absolute -right-2 -bottom-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </span>
      <span className="sr-only">{label}</span>
    </>
  );

  const baseClassName = 'relative grid h-11 min-w-0 flex-1 place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-primary motion-safe:transition-transform active:scale-90';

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
  const { cartCount } = useCartItems();
  const accountClosedAt = useRef(0);

  const isCoveredByPanel = isSidebarOpen || isCartOpen;
  const activeTab = isSearchOpen ? 3 : accountOpen ? 4 : pathname === '/' ? 0
    : pathname.startsWith('/orders') ? 1 : pathname.startsWith('/settings') ? 4 : -1;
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
          'pointer-events-none fixed inset-x-0 bottom-0 z-[350] px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] motion-safe:transition-[translate,opacity] duration-300 ease-out md:hidden',
          isCoveredByPanel ? 'translate-y-full opacity-0' : 'translate-y-0 opacity-100',
          hidesOnScroll && 'in-data-[nav-hidden=true]:translate-y-full in-data-[nav-hidden=true]:opacity-0 in-data-[nav-hidden=true]:pointer-events-none',
        )}
      >
        <div className="relative mx-auto max-w-md">
          <nav
            aria-label="Mobile navigation"
            inert={isCoveredByPanel}
            className={cn(
              'pointer-events-auto flex rounded-full bg-white px-2 py-1.5 text-black shadow-[0_2px_12px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.04)]',
              hidesOnScroll && 'in-data-[nav-hidden=true]:pointer-events-none'
            )}
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 mx-auto max-w-md px-2">
              <div
                className="h-11 w-1/5 rounded-full bg-[#f0f1f4] motion-safe:transition-[transform,opacity] duration-300 ease-out"
                style={{ transform: `translateX(${Math.max(0, activeTab) * 100}%)`, opacity: activeTab < 0 ? 0 : 1 }}
              />
            </div>
            <MobileNavButton
              iconSwap={<HomeIcon active={activeTab === 0} />}
              label="Home"
              href="/"
              onClick={() => {
                closeMobilePanels();
                window.scrollTo({ top: 0, behavior: scrollBehavior() });
              }}
              active={activeTab === 0}
            />
            <MobileNavButton
              icon={session ? Package : MapPin}
              label={session ? 'My Orders' : 'Track Order'}
              onClick={() => {
                closeMobilePanels();
                onNavigate('/orders');
              }}
              active={activeTab === 1}
            />
            <MobileNavButton
              icon={ShoppingBag}
              label={cartCount ? `Cart (${cartCount})` : 'Cart'}
              badge={cartCount}
              onClick={() => {
                closeMobilePanels();
                setIsCartOpen(true);
              }}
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
              active={activeTab === 3}
              iconSwap={isSearchOpen ? <X className="size-5" strokeWidth={2.5} /> : undefined}
            />
            <MobileNavButton
              icon={UserRound}
              label="Account"
              onClick={handleAccountClick}
              active={activeTab === 4}
              iconSwap={accountOpen ? <X size={24} /> : session?.user?.image ? (
                <Avatar className="size-7">
                  <AvatarImage src={session.user.image} alt="" />
                  <AvatarFallback><UserRound size={22} /></AvatarFallback>
                </Avatar>
              ) : undefined}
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
