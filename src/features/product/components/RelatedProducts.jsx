import CategoryProductSlider from '@/features/category/components/CategoryProductSlider';
import ProductCard from '@/features/product/components/ProductCard';
import { getProductCategories } from '@/features/product/product-categories';
import { getProductForPage, getRelatedProducts } from '@/features/product/product-queries';
import { withKeys } from '@/lib/withKeys';

async function getRelatedProductsOrNone(input) {
  try {
    return await getRelatedProducts(input);
  } catch (error) {
    console.error(
      `[storefront/product] related products fallback for ${input?.excludeSlug || 'unknown-product'}:`,
      error.message,
    );
    return [];
  }
}

/** Other products from the same category. */
export async function RelatedProducts({ slug }) {
  const product = await getProductForPage(slug);
  if (!product) return null;

  const primaryCategory = getProductCategories(product)[0];
  const relatedProducts = await getRelatedProductsOrNone({
    category: primaryCategory?.id || '',
    excludeSlug: product.slug,
    limit: 8,
  });

  if (!relatedProducts || relatedProducts.length === 0) {
    return null;
  }

  return (
    <div className="border-t border-border bg-primary/5 py-8 md:py-12">
      <div className="container mx-auto max-w-7xl px-4">
        <CategoryProductSlider
          categoryLabel="You May Also Like"
          kicker="More to Explore"
          viewAllHref={primaryCategory ? `/products?category=${primaryCategory.id}` : '/products'}
        >
          {withKeys(relatedProducts, (item) => item.slug || item._id || item.id).map(({ item, key }) => (
            <ProductCard
              key={key}
              product={item}
              className="h-full shadow-none"
            />
          ))}
        </CategoryProductSlider>
      </div>
    </div>
  );
}

export function RelatedProductsSkeleton() {
  return (
    <div className="border-t border-border bg-primary/5 py-8 md:py-12">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-6 flex items-center justify-between">
          <div className="space-y-1">
            <div className="h-3 w-20 rounded bg-muted animate-pulse" />
            <div className="h-6 w-44 rounded-lg bg-muted animate-pulse" />
          </div>
          <div className="h-7 w-20 rounded-lg bg-muted animate-pulse" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-2.5 rounded-2xl border border-border/60 bg-card p-2.5">
              <div className="aspect-square w-full rounded-xl bg-muted animate-pulse" />
              <div className="h-4 w-3/4 rounded bg-muted animate-pulse" />
              <div className="h-5 w-1/2 rounded bg-muted animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
