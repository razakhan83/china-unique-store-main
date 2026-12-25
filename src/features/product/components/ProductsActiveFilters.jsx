'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useProductsNavigationFeedback } from '@/features/product/components/ProductsNavigationFeedback';
import { cn } from '@/lib/utils';

const PRICE_LABELS = {
  under300: 'Under Rs 300',
  under500: 'Under Rs 500',
  under1000: 'Under Rs 1,000',
  '500-1500': 'Rs 500 – 1,500',
  '1500-5000': 'Rs 1,500 – 5,000',
  above5000: 'Above Rs 5,000',
};

// 36px, with a 44px tap area around it on phones.
const tapAreaClass = "relative after:absolute after:-inset-1 after:content-[''] md:after:hidden";

/** The filters currently applied, each removable with one tap. The search words have their own chip under the title. */
export default function ProductsActiveFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isPending, startCategoryTransition } = useProductsNavigationFeedback();

  const price = searchParams.get('price');
  const chips = [
    price && price !== 'all' && { key: 'price', label: PRICE_LABELS[price] || price },
    searchParams.get('instock') === 'true' && { key: 'instock', label: 'In stock only' },
  ].filter(Boolean);

  if (chips.length === 0) return null;

  function remove(keys) {
    const params = new URLSearchParams(searchParams.toString());
    keys.forEach((key) => params.delete(key));
    params.delete('page');
    const query = params.toString();
    startCategoryTransition(null, () => router.push(query ? `${pathname}?${query}` : pathname, { scroll: false }));
  }

  return (
    <div className={cn('store-container flex flex-wrap items-center gap-2 pt-3', isPending && 'opacity-60')}>
      {chips.map((chip) => (
        <Button
          key={chip.key}
          variant="soft"
          size="sm"
          onClick={() => remove([chip.key])}
          aria-label={`Remove filter ${chip.label}`}
          className={cn(tapAreaClass, 'rounded-full')}
        >
          {chip.label}
          <X data-icon="inline-end" aria-hidden />
        </Button>
      ))}
      <Button variant="link" size="sm" onClick={() => remove(chips.map((chip) => chip.key))} className={tapAreaClass}>
        Clear all
      </Button>
    </div>
  );
}
