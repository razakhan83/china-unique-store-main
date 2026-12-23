'use client';

import { quickSheetClass } from '@/components/ui/sheet-classes';
import MobileMenuContent from '@/components/MobileMenuContent';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { useCartActions, useCartUi } from '@/features/cart/providers/CartContext';
import { cn } from '@/lib/utils';

/** Prepare the sheet in advance, mounting its contents only while in use. */
export default function NavbarMobileMenu({ hasAnnouncementBar, ...menuProps }) {
  const { activeCategory, isSidebarOpen } = useCartUi();
  const { setIsSidebarOpen } = useCartActions();

  return (
    <Sheet
      open={isSidebarOpen}
      onOpenChange={setIsSidebarOpen}
    >
      <SheetContent
        side="left"
        showCloseButton={false}
        className={cn(
          'w-[85vw] max-w-sm border-r border-sidebar-border bg-sidebar p-0 text-sidebar-foreground sm:w-[22rem] md:w-[min(76vw,22rem)] flex flex-col h-full max-h-[100dvh] overflow-hidden',
          quickSheetClass,
          hasAnnouncementBar ? 'pt-[96px]' : 'pt-[64px]',
        )}
      >
        <MobileMenuContent {...menuProps} activeCategory={activeCategory} setIsSidebarOpen={setIsSidebarOpen} />
      </SheetContent>
    </Sheet>
  );
}
