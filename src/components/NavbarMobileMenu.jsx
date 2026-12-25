'use client';

import { quickSheetClass } from '@/components/ui/sheet-classes';
import MobileMenuContent from '@/components/MobileMenuContent';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { useCartActions, useCartUi } from '@/features/cart/providers/CartContext';
import { cn } from '@/lib/utils';

/** Prepare the sheet in advance, mounting its contents only while in use. */
export default function NavbarMobileMenu(menuProps) {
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
          'flex h-full max-h-[100dvh] max-w-sm flex-col overflow-hidden data-[side=left]:w-[85vw] data-[side=left]:border-r-0 bg-card p-0 text-foreground',
          quickSheetClass,
          'pt-[calc(56px+var(--announcement-height))]',
        )}
      >
        <MobileMenuContent {...menuProps} activeCategory={activeCategory} setIsSidebarOpen={setIsSidebarOpen} />
      </SheetContent>
    </Sheet>
  );
}
