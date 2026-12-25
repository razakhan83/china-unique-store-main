'use client';

import { startTransition, useEffect, useRef, useState } from 'react';
import { useOnChange } from '@/hooks/useClientState';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader } from '@/components/ui/empty';
import { SkeletonLines } from '@/components/ui/skeleton';
import ProductCard, { ProductCardSkeleton } from '@/features/product/components/ProductCard';
import { fetchMoreProductsAction } from '@/features/product/product-actions';

const PAGE_SIZE = 20;
// The category list takes a column from 768px on, so the steps differ from a full-width grid.
const GRID_CLASS = 'grid auto-rows-max grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
const SINGLE_GRID_CLASS = 'grid auto-rows-max grid-cols-1 gap-2.5 sm:grid-cols-4 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5';
const SINGLE_SIZES = '(min-width: 640px) 25vw, 100vw';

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
  const [loadFailed, setLoadFailed] = useState(false);

  const sentinelRef = useRef(null);
  // The list a request belongs to. An answer for an earlier filter is thrown away.
  const listRef = useRef(null);

  // The server sent another list: a category, filter, sort order or search changed.
  useOnChange(initialProducts, () => {
    setProducts(initialProducts);
    setPage(1);
    setHasMore(initialHasMore);
    setIsLoading(false);
    setLoadFailed(false);
  });

  useEffect(() => {
    listRef.current = initialProducts;
  }, [initialProducts]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoading || loadFailed) return undefined;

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

      if (!response?.success) {
        setLoadFailed(true);
        setIsLoading(false);
        return;
      }

      const items = response.items;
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
  }, [category, hasMore, inStockOnly, isLoading, loadFailed, page, price, search, sort]);

  const isSingle = layout === '1col';

  if (products.length === 0 && !isLoading) {
    return (
      <Empty className="products-page-empty bg-card py-12">
        <EmptyHeader>
          <Image
            src="/undraw_no-data_ig65.svg"
            alt=""
            width={160}
            height={124}
            loading="lazy"
            className="mb-2 h-auto w-40"
          />
          <h2 className="type-title max-w-full wrap-anywhere">{search ? `Nothing found for “${search}”` : 'No products found'}</h2>
          <EmptyDescription>
            {search ? 'Try a different word, or browse everything.' : 'Try removing a filter or choosing another category.'}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button render={<Link href="/products" />} nativeButton={false}>
            View all products
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="w-full">
      <p className="products-page-results-meta mb-3 text-sm text-muted-foreground tabular-nums">
        Showing <span className="font-semibold text-foreground">{products.length}</span> of{' '}
        <span className="font-semibold text-foreground">{total || products.length}</span> {total === 1 ? 'item' : 'items'}
      </p>

      {/* Main product cards grid. The heading sits between the page title (h1) and the card titles (h3). */}
      <h2 className="sr-only">Products</h2>
      <div className={isSingle ? SINGLE_GRID_CLASS : GRID_CLASS}>
        {products.map((product, index) => (
          <div key={getProductKey(product)} className="products-grid-card w-full min-w-0">
            {/* Two desktop rows are on the first screen, so their images do not wait for the layout. */}
            <ProductCard product={product} sizes={isSingle ? SINGLE_SIZES : undefined} priority={index < 4} eager={index < 8} />
          </div>
        ))}

        {/* Skeleton cards while next batch is in-flight */}
        {isLoading &&
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={`loading-skeleton-${idx}`} className="w-full min-w-0">
              <ProductCardSkeleton />
            </div>
          ))}
      </div>

      {/* Sentinel trigger element for IntersectionObserver */}
      <div ref={sentinelRef} className="h-6 w-full" aria-hidden="true" />

      {/* Loading indicator / End of catalog message */}
      <div className="my-8 flex w-full items-center justify-center">
        {loadFailed ? (
          <div role="alert" className="flex flex-col items-center gap-3 text-center">
            <p className="text-sm text-muted-foreground">More products could not load.</p>
            <Button type="button" variant="outline" onClick={() => setLoadFailed(false)}>
              Try again
            </Button>
          </div>
        ) : null}
        {!isLoading && !hasMore && products.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            {products.length === 1 ? 'That is the only product here' : `That is all ${products.length} products`}
          </p>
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
      <SkeletonLines className="mb-3 text-sm" widths={['9.75rem']} />
      <div className={GRID_CLASS}>
        {Array.from({ length: 8 }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
