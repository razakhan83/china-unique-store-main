'use client';

import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useCartActions, useCartUi } from '@/features/cart/providers/CartContext';
import { cn } from '@/lib/utils';

export function MenuIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className={className}>
      <path d="M4 6h12M4 12h16M4 18h14" />
    </svg>
  );
}

/** Opens and closes the phone menu. */
export default function NavbarMenuButton() {
  const { isSidebarOpen } = useCartUi();
  const { openSidebar, setIsSidebarOpen } = useCartActions();

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => (isSidebarOpen ? setIsSidebarOpen(false) : openSidebar())}
      aria-label={isSidebarOpen ? 'Close menu' : 'Open menu'}
      className="-ml-2.5 rounded-full md:hidden"
    >
      <span className="relative size-6">
        <MenuIcon className={cn('absolute inset-0 size-full transition-[opacity,scale,rotate] duration-200', isSidebarOpen && 'scale-50 rotate-90 opacity-0')} />
        <X className={cn('absolute inset-0 size-full transition-[opacity,scale,rotate] duration-200', !isSidebarOpen && 'scale-50 -rotate-90 opacity-0')} />
      </span>
    </Button>
  );
}
