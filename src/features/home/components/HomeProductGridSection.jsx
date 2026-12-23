import { withKeys } from '@/lib/withKeys';
import ProductCard from '@/features/product/components/ProductCard';
import HomeProductSlider from '@/features/home/components/HomeProductSlider';
import SectionDoodleBackground from '@/features/home/components/SectionDoodleBackground';
import { getCategoryColor } from '@/features/category/category-colors';

export default function HomeProductGridSection({
  title = '',
  category = null,
  products = [],
  viewAllHref = '',
  priorityCount = 0,
}) {
  if (!products.length) return null;

  const sectionLabel = title || category?.label || 'Products';
  
  // Determine if it's category-specific or a general section (like New Arrivals)
  const isGeneral = !category && (
    sectionLabel.toLowerCase().includes('arrival') || 
    sectionLabel.toLowerCase().includes('new') ||
    sectionLabel.toLowerCase().includes('featured') ||
    sectionLabel.toLowerCase().includes('top rated')
  );
  
  const sectionBg = isGeneral ? '#f4f4f5' : (category?.bgColor || getCategoryColor(sectionLabel).hex);

  return (
    <section className="home-product-section relative bg-transparent py-8 md:py-11 even:bg-card/50">
      <SectionDoodleBackground categoryLabel={sectionLabel} />
      <div className="relative z-10 mx-auto w-full max-w-[1500px] px-4">
        <HomeProductSlider
          categoryLabel={sectionLabel}
          viewAllHref={viewAllHref || (category?.id ? `/products?category=${category.id}` : '')}
        >
          {withKeys(products, (product) => product.slug || product._id || product.id).map(({ item: product, key }, index) => (
            <ProductCard
              key={key}
              product={product}
              className="h-full shadow-none"
              imageBg={sectionBg}
              priority={index < priorityCount}
            />
          ))}
        </HomeProductSlider>
      </div>
    </section>
  );
}
