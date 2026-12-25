import CategoryProductSlider from '@/features/category/components/CategoryProductSlider';
import { SkeletonLines } from '@/components/ui/skeleton';
import ProductCard, { ProductCardSkeleton } from '@/features/product/components/ProductCard';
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
    <div className="store-section bg-tint">
      <div className="store-container">
        <CategoryProductSlider
          categoryLabel="You may also like"
          viewAllHref={primaryCategory ? `/products?category=${primaryCategory.id}` : '/products'}
        >
          {withKeys(relatedProducts, (item) => item.slug || item._id || item.id).map(({ item, key }) => (
            <ProductCard
              key={key}
              product={item}
            />
          ))}
        </CategoryProductSlider>
      </div>
    </div>
  );
}

export function RelatedProductsSkeleton() {
  return (
    <div className="store-section bg-tint">
      <div className="store-container">
        <div className="mb-5 flex min-h-9 items-center md:mb-6">
          <SkeletonLines className="type-section" widths={['11rem']} />
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {['', '', 'hidden md:flex', 'hidden lg:flex', 'hidden xl:flex'].map((className, index) => (
            <ProductCardSkeleton key={index} className={className} />
          ))}
        </div>
      </div>
    </div>
  );
}
