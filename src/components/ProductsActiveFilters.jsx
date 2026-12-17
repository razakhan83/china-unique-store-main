'use client';

import { useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const PRICE_LABELS = {
  under300: 'Under Rs 300',
  under500: 'Under Rs 500',
  under1000: 'Under Rs 1,000',
  '500-1500': 'Rs 500 – 1,500',
  '1500-5000': 'Rs 1,500 – 5,000',
  above5000: 'Above Rs 5,000',
};

/** The filters currently applied, each removable with one tap. */
export default function ProductsActiveFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const price = searchParams.get('price');
  const search = searchParams.get('search');
  const chips = [
    search && { key: 'search', label: `“${search}”` },
    price && price !== 'all' && { key: 'price', label: PRICE_LABELS[price] || price },
    searchParams.get('instock') === 'true' && { key: 'instock', label: 'In stock only' },
  ].filter(Boolean);

  if (chips.length === 0) return null;

  function remove(keys) {
    const params = new URLSearchParams(searchParams.toString());
    keys.forEach((key) => params.delete(key));
    params.delete('page');
    const query = params.toString();
    startTransition(() => router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  return (
    <div className={cn('mx-auto flex w-full max-w-[1600px] flex-wrap items-center gap-2 px-4 pt-2 sm:px-6 md:px-8 lg:px-10 xl:px-14', isPending && 'opacity-60')}>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => remove([chip.key])}
          aria-label={`Remove filter ${chip.label}`}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card pl-3 pr-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 active:scale-[0.97]"
        >
          {chip.label}
          <X className="size-3.5 text-muted-foreground" aria-hidden />
        </button>
      ))}
      <button
        type="button"
        onClick={() => remove(chips.map((chip) => chip.key))}
        className="h-8 cursor-pointer px-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}
