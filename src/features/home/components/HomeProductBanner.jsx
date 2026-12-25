import { withKeys } from '@/lib/withKeys';
import Image from 'next/image';
import Link from 'next/link';

import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import SectionHeader from '@/features/home/components/SectionHeader';

function BannerFrame({ item, className = '', sizes }) {
  if (!item?.image?.url) return null;

  const content = (
    <div className={`relative overflow-hidden rounded-2xl after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-black/10 ${className}`}>
      <Image
        src={optimizeCloudinaryUrl(item.image.url, CLOUDINARY_IMAGE_PRESETS.storeBanner)}
        alt={item.alt || 'Store banner'}
        fill
        sizes={sizes}
        loading="lazy"
        className="object-cover"
      />
    </div>
  );

  return item.link ? (
    <Link href={item.link} prefetch={false} className="block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      {content}
    </Link>
  ) : (
    content
  );
}

export default function HomeProductBanner({
  title = '',
  description = '',
  desktopImages = [],
  mobileImage,
}) {
  if (desktopImages.length < 2 || !mobileImage?.image?.url) return null;

  return (
    <section className="store-section bg-background">
      <div className="store-container">
        {title || description ? <SectionHeader title={title} description={description} /> : null}

        <div className="hidden grid-cols-2 gap-4 lg:grid">
          {withKeys(desktopImages.slice(0, 2), (item) => item?.image?.url).map(({ item, key }) => (
            <BannerFrame
              key={key}
              item={item}
              className="aspect-[16/5]"
              sizes="(min-width: 1024px) 50vw, 50vw"
            />
          ))}
        </div>

        <div className="lg:hidden">
          <BannerFrame
            item={mobileImage}
            className="aspect-[16/8]"
            sizes="(max-width: 1023px) 100vw, 100vw"
          />
        </div>
      </div>
    </section>
  );
}
