import { Check, ShoppingCart } from 'lucide-react';

import { cn } from '@/lib/utils';

const layer = 'absolute inset-0 size-full transition-[opacity,scale] duration-200 ease-morph';
const shown = 'scale-100 opacity-100';
const hidden = 'scale-75 opacity-0';

/** Only mounts Check when done and uses compositor-only opacity/scale (no GPU blur). */
export default function CartCheckIcon({ isDone, className }) {
  return (
    <span aria-hidden="true" className={cn('relative size-4 shrink-0', className)}>
      <ShoppingCart className={cn(layer, isDone ? hidden : shown)} />
      {isDone ? <Check strokeWidth={2.75} className={cn(layer, shown)} /> : null}
    </span>
  );
}
