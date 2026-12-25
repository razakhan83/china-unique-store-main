'use client';

import { useOptimistic } from 'react';
import { quickSheetClass } from '@/components/ui/sheet-classes';
import { SlidersHorizontal } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useProductsNavigationFeedback } from '@/features/product/components/ProductsNavigationFeedback';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';

const PRICE_BUCKETS = [
  { value: 'under300', label: 'Under Rs 300 (Dollar store)' },
  { value: 'under500', label: 'Under Rs 500' },
  { value: '500-1500', label: 'Rs 500 – 1,500' },
  { value: '1500-5000', label: 'Rs 1,500 – 5,000' },
  { value: 'above5000', label: 'Above Rs 5,000' },
];

export default function ProductsFilterSheet() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { startCategoryTransition } = useProductsNavigationFeedback();
  // The tapped choice shows at once, while the results for it are still loading.
  const [{ price: currentPrice, instock: currentInstock }, setOptimistic] = useOptimistic(
    { price: searchParams.get('price') || '', instock: searchParams.get('instock') === 'true' },
    (current, changes) => ({
      price: changes.price ?? current.price,
      instock: changes.instock === undefined ? current.instock : Boolean(changes.instock),
    })
  );

  // Count active non-sort filters
  const activeFilterCount = [
    currentPrice ? 1 : 0,
    currentInstock ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  // Starts from the current address, so the search words, category and sorting stay.
  function applyFilters(changes) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete('page');
    const query = params.toString();
    startCategoryTransition(null, () => {
      setOptimistic(changes);
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }

  return (
    <Sheet>
      <SheetTrigger
        render={<Button variant="outline" size="sm" />}
        className="relative after:absolute after:-inset-1 after:content-[''] md:after:hidden"
        aria-label={activeFilterCount > 0 ? `Filters, ${activeFilterCount} active` : 'Filters'}
      >
        <SlidersHorizontal data-icon="inline-start" aria-hidden />
        Filters
        {activeFilterCount > 0 ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-primary-foreground tabular-nums">
            {activeFilterCount}
          </span>
        ) : null}
      </SheetTrigger>

      <SheetContent overlayClassName="!z-[400]" side="bottom" className={cn(quickSheetClass, "!z-[400] max-h-[85dvh] gap-0 rounded-t-2xl px-0 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-0 md:side-right md:rounded-l-2xl md:rounded-t-none")}>
        <SheetHeader className="flex flex-row items-center justify-between min-h-14 border-b border-border px-4 py-2 pr-14">
          <SheetTitle className="font-heading text-lg font-semibold flex items-center gap-2">
            Filter products
            {activeFilterCount > 0 ? (
              <Badge>
                {activeFilterCount} active
              </Badge>
            ) : null}
          </SheetTitle>
          {activeFilterCount > 0 ? (
            <Button
              type="button"
              variant="link"
              onClick={() => applyFilters({ price: '', instock: '' })}
            >
              Clear all
            </Button>
          ) : null}
        </SheetHeader>

        <div className="flex flex-col gap-6 overflow-y-auto overscroll-contain px-4 py-5">
          {/* Price Range */}
          <div>
            <p id="filter-price-label" className="mb-3 text-sm font-semibold text-foreground">
              Price range
            </p>
            <ToggleGroup
              aria-labelledby="filter-price-label"
              value={currentPrice ? [currentPrice] : []}
              onValueChange={([price = '']) => applyFilters({ price })}
              variant="outline"
              spacing={2}
              className="flex flex-wrap gap-2"
            >
              {PRICE_BUCKETS.map((bucket) => (
                <ToggleGroupItem
                  key={bucket.value}
                  value={bucket.value}
                  className="h-(--control-md) px-3.5 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
                >
                  {bucket.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <Separator />

          {/* In Stock Only */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="filter-instock" className="text-sm font-semibold text-foreground">
                In stock only
              </Label>
              <p className="text-sm text-muted-foreground">Hide out-of-stock items</p>
            </div>
            <Switch
              id="filter-instock"
              checked={currentInstock}
              onCheckedChange={(checked) => applyFilters({ instock: checked ? 'true' : '' })}
            />
          </div>
        </div>
        <SheetFooter className="border-t border-border px-4 pt-3 pb-0">
          <SheetClose render={<Button size="lg" className="w-full" />}>
            Show products
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
