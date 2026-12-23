'use client';

import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useCartActions, useCartUi } from '@/features/cart/providers/CartContext';
import { cn } from '@/lib/utils';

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
      className="md:hidden relative"
    >
      <span className="relative flex size-6 items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={cn('absolute inset-0 size-full transition-[opacity,transform] duration-200', isSidebarOpen ? 'opacity-0 scale-50 rotate-90' : 'opacity-100 scale-100 rotate-0')}>
          <line x1="4" y1="6" x2="16" y2="6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="4" y1="18" x2="18" y2="18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <X strokeWidth={2.2} className={cn('absolute inset-0 size-full transition-[opacity,transform] duration-200', isSidebarOpen ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 -rotate-90')} />
      </span>
    </Button>
  );
}
