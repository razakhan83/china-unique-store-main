import { Suspense } from 'react';

import { ErrorBoundary } from '@/components/ui/error-boundary';
import ProductsActiveFilters from '@/features/product/components/ProductsActiveFilters';
import { ProductsGridSkeleton } from '@/features/product/components/ProductsInfiniteGrid';
import { ProductsNavigationFeedbackProvider } from '@/features/product/components/ProductsNavigationFeedback';
import { ProductsPageHeader, ProductsPageHeaderSkeleton } from '@/features/product/components/ProductsPageHeader';
import { ProductsResults } from '@/features/product/components/ProductsResults';
import { ProductsSidebar, ProductsSidebarSkeleton } from '@/features/product/components/ProductsSidebar';
import ProductsToolbar, { ProductsToolbarSkeleton } from '@/features/product/components/ProductsToolbar';
import { getSearchMetadata } from '@/features/product/product-metadata';
import { getProductFiltersKey, parseSearchPageParams } from '@/features/product/product-search-params';

export function generateMetadata({ searchParams }) {
  return searchParams.then((params) => getSearchMetadata(parseSearchPageParams(params).search));
}

export default function SearchPage({ searchParams }) {
  const filtersPromise = searchParams.then(parseSearchPageParams);

  return (
    <ProductsNavigationFeedbackProvider>
      <div className="products-page-shell">
        <Suspense fallback={<ProductsPageHeaderSkeleton hasSearch />}>
          {filtersPromise.then(({ category, search, sort, price }) => (
            <ProductsPageHeader category={category} search={search} sort={sort} price={price} />
          ))}
        </Suspense>
        <Suspense fallback={<ProductsToolbarSkeleton />}>
          {filtersPromise.then(({ category, search, sort }) => (
            <ProductsToolbar initialSearch={search} initialSort={sort} activeCategory={category} />
          ))}
        </Suspense>
        {/* Nothing to show until a filter is applied, so there is no placeholder. */}
        <Suspense>
          <ProductsActiveFilters />
        </Suspense>
        <section className="store-container overflow-x-hidden py-4 sm:overflow-x-visible md:py-6">
          <div className="relative flex items-start gap-6 lg:gap-8">
            <Suspense fallback={<ProductsSidebarSkeleton />}>
              {filtersPromise.then(({ category }) => (
                <ProductsSidebar category={category} />
              ))}
            </Suspense>
            <div className="w-full min-w-0 flex-1" data-store-reveal>
              <Suspense fallback={<ProductsGridSkeleton />}>
                {filtersPromise.then((filters) => (
                  // The key shows the placeholder again for every new filter, while the rest of the page stays.
                  // It also clears an error: on its own the boundary only resets when the path changes.
                  <ErrorBoundary key={getProductFiltersKey(filters)} title="Search results could not load">
                    <Suspense fallback={<ProductsGridSkeleton />}>
                      <div className="store-fade">
                        <ProductsResults {...filters} />
                      </div>
                    </Suspense>
                  </ErrorBoundary>
                ))}
              </Suspense>
            </div>
          </div>
        </section>
      </div>
    </ProductsNavigationFeedbackProvider>
  );
}
