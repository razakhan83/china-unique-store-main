'use client';

import { withKeys } from '@/lib/withKeys';
import { scrollBehavior } from '@/lib/motion';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { ProductArrows } from '@/features/category/components/CategoryProductSlider';
import SectionHeader from '@/features/home/components/SectionHeader';

function ScrollableBannerCard({ banner, index }) {
  if (!banner?.image?.url) return null;

  const frame = (
    <div className="relative aspect-[16/7] overflow-hidden rounded-2xl bg-muted after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-black/10">
      <Image
        src={optimizeCloudinaryUrl(banner.image.url, CLOUDINARY_IMAGE_PRESETS.storeBanner)}
        alt={banner.alt || `Scrollable banner ${index + 1}`}
        fill
        sizes="(max-width: 768px) 88vw, (max-width: 1280px) 58vw, 42vw"
        loading="lazy"
        className="object-cover"
      />
    </div>
  );

  return (
    <article className="min-w-[88%] scroll-ml-4 snap-start md:scroll-ml-6 xl:scroll-ml-10 sm:min-w-[68%] lg:min-w-[44%]">
      {banner.link ? (
        <Link href={banner.link} prefetch={false} className="block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring">
          {frame}
        </Link>
      ) : (
        frame
      )}
    </article>
  );
}

export default function HomeScrollableBannerCarousel({
  title = '',
  description = '',
  banners = [],
}) {
  const carouselRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const visibleBanners = Array.isArray(banners)
    ? banners.filter((banner) => banner?.image?.url)
    : [];

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return undefined;

    let rAF = null;

    const updateScrollState = () => {
      if (rAF !== null) return;

      rAF = window.requestAnimationFrame(() => {
        rAF = null;
        if (!carouselRef.current) return;
        const el = carouselRef.current;
        const maxScrollLeft = el.scrollWidth - el.clientWidth;
        const nextCanLeft = el.scrollLeft > 8;
        const nextCanRight = maxScrollLeft - el.scrollLeft > 8;

        setCanScrollLeft((prev) => (prev !== nextCanLeft ? nextCanLeft : prev));
        setCanScrollRight((prev) => (prev !== nextCanRight ? nextCanRight : prev));
      });
    };

    updateScrollState();

    carousel.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });

    return () => {
      carousel.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      if (rAF !== null) window.cancelAnimationFrame(rAF);
    };
  }, [visibleBanners.length]);

  if (visibleBanners.length === 0) return null;

  function scrollBanners(direction) {
    const carousel = carouselRef.current;
    if (!carousel) return;

    const distance = Math.max(carousel.clientWidth * 0.78, 260);
    carousel.scrollBy({
      left: direction === 'left' ? -distance : distance,
      behavior: scrollBehavior(),
    });
  }

  return (
    <section className="store-section bg-background">
      <div className="store-container">
        {title || description || visibleBanners.length > 1 ? (
          <SectionHeader title={title} description={description} className={title || description ? undefined : 'max-md:hidden'}>
            {visibleBanners.length > 1 ? (
              <ProductArrows
                itemLabel="banners"
                canGoToPrev={canScrollLeft}
                canGoToNext={canScrollRight}
                scrollPrev={() => scrollBanners('left')}
                scrollNext={() => scrollBanners('right')}
              />
            ) : null}
          </SectionHeader>
        ) : null}

        <div
          ref={carouselRef}
          role="region"
          aria-roledescription="carousel"
          tabIndex={0}
          className="hide-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-4 md:-mx-6 md:px-6 xl:-mx-10 xl:px-10"
          aria-label={title || 'Scrollable banner carousel'}
        >
          {withKeys(visibleBanners, (banner) => banner.image.url).map(({ item: banner, key }, index) => (
            <ScrollableBannerCard key={key} banner={banner} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
