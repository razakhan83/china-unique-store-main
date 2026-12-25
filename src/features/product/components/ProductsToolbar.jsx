'use client';

import { useOptimistic } from 'react';
import { Grid2x2, Grid3x3, LayoutGrid, Square } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import ProductsFilterSheet from '@/features/product/components/ProductsFilterSheet';
import { useProductsNavigationFeedback } from '@/features/product/components/ProductsNavigationFeedback';

const sortOptions = [
  { value: 'newest', label: 'Newest first' },
  { value: 'best-selling', label: 'Best selling' },
  { value: 'deals', label: 'Best deals' },
  { value: 'limited-time', label: 'Limited time offers' },
  { value: 'featured', label: 'Featured' },
  { value: 'price-low', label: 'Price: low to high' },
  { value: 'price-high', label: 'Price: high to low' },
  { value: 'az', label: 'Name: A to Z' },
  { value: 'za', label: 'Name: Z to A' },
];

const PRICE_PILLS = [
  { value: 'all', label: 'All prices' },
  { value: 'under300', label: 'Under Rs 300' },
  { value: 'under500', label: 'Under Rs 500' },
  { value: '500-1500', label: 'Rs 500 – 1,500' },
  { value: '1500-5000', label: 'Rs 1,500 – 5,000' },
  { value: 'above5000', label: 'Above Rs 5,000' },
];

const LAYOUTS = [
  { value: '1col', label: '1 per row on phones, 5 on computers', PhoneIcon: Square, WideIcon: Grid3x3 },
  { value: '2col', label: '2 per row on phones, 4 on computers', PhoneIcon: Grid2x2, WideIcon: LayoutGrid },
];
// 36px, with a 44px tap area above and below on phones.
const tapAreaClass = "relative after:absolute after:-inset-y-1 after:inset-x-0 after:content-[''] md:after:hidden";

export default function ProductsToolbar({
  initialSearch = '',
  initialSort = 'newest',
  activeCategory = 'all',
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { startCategoryTransition } = useProductsNavigationFeedback();

  const layout = searchParams.get('layout') || 'grid4';
  // The tapped choice shows at once, while the results for it are still loading.
  const [{ sort: currentSort, price: currentPrice }, setOptimistic] = useOptimistic(
    { sort: searchParams.get('sort') || initialSort, price: searchParams.get('price') || 'all' },
    (current, changes) => ({ ...current, ...changes })
  );

  function buildUrl(overrides = {}) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(overrides)) {
      if (value === 'all' || value === 'newest') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    // Reset page on filter/sort change
    params.delete('page');
    return `${pathname}?${params.toString()}`;
  }

  function handleChange(key, value) {
    if (key === 'layout') {
      // The card data is unchanged. Keep loaded pages and update the grid locally.
      if ((layout === '1col') !== (value === '1col')) {
        window.history.pushState(null, '', buildUrl({ layout: value }));
      }
      return;
    }
    startCategoryTransition(null, () => {
      setOptimistic({ [key]: value });
      router.push(buildUrl({ [key]: value }), { scroll: false });
    });
  }

  return (
    <div className="store-container flex items-center justify-between gap-3 pt-4">
      <div className="shrink-0 lg:hidden">
        <ProductsFilterSheet />
      </div>

      <ToggleGroup
        aria-label="Price"
        value={[currentPrice]}
        onValueChange={([price]) => price && handleChange('price', price)}
        spacing={1}
        className="hidden lg:flex"
      >
        {PRICE_PILLS.map((pill) => (
          <ToggleGroupItem
            key={pill.value}
            value={pill.value}
            className="rounded-full px-3 aria-pressed:bg-primary-soft aria-pressed:text-primary"
          >
            {pill.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className="ml-auto flex min-w-0 items-center gap-2">
        <span className="hidden text-sm text-muted-foreground sm:inline" aria-hidden="true">Sort by</span>
        <Select value={currentSort} onValueChange={(val) => handleChange('sort', val)}>
          <SelectTrigger aria-label="Sort products" className={`h-(--control-sm) w-auto min-w-0 font-medium ${tapAreaClass}`}>
            {/* Written out so the label is already in the HTML; otherwise the box grows after loading. */}
            <SelectValue>
              {(sortOptions.find((option) => option.value === currentSort) || sortOptions[0]).label}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end">
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <ToggleGroup
          aria-label="Products per row"
          value={[layout === '1col' ? '1col' : '2col']}
          onValueChange={([value]) => value && handleChange('layout', value)}
          spacing={1}
        >
          {LAYOUTS.map(({ value, label, PhoneIcon, WideIcon }) => (
            <ToggleGroupItem
              key={value}
              value={value}
              aria-label={label}
              title={label}
              className={`text-muted-foreground aria-pressed:bg-primary-soft aria-pressed:text-primary ${tapAreaClass}`}
            >
              <PhoneIcon className="sm:hidden" />
              <WideIcon className="hidden sm:block" />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </div>
  );
}

export function ProductsToolbarSkeleton() {
  return (
    <div className="store-container flex items-center justify-between gap-3 pt-4">
      <Skeleton className="h-(--control-sm) w-[84px] rounded-lg lg:hidden" />
      <div className="hidden gap-1 lg:flex">
        {[83, 108, 109, 114, 125, 121].map((width) => (
          <Skeleton key={width} className="h-(--control-sm) rounded-full" style={{ width }} />
        ))}
      </div>
      <div className="ml-auto flex items-center gap-2">
        <SkeletonLines className="hidden w-12 text-sm sm:block" />
        <Skeleton className="h-(--control-sm) w-[121px] rounded-lg" />
        <div className="flex gap-1">
          <Skeleton className="size-(--control-toggle) rounded-lg" />
          <Skeleton className="size-(--control-toggle) rounded-lg" />
        </div>
      </div>
    </div>
  );
}
