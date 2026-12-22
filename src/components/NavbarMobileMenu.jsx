'use client';

import { useState } from 'react';

import MobileMenuContent from '@/components/MobileMenuContent';
import { quickSheetClass, Sheet, SheetContent } from '@/components/ui/sheet';
import { useCartActions, useCartUi } from '@/context/CartContext';
import { cn } from '@/lib/utils';

/** The phone menu. It is rendered in advance and kept hidden, so it opens without a wait. */
export default function NavbarMobileMenu({ hasAnnouncementBar, ...menuProps }) {
  const { activeCategory, isSidebarOpen } = useCartUi();
  const { setIsSidebarOpen } = useCartActions();
  const [timesClosed, setTimesClosed] = useState(0);

  return (
    <Sheet
      open={isSidebarOpen}
      onOpenChange={setIsSidebarOpen}
      // A new key starts the menu on its first tab the next time.
      onOpenChangeComplete={(open) => {
        if (!open) setTimesClosed((count) => count + 1);
      }}
    >
      <SheetContent
        keepMounted
        side="left"
        showCloseButton={false}
        className={cn(
          'w-[85vw] max-w-sm border-r border-sidebar-border bg-sidebar p-0 text-sidebar-foreground sm:w-[22rem] md:w-[min(76vw,22rem)] flex flex-col h-full max-h-[100dvh] overflow-hidden',
          quickSheetClass,
          hasAnnouncementBar ? 'pt-[96px]' : 'pt-[64px]',
        )}
      >
        <MobileMenuContent key={timesClosed} {...menuProps} activeCategory={activeCategory} setIsSidebarOpen={setIsSidebarOpen} />
      </SheetContent>
    </Sheet>
  );
}
