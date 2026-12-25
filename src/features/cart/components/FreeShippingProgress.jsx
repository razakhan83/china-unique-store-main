import { formatPrice } from '@/features/product/product-pricing';

/**
 * How close the cart is to free delivery. Uses the same threshold and free-delivery
 * product flag as checkout, so it never promises something checkout will not give.
 */
export default function FreeShippingProgress({ subtotal = 0, threshold = 0, items = [] }) {
  const hasFreeItem = items.some((item) => Boolean(item?.isFreeDelivery));
  const target = Number(threshold) || 0;
  if (!items.length || (target <= 0 && !hasFreeItem)) return null;

  const unlocked = hasFreeItem || subtotal >= target;
  const progress = unlocked ? 1 : Math.max(0, Math.min(1, subtotal / target));

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {unlocked ? (
          <span className="font-semibold text-primary">Your order ships free.</span>
        ) : (
          <>
            Add <span className="font-semibold text-foreground tabular-nums">{formatPrice(target - subtotal)}</span> more for free delivery.
          </>
        )}
      </p>
      <div
        role="progressbar"
        aria-label="Progress to free delivery"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        className="h-2 overflow-hidden rounded-full bg-primary-soft"
      >
        <div
          className="h-full origin-left rounded-full bg-primary transition-transform duration-300"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>
    </div>
  );
}
