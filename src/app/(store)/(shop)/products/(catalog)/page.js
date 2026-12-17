import { Suspense } from 'react';

import ProductsInfiniteGrid from '@/components/ProductsInfiniteGrid';
import { ProductsNavigationFeedbackProvider, ProductsPendingResults } from '@/components/ProductsNavigationFeedback';
import ProductsPageHeader from '@/components/ProductsPageHeader';
import ProductsToolbar from '@/components/ProductsToolbar';
import ProductsSidebar from '@/components/ProductsSidebar';
import { ProductsGridSkeleton } from '@/components/ProductsPageSkeleton';
import { getProductsList, getStoreCategories } from '@/lib/data';
import ProductsActiveFilters from '@/components/ProductsActiveFilters';
import { SITE_NAME } from '@/lib/siteSeo';

const PRODUCTS_PAGE_SIZE = 20;

function buildSuspenseKey(searchParams) {
  return JSON.stringify({
    category: searchParams?.category || 'all',
    search: searchParams?.search || '',
    sort: searchParams?.sort || 'newest',
    price: searchParams?.price || 'all',
    instock: searchParams?.instock || '',
    layout: searchParams?.layout || 'grid4',
  });
}

export async function generateMetadata({ searchParams }) {
  const params = (await searchParams) || {};
  const category = params.category || 'all';
  const search = params.search || '';
  const price = params.price || 'all';

  // Filtered and searched listings are thin copies of the catalog: keep them out of
  // the index and point search engines at the main catalog URL.
  const filteredListing = {
    alternates: { canonical: '/products' },
    robots: { index: false, follow: true },
  };

  if (price === 'under300' || price === 'under-300' || price === 'dollar-store' || price === 'dollar') {
    return {
      title: 'Dollar Store (Under Rs 300)',
      description: `Browse budget-friendly essentials under Rs 300 at ${SITE_NAME}.`,
      ...filteredListing,
    };
  }

  if (search) {
    return {
      title: `Search results for "${search}"`,
      description: `Browse matching products for "${search}" at ${SITE_NAME}.`,
      ...filteredListing,
    };
  }

  if (category && category !== 'all') {
    return {
      title: category === 'new-arrivals' ? 'New Arrivals' : 'Products',
      description: `Browse products by category at ${SITE_NAME}.`,
      alternates: { canonical: `/products?category=${encodeURIComponent(category)}` },
    };
  }

  return {
    title: 'All Products',
    description: `Browse the complete ${SITE_NAME} catalog.`,
    alternates: { canonical: '/products' },
  };
}

export default async function ProductsPage({ searchParams }) {
  const resolvedSearchParams = (await searchParams) || {};
  const categories = await getStoreCategories();
  const productsPromise = getProductsList({
    category: resolvedSearchParams.category || 'all',
    search: resolvedSearchParams.search || '',
    sort: resolvedSearchParams.sort || 'newest',
    price: resolvedSearchParams.price || 'all',
    inStockOnly: resolvedSearchParams.instock === 'true',
    page: 1,
    limit: PRODUCTS_PAGE_SIZE,
  });

  return (
    <ProductsNavigationFeedbackProvider>
      <div className="products-page-shell">
        <ProductsPageHeader
          categories={categories}
          activeCategory={resolvedSearchParams.category || 'all'}
          searchTerm={resolvedSearchParams.search || ''}
          sort={resolvedSearchParams.sort || 'newest'}
          price={resolvedSearchParams.price || 'all'}
        />
        <ProductsToolbar
          initialSearch={resolvedSearchParams.search || ''}
          initialSort={resolvedSearchParams.sort || 'newest'}
          activeCategory={resolvedSearchParams.category || 'all'}
        />
        <Suspense fallback={null}>
          <ProductsActiveFilters />
        </Suspense>
        {/* overflow-x-hidden prevents any child from bleeding past the screen edge on mobile */}
        <section className="mx-auto w-full max-w-[1600px] overflow-x-hidden px-3 py-2 sm:overflow-x-visible sm:px-6 md:px-8 lg:px-10 xl:px-14">
          <div className="flex flex-col md:flex-row gap-4 md:gap-6 lg:gap-8 items-start relative">
            <ProductsSidebar 
              categories={categories} 
              activeCategory={resolvedSearchParams.category || 'all'} 
            />
            <div className="w-full min-w-0 flex-1" data-store-reveal>
              <Suspense key={buildSuspenseKey(resolvedSearchParams)} fallback={<ProductsGridSkeleton />}>
                <div className="store-fade">
                <ProductsResultsContent 
                  productsPromise={productsPromise} 
                  layout={resolvedSearchParams.layout || 'grid4'} 
                  category={resolvedSearchParams.category || 'all'}
                  search={resolvedSearchParams.search || ''}
                  sort={resolvedSearchParams.sort || 'newest'}
                  price={resolvedSearchParams.price || 'all'}
                  inStockOnly={resolvedSearchParams.instock === 'true'}
                />
                </div>
              </Suspense>
            </div>
          </div>
        </section>
      </div>
    </ProductsNavigationFeedbackProvider>
  );
}

async function ProductsResultsContent({ productsPromise, layout, category, search, sort, price, inStockOnly }) {
  const data = await productsPromise;

  return (
    <ProductsPendingResults>
      <ProductsInfiniteGrid
        initialProducts={data.items || []}
        total={data.total || 0}
        initialHasMore={Boolean(data.hasMore)}
        layout={layout}
        category={category}
        search={search}
        sort={sort}
        price={price}
        inStockOnly={inStockOnly}
      />
    </ProductsPendingResults>
  );
}
