'use client';

import { withKeys } from '@/lib/withKeys';
import Image from 'next/image';
import Link from 'next/link';
import { BadgeCheck, ShieldCheck, Truck } from 'lucide-react';
import CartLineItem from '@/features/cart/components/CartLineItem';
import ClearCartButton from '@/features/cart/components/ClearCartButton';
import FreeShippingProgress from '@/features/cart/components/FreeShippingProgress';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';

import { useCartActions, useCartItems } from '@/features/cart/providers/CartContext';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { buildCartWhatsAppMessage, createWhatsAppUrl } from '@/lib/whatsapp';
import { formatPrice, getSellingPrice } from '@/features/product/product-pricing';
import { CLAIM_WINDOW_DAYS, DELIVERY_DAYS_MAJOR_CITIES } from '@/features/settings/settings-policy';

const ASSURANCES = [
  { Icon: Truck, text: `Delivery in ${DELIVERY_DAYS_MAJOR_CITIES} working days in major cities` },
  { Icon: BadgeCheck, text: 'Cash on delivery available nationwide' },
  { Icon: ShieldCheck, text: `Replacement for damaged or incorrect items reported within ${CLAIM_WINDOW_DAYS} days` },
];

export default function CartPageClient({ whatsappNumber = '', storeName = 'China Unique Store', karachiFee = 200, outsideKarachiFee = 300, freeShippingThreshold = 0, skeleton = null }) {
  const { cart, isInitialized } = useCartItems();
  const { updateQuantity, removeFromCart, clearCart } = useCartActions();

  const subtotal = cart.reduce((total, item) => {
    return total + getSellingPrice(item) * item.quantity;
  }, 0);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  // Same rule as FreeShippingProgress and checkout.
  const isFreeDelivery =
    cart.some((item) => Boolean(item?.isFreeDelivery)) || (freeShippingThreshold > 0 && subtotal >= freeShippingThreshold);

  function handleWhatsAppCheckout() {
    if (!cart.length) return;
    const message = buildCartWhatsAppMessage({ items: cart, subtotal, storeName });
    const whatsappUrl = createWhatsAppUrl(whatsappNumber, message);
    if (!whatsappUrl) return;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  }

  // Shown until the saved cart has been read from this device.
  if (!isInitialized) return skeleton;

  if (!cart.length) {
    return (
      <Empty className="min-h-[50vh] border-0">
        <EmptyHeader>
          <Image
            src="/undraw_empty-cart_574u.svg"
            alt=""
            width={160}
            height={160}
            className="mb-2 h-auto w-[140px] select-none sm:w-[160px]"
            preload
          />
          <EmptyTitle role="heading" aria-level={1}><span className="type-section">Your cart is empty</span></EmptyTitle>
          <EmptyDescription>
            Browse our kitchenware and home finds, and add what you like.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link href="/products" />} nativeButton={false} size="lg">
            Start shopping
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div>
      <h1 className="type-page">Shopping cart</h1>

      <div className="mt-2 grid gap-8 lg:mt-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-12 xl:gap-16">
        <section aria-label="Items in your cart">
          <div className="flex min-h-11 items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground tabular-nums">
              {cartCount} {cartCount === 1 ? 'item' : 'items'}
            </p>
            <ClearCartButton onClear={clearCart} />
          </div>
          <ul className="divide-y divide-border border-y border-border">
            {withKeys(cart, (item) => item.id || item.slug || item._id).map(({ item, key }) => (
              <li key={key}>
                <CartLineItem
                  item={item}
                  href={`/products/${item.slug || item.id || item._id}`}
                  onDecrease={(entry) => updateQuantity(entry, entry.quantity - 1)}
                  onIncrease={(entry) => updateQuantity(entry, entry.quantity + 1)}
                  onRemove={removeFromCart}
                  removeLabel={`Remove ${item.Name || item.name} from cart`}
                />
              </li>
            ))}
          </ul>
          <Button
            render={<Link href="/products" />}
            nativeButton={false}
            variant="link"
            className="mt-2 -ml-4 max-lg:hidden"
          >
            Continue shopping
          </Button>
        </section>

        <aside className="lg:sticky lg:top-[calc(6rem+var(--announcement-height))]">
          <div className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5">
            <h2 className="type-title">Order summary</h2>

            <dl className="flex flex-col gap-3 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd className="font-semibold tabular-nums">{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-muted-foreground">Delivery</dt>
                <dd className="text-right tabular-nums">
                  {isFreeDelivery ? (
                    <span className="font-semibold text-success">Free</span>
                  ) : (
                    <>Karachi {formatPrice(karachiFee)}<br />Other cities {formatPrice(outsideKarachiFee)}</>
                  )}
                </dd>
              </div>
            </dl>

            <FreeShippingProgress subtotal={subtotal} threshold={freeShippingThreshold} items={cart} />

            <div className="border-t border-border pt-4">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold">Estimated total</span>
                <span className="text-xl font-bold tabular-nums">{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {isFreeDelivery ? 'Free delivery is included.' : 'Delivery is added at checkout, once you choose a city.'}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Button render={<Link href="/checkout" />} nativeButton={false} size="lg">
                Proceed to checkout
              </Button>
              <Button type="button" variant="outline" size="lg" onClick={handleWhatsAppCheckout}>
                <WhatsAppIcon data-icon="inline-start" />
                Order on WhatsApp
              </Button>
            </div>
          </div>

          <ul className="mt-5 flex flex-col gap-3 px-5 text-sm text-muted-foreground">
            {ASSURANCES.map(({ Icon, text }) => (
              <li key={text} className="flex items-start gap-2.5">
                <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                {text}
              </li>
            ))}
          </ul>

          <Button
            render={<Link href="/products" />}
            nativeButton={false}
            variant="link"
            className="mt-3 w-full lg:hidden"
          >
            Continue shopping
          </Button>
        </aside>
      </div>
    </div>
  );
}
