'use client';

import { quickSheetClass } from '@/components/ui/sheet-classes';
import { withKeys } from '@/lib/withKeys';
import Image from 'next/image';
import Link from 'next/link';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import CartLineItem from '@/features/cart/components/CartLineItem';
import ClearCartButton from '@/features/cart/components/ClearCartButton';
import FreeShippingProgress from '@/features/cart/components/FreeShippingProgress';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { SITE_NAME } from '@/lib/siteSeo';

import { useCartActions, useCartItems, useCartUi } from '@/features/cart/providers/CartContext';
import { Button } from '@/components/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
} from '@/components/ui/sidebar';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { buildCartWhatsAppMessage, createWhatsAppUrl } from '@/lib/whatsapp';
import { cn } from '@/lib/utils';
import { formatPrice, getSellingPrice } from '@/features/product/product-pricing';

export default function CartDrawer({ whatsappNumber = '', storeName = SITE_NAME, freeShippingThreshold = 0 }) {
  const { cart } = useCartItems();
  const { isCartOpen } = useCartUi();
  const { updateQuantity, removeFromCart, clearCart, setIsCartOpen } = useCartActions();
  const [animationParent] = useAutoAnimate();

  const subtotal = cart.reduce((total, item) => {
    return total + getSellingPrice(item) * item.quantity;
  }, 0);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  function continueShopping() {
    setIsCartOpen(false);
  }

  function handleWhatsAppDirectCheckout() {
    if (!cart.length) return;
    const message = buildCartWhatsAppMessage({ items: cart, subtotal, storeName });
    const whatsappUrl = createWhatsAppUrl(whatsappNumber, message);
    if (!whatsappUrl) return;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  }

  return (
    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
      <SheetContent side="right" className={cn(quickSheetClass, "data-[side=right]:w-full w-full min-w-0 max-w-none gap-0 bg-background p-0 sm:data-[side=right]:w-screen sm:w-screen sm:max-w-none md:!w-[25vw] md:data-[side=right]:!w-[25vw] md:!min-w-[400px] md:!max-w-[25vw] md:data-[side=right]:!max-w-[25vw] md:!top-0 md:!h-full md:!pt-0 md:!z-[250]", "max-md:!top-[calc(56px+var(--announcement-height))] max-md:!h-[calc(100dvh-56px-var(--announcement-height))]")} closeButtonClassName="max-md:hidden" overlayClassName="md:!z-[250]">
        <Sidebar className="bg-transparent text-inherit">
          <SidebarHeader className="border-b border-border px-5 py-5 max-md:hidden">
            <SheetTitle><span className="type-title">Your cart</span></SheetTitle>
          </SidebarHeader>

          <SidebarContent>
            <ScrollArea className="min-h-0 flex-1 px-4 py-2 md:px-5">
              {cart.length ? (
                <>
                  <div className="flex min-h-11 items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {cartCount} {cartCount === 1 ? 'item' : 'items'}
                    </p>
                    <ClearCartButton onClear={clearCart} />
                  </div>
                  <ul ref={animationParent} className="divide-y divide-border border-t border-border">
                    {withKeys(cart, (item) => item.id || item.slug || item._id || item.Name || item.name).map(({ item, key }) => (
                      <li key={key}>
                        <CartLineItem
                          item={item}
                          onDecrease={(entry) => updateQuantity(entry, entry.quantity - 1)}
                          onIncrease={(entry) => updateQuantity(entry, entry.quantity + 1)}
                          onRemove={removeFromCart}
                        />
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <Empty className="border-0 py-12">
                  <EmptyHeader>
                    <Image
                      src="/undraw_empty-cart_574u.svg"
                      alt=""
                      width={130}
                      height={130}
                      className="mb-2 h-auto w-[130px] select-none"
                    />
                    <EmptyTitle><span className="type-title">Your cart is empty</span></EmptyTitle>
                    <EmptyDescription>
                      Browse our kitchenware and home finds, and add what you like.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button render={<Link href="/products" onClick={continueShopping} />} nativeButton={false}>
                      Continue shopping
                    </Button>
                  </EmptyContent>
                </Empty>
              )}
            </ScrollArea>
          </SidebarContent>

          {cart.length ? (
            <SidebarFooter className="gap-4 border-t border-border bg-card px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] md:px-5">
              <FreeShippingProgress subtotal={subtotal} threshold={freeShippingThreshold} items={cart} />
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-muted-foreground">Subtotal</span>
                <span className="text-lg font-bold text-foreground tabular-nums">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex flex-col gap-2">
                <Button size="lg" render={<Link href="/checkout" onClick={() => setIsCartOpen(false)} />} nativeButton={false}>
                  Checkout
                </Button>
                <Button type="button" variant="outline" size="lg" onClick={handleWhatsAppDirectCheckout}>
                  <WhatsAppIcon data-icon="inline-start" />
                  Order on WhatsApp
                </Button>
              </div>
            </SidebarFooter>
          ) : null}
        </Sidebar>
      </SheetContent>
    </Sheet>
  );
}
