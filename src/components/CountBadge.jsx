import { cn } from '@/lib/utils';

/** The number on a cart or wishlist button. Nothing is drawn for zero. */
export default function CountBadge({ count, className }) {
  if (!count) return null;

  return (
    <span
      key={count}
      className={cn(
        'inline-flex animate-badge-pop h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold leading-none text-primary-foreground tabular-nums',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}
