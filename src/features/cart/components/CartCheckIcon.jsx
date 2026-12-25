import { Check, ShoppingCart } from 'lucide-react';

import { cn } from '@/lib/utils';

const layer = 'absolute inset-0 size-full transition-[opacity,scale,filter] duration-300 ease-morph';
const shown = 'scale-100 opacity-100 blur-none';
const hidden = 'scale-25 opacity-0 blur-xs';

/** The cart icon morphs into a check mark, and back. CSS transitions, so a second tap never restarts it. */
export default function CartCheckIcon({ isDone, className }) {
  return (
    <span aria-hidden="true" className={cn('relative size-4 shrink-0', className)}>
      <ShoppingCart className={cn(layer, isDone ? hidden : shown)} />
      <Check strokeWidth={2.75} className={cn(layer, isDone ? shown : hidden)} />
    </span>
  );
}
