import { withKeys } from '@/lib/withKeys';
import ProductCard from '@/features/product/components/ProductCard';
import HomeProductSlider from '@/features/home/components/HomeProductSlider';
import SectionDoodleBackground from '@/features/home/components/SectionDoodleBackground';
import { cn } from '@/lib/utils';

export default function HomeProductGridSection({
  title = '',
  category = null,
  products = [],
  viewAllHref = '',
  priorityCount = 0,
  isTinted = false,
}) {
  if (!products.length) return null;

  const sectionLabel = title || category?.label || 'Products';

  return (
    <section className={cn('home-product-section store-section relative', isTinted ? 'section-tint [--dots-background:var(--color-tint)]' : 'bg-background')}>
      {isTinted ? <SectionDoodleBackground categoryLabel={sectionLabel} /> : null}
      <div className="store-container relative">
        <HomeProductSlider
          categoryLabel={sectionLabel}
          viewAllHref={viewAllHref || (category?.id ? `/products?category=${category.id}` : '')}
        >
          {withKeys(products, (product) => product.slug || product._id || product.id).map(({ item: product, key }, index) => (
            <ProductCard
              key={key}
              product={product}
              className="h-full"
              priority={index < priorityCount}
            />
          ))}
        </HomeProductSlider>
      </div>
    </section>
  );
}
