import Link from 'next/link';
import { MapPin, Search, ShoppingBag, UserRound } from 'lucide-react';

import HomeIcon from '@/components/icons/HomeIcon';
import { cn } from '@/lib/utils';

const TABS = [
  { href: '/', label: 'Home' },
  { href: '/orders', label: 'Track Order', icon: MapPin },
  { href: '/cart', label: 'Cart', icon: ShoppingBag },
  { href: '/search', label: 'Search', icon: Search },
  { href: '/auth/signin', label: 'Account', icon: UserRound },
];

/**
 * The phone bar as plain links, in the same place and size as MobileBottomNav.
 * It stands in until the full bar has loaded, and serves pages outside the store layout.
 */
export default function MobileBottomNavLinks({ activeHref }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[350] px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:hidden">
      <nav
        aria-label="Mobile navigation"
        className="mobile-floating-bar pointer-events-auto mx-auto flex max-w-md bg-card px-2 py-1.5 text-foreground"
      >
        {TABS.map(({ href, label, icon: Icon }) => {
          const isActive = href === activeHref;
          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'grid h-11 min-w-0 flex-1 place-items-center rounded-full outline-none transition-[scale] duration-150 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring',
                isActive && 'bg-primary-soft text-primary',
              )}
            >
              {Icon ? <Icon aria-hidden="true" size={25} strokeWidth={isActive ? 2.4 : 2.1} /> : <HomeIcon active={isActive} />}
              <span className="sr-only">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
