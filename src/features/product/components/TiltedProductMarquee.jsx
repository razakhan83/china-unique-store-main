import MarqueeRows from '@/features/home/components/MarqueeRows';
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { getProductsList } from '@/features/product/product-queries';

export default async function TiltedProductMarquee() {
  const { items } = await getProductsList({ limit: 24, sort: 'newest' });
  if (items.length === 0) return null;

  const products = items.map((product) => {
    const image = product.Images[0]?.url;
    return {
      slug: product.slug || product.id,
      name: product.Name,
      image: image ? optimizeCloudinaryUrl(image, CLOUDINARY_IMAGE_PRESETS.productGalleryThumb) : '',
    };
  });

  return (
    <section 
      className="relative overflow-hidden w-full bg-background border-t border-border/50 py-8 md:py-12"
      style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 600px' }}
    >
      {/* Title / Intro */}
      <div className="container relative z-20 mx-auto px-4 mb-6 text-center max-w-2xl">
        <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground mb-1.5">
          Discover Trending Products
        </h2>
        <p className="text-muted-foreground text-xs md:text-sm">
          Explore our most popular and newly arrived selections with premium quality.
        </p>
      </div>

      {/* Main Container constrained to max-w-7xl (matches main site layout width) */}
      <div className="container mx-auto max-w-7xl px-4 relative">
        {/* Gradient Masks (Left & Right fade inside container) */}
        <div className="absolute inset-y-0 left-4 w-12 md:w-24 bg-gradient-to-r from-background to-transparent pointer-events-none z-10"></div>
        <div className="absolute inset-y-0 right-4 w-12 md:w-24 bg-gradient-to-l from-background to-transparent pointer-events-none z-10"></div>
        
        {/* Horizontal rows container */}
        <div className="w-full overflow-hidden py-2">
          <div className="flex flex-col gap-4 md:gap-5 w-full">
            <MarqueeRows products={products} />
          </div>
        </div>
      </div>
    </section>
  );
}
