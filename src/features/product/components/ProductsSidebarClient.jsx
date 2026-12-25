'use client';

import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Spinner } from '@/components/ui/spinner';
import { useProductsNavigationFeedback } from '@/features/product/components/ProductsNavigationFeedback';
import { useIntentPrefetch } from '@/hooks/useIntentPrefetch';
import { cn } from '@/lib/utils';

export default function ProductsSidebarClient({ categories = [], activeCategory = 'all' }) {
  const router = useRouter();
  const intentProps = useIntentPrefetch();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Shared with the results, so they switch to placeholders on the same tap.
  const { pendingCategoryId, startCategoryTransition } = useProductsNavigationFeedback();

  const buildUrl = useCallback((overrides = {}) => {
    const params = new URLSearchParams(searchParams.toString());
    
    for (const [key, value] of Object.entries(overrides)) {
      if (value === 'all' || value === false) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }
    
    // Always reset to page 1 when filtering
    params.delete('page');

    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }, [pathname, searchParams]);

  function handleCategoryClick(categoryId) {
    if (activeCategory === categoryId) return;
    startCategoryTransition(categoryId, () => {
      router.push(buildUrl({ category: categoryId }), { scroll: false });
    });
  }

  const items = [
    { key: 'all', label: 'All products', isActive: activeCategory === 'all' },
    ...categories.map((category) => ({
      key: category.slug || category.id || category._id,
      label: category.label,
      isActive: [category.id, category._id, category.slug].includes(activeCategory),
    })),
  ];

  return (
    // Pulled out by the rows' own padding, so the text lines up with the page title.
    <aside className="sticky top-[calc(118px+var(--announcement-height))] -ml-3 hidden max-h-[calc(100dvh-134px-var(--announcement-height))] w-60 shrink-0 flex-col gap-2 overflow-y-auto overscroll-contain hide-scrollbar md:flex">
      <h2 className="px-3 text-sm font-semibold text-foreground">Categories</h2>
      <div className="flex flex-col gap-0.5">
        {items.map(({ key, label, isActive }) => (
          <button
            key={key}
            {...intentProps(buildUrl({ category: key }))}
            onClick={() => handleCategoryClick(key)}
            type="button"
            aria-current={isActive ? 'true' : undefined}
            className={cn(
              'flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/65 focus-visible:ring-inset active:scale-100',
              isActive ? 'bg-primary-soft font-semibold text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <span className="min-w-0 wrap-anywhere">{label}</span>
            {pendingCategoryId === key && <Spinner className="size-4 shrink-0" />}
          </button>
        ))}
      </div>
    </aside>
  );
}
