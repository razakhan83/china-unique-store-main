'use client';

import { startTransition, useEffect, useRef, useState } from 'react';
import { useOnChange } from '@/hooks/useClientState';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';

import { SkeletonLines } from '@/components/ui/skeleton';
import ProductCard, { ProductCardSkeleton } from '@/features/product/components/ProductCard';
import { fetchMoreProductsAction } from '@/features/product/product-actions';

const PAGE_SIZE = 20;

function getProductKey(product) {
  return product.slug || product._id || product.id;
}

export default function ProductsInfiniteGrid({
  initialProducts = [],
  total = 0,
  initialHasMore = false,
  layout: initialLayout = 'grid4',
  category = 'all',
  search = '',
  sort = 'newest',
  price = 'all',
  inStockOnly = false,
}) {
  const layout = useSearchParams().get('layout') || initialLayout;
  const [products, setProducts] = useState(initialProducts);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoading, setIsLoading] = useState(false);

  const sentinelRef = useRef(null);
  // The list a request belongs to. An answer for an earlier filter is thrown away.
  const listRef = useRef(null);

  // The server sent another list: a category, filter, sort order or search changed.
  useOnChange(initialProducts, () => {
    setProducts(initialProducts);
    setPage(1);
    setHasMore(initialHasMore);
    setIsLoading(false);
  });

  useEffect(() => {
    listRef.current = initialProducts;
  }, [initialProducts]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoading) return undefined;

    async function loadNextPage() {
      const list = listRef.current;
      const nextPage = page + 1;
      setIsLoading(true);

      const response = await fetchMoreProductsAction({
        category,
        search,
        sort,
        price,
        inStockOnly,
        page: nextPage,
        limit: PAGE_SIZE,
      }).catch((error) => {
        console.error('Error loading more products:', error);
        return null;
      });
      if (listRef.current !== list) return;

      const items = response?.success ? response.items : [];
      // In small steps in the background, so a batch of new cards never interrupts scrolling.
      startTransition(() => {
        setProducts((current) => {
          const shown = new Set(current.map(getProductKey));
          return [...current, ...items.filter((item) => !shown.has(getProductKey(item)))];
        });
        setPage(nextPage);
        setHasMore(items.length > 0 && response.hasMore);
        setIsLoading(false);
      });
    }

    // Starts well before the end is on screen, so scrolling rarely has to wait.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        loadNextPage();
      },
      { rootMargin: '800px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [category, hasMore, inStockOnly, isLoading, page, price, search, sort]);

  // Grid layout class based on toolbar layout toggle
  let gridClassName;
  if (layout === '1col') {
    gridClassName = 'grid auto-rows-max grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6';
  } else {
    gridClassName = 'grid auto-rows-max grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4';
  }

  if (products.length === 0 && !isLoading) {
    return (
      <div className="products-page-empty relative mt-4 sm:mt-6 w-full">
        <div className="rounded-2xl border border-border bg-card p-8 sm:p-12 text-center flex flex-col items-center justify-center">
          <div className="mb-5 flex items-center justify-center">
            <Image
              src="/undraw_no-data_ig65.svg"
              alt="No products found"
              width={180}
              height={140}
              loading="lazy"
              className="h-auto w-[150px] sm:w-[180px] object-contain opacity-95 select-none"
            />
          </div>
          <h2 className="text-lg font-bold text-foreground mb-1.5">No products found</h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
            {search
              ? `No products matched your search for "${search}".`
              : 'Try adjusting your search query, filters, or category to explore other items.'}
          </p>
          {search ? (
            <div className="mt-5">
              <Link
                href={category && category !== 'all' ? `/products?category=${category}` : '/products'}
                className="h-10 px-5 inline-flex items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs sm:text-sm shadow-none transition active:scale-[0.98]"
              >
                Clear Search &amp; View All Products
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Total items badge */}
      <div className="products-page-results-meta mb-3 flex min-w-0 items-center justify-between gap-3 px-1 sm:mb-4">
        <p className="text-sm font-medium text-muted-foreground">
          Showing <span className="font-semibold text-foreground">{products.length}</span> of{' '}
          <span className="font-semibold text-foreground">{total || products.length}</span> items
        </p>
      </div>

      {/* Main product cards grid. The heading sits between the page title (h1) and the card titles (h3). */}
      <h2 className="sr-only">Products</h2>
      <div className={gridClassName}>
        {products.map((product, index) => (
          <div key={getProductKey(product)} className="products-grid-card w-full min-w-0">
            {/* Two desktop rows are on the first screen, so their images do not wait for the layout. */}
            <ProductCard product={product} priority={index < 4} eager={index < 8} />
          </div>
        ))}

        {/* Skeleton cards while next batch is in-flight */}
        {isLoading &&
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={`loading-skeleton-${idx}`} className="w-full min-w-0 animate-pulse">
              <ProductCardSkeleton />
            </div>
          ))}
      </div>

      {/* Sentinel trigger element for IntersectionObserver */}
      <div ref={sentinelRef} className="h-6 w-full" aria-hidden="true" />

      {/* Loading indicator / End of catalog message */}
      <div className="my-8 flex w-full items-center justify-center">
        {!isLoading && !hasMore && products.length > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-muted/30 px-5 py-2.5 text-xs font-medium text-muted-foreground">
            <CheckCircle2 className="size-4 text-primary" />
            <span>You&apos;ve viewed all {products.length} products</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * The results line and as many products as fit on a screen: more would only delay the first response
 * to a tap. Also shown while a filter is being applied.
 */
export function ProductsGridSkeleton() {
  return (
    <div className="min-h-screen w-full">
      <div className="mb-3 px-1 sm:mb-4">
        <SkeletonLines className="text-sm" widths={['9.75rem']} />
      </div>
      <div className="grid auto-rows-max grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
