import dynamic from 'next/dynamic';
import HeroSlider from '@/features/home/components/HeroSlider';
import HomeCategoriesGrid from '@/features/home/components/HomeCategoriesGrid';
import HomeProductGridSection from '@/features/home/components/HomeProductGridSection';

const HomeTestimonialsCarousel = dynamic(() => import('@/features/review/components/HomeTestimonialsCarousel'), {
  loading: () => null,
});
const HomeProductBanner = dynamic(() => import('@/features/home/components/HomeProductBanner'), {
  loading: () => null,
});
const HomeScrollableBannerCarousel = dynamic(() => import('@/features/home/components/HomeScrollableBannerCarousel'), {
  loading: () => null,
});
const HomeVideoCatalog = dynamic(() => import('@/features/home/components/HomeVideoCatalog'), {
  loading: () => null,
});

const PRODUCT_SECTION_TYPES = ['LimitedTimeOffers', 'ProductGridByCategory', 'ProductCollection'];

/** True for the sections that end up as a product row on the page. */
export function isProductSection(section) {
  return PRODUCT_SECTION_TYPES.includes(section?.type) && section.products?.length > 0;
}

/**
 * `isLowerPart` marks the sections below the first screen, whose images can wait.
 * Every other product row is tinted; `productSectionsBefore` keeps that going across the two parts.
 */
export default function HomeSectionRenderer({ sections = [], isLowerPart = false, productSectionsBefore = 0 }) {
  const safeSections = Array.isArray(sections) ? sections : [];
  if (!safeSections.length) return null;

  const hasHero = safeSections.some((section) => section?.type === 'HeroSlider');
  const firstProductSectionId = safeSections.find(
    (section) => section?.type === 'ProductGridByCategory' || section?.type === 'ProductCollection'
  )?.id;
  const productSections = safeSections.filter(isProductSection);
  const isTinted = (section) => (productSectionsBefore + productSections.indexOf(section)) % 2 === 0;

  return (
    <>
      {safeSections.map((section) => {
        if (!section || !section.type) return null;
        if (section.type === 'HeroSlider') {
          return <HeroSlider key={section.id} slides={section.slides} />;
        }

        if (section.type === 'CategoriesGrid') {
          return (
            <HomeCategoriesGrid
              key={section.id}
              title={section.title}
              categories={section.categories}
            />
          );
        }

        if (section.type === 'CustomerReviews') {
          if (!section.reviews || !section.reviews.length) return null;
          return (
            <HomeTestimonialsCarousel
              key={section.id}
              title={section.title}
              description={section.description}
              reviews={section.reviews}
            />
          );
        }

        if (section.type === 'ProductBanner') {
          return (
            <HomeProductBanner
              key={section.id}
              title={section.title}
              description={section.description}
              desktopImages={section.desktopImages}
              mobileImage={section.mobileImage}
            />
          );
        }

        if (section.type === 'ScrollableBannerCarousel') {
          return (
            <HomeScrollableBannerCarousel
              key={section.id}
              title={section.title}
              description={section.description}
              banners={section.carouselBanners}
            />
          );
        }

        if (section.type === 'LimitedTimeOffers') {
          if (!section.products?.length) return null;
          return (
            <HomeProductGridSection
              key={section.id}
              title={section.title || 'Limited time offers'}
              isTinted={isTinted(section)}
              products={section.products}
              viewAllHref={section.viewAllHref || '/products?category=special-offers'}
            />
          );
        }

        if (section.type === 'ProductGridByCategory' || section.type === 'ProductCollection') {
          const priorityCount = !isLowerPart && !hasHero && section.id === firstProductSectionId ? 2 : 0;
          return (
            <HomeProductGridSection
              key={section.id}
              title={section.title}
              category={section.category}
              products={section.products}
              viewAllHref={section.viewAllHref}
              priorityCount={priorityCount}
              isTinted={isTinted(section)}
            />
          );
        }

        if (section.type === 'VideoCatalog') {
          return (
            <HomeVideoCatalog
              key={section.id}
              title={section.title}
              pcVideo={section.pcVideo}
              mobileVideo={section.mobileVideo}
            />
          );
        }

        return null;
      })}
    </>
  );
}
