'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { getPrimaryProductImage } from '@/features/product/product-images';
import { formatPrice, getSellingPrice } from '@/features/product/product-pricing';
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';

const THUMB = 'relative flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted in-data-[surface=muted]:bg-card';

/** One product in the cart page, the cart drawer and the checkout summary. The parent list draws the dividers. */
export default function CartLineItem({ item, href, onDecrease, onIncrease, onRemove, removeLabel }) {
  const image = getPrimaryProductImage(item);
  const imageSrc = image?.url ? optimizeCloudinaryUrl(image.url, CLOUDINARY_IMAGE_PRESETS.cartItem) : '';
  const itemPrice = getSellingPrice(item);
  const itemName = item.Name || item.name;
  const thumb = imageSrc ? (
    <Image src={imageSrc} alt="" fill sizes="72px" className="object-cover" />
  ) : (
    <ShoppingBag className="size-5 text-muted-foreground" aria-hidden />
  );

  return (
    <div className="flex items-start gap-3 py-4 sm:gap-4">
      {href ? (
        <Link href={href} aria-hidden tabIndex={-1} className={THUMB}>{thumb}</Link>
      ) : (
        <div className={THUMB}>{thumb}</div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-4">
          <p className="line-clamp-2 min-w-0 text-sm leading-snug font-semibold break-words text-foreground">
            {href ? <Link href={href} className="hover:text-primary">{itemName}</Link> : itemName}
          </p>
          <p className="shrink-0 text-sm leading-snug font-bold text-foreground tabular-nums">
            {formatPrice(itemPrice * item.quantity)}
          </p>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
          {formatPrice(itemPrice)} each{item.packLabel ? ` · Option: ${item.packLabel}` : ''}
        </p>

        <div className="mt-2.5 flex items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-lg border border-field bg-card">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onDecrease(item)}
              aria-label={item.quantity === 1 ? `Remove ${itemName}` : `Decrease quantity of ${itemName}`}
            >
              {item.quantity === 1 ? <Trash2 /> : <Minus />}
            </Button>
            <span className="min-w-8 text-center text-sm font-semibold text-foreground tabular-nums">{item.quantity}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onIncrease(item)}
              aria-label={`Increase quantity of ${itemName}`}
            >
              <Plus />
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={() => onRemove(item)}
            aria-label={removeLabel || `Remove ${itemName}`}
            className="-mr-4 text-muted-foreground"
          >
            Remove
          </Button>
        </div>
      </div>
    </div>
  );
}

export function CartLineItemSkeleton() {
  return (
    <div className="flex items-start gap-3 py-4 sm:gap-4">
      <Skeleton className="size-18 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-4">
          <SkeletonLines className="min-w-0 flex-1 text-sm leading-snug" widths={['85%']} />
          <SkeletonLines className="shrink-0 text-sm leading-snug" widths={['3.5rem']} />
        </div>
        <SkeletonLines className="mt-0.5 text-xs" widths={['5rem']} />
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <Skeleton className="h-11.5 w-[122px] rounded-lg" />
          <SkeletonLines className="text-sm" widths={['3.25rem']} />
        </div>
      </div>
    </div>
  );
}
