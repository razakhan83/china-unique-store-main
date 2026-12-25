import Image from 'next/image';
import Link from '@/components/IntentLink';
import {
  Armchair,
  Beef,
  Bolt,
  Car,
  Dumbbell,
  Flame,
  Gamepad2,
  Heart,
  PawPrint,
  PenTool,
  Shirt,
  Tag,
  UtensilsCrossed,
} from 'lucide-react';
import { getCategoryFamily } from '@/features/category/category-family';
import { CLOUDINARY_IMAGE_PRESETS, optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { cn } from '@/lib/utils';

const CATEGORY_ICONS = {
  'kitchen accessories': UtensilsCrossed,
  kitchen: Flame,
  knives: UtensilsCrossed,
  pots: Beef,
  'home decor': Armchair,
  'health & beauty': Heart,
  stationery: PenTool,
  'toys & games': Gamepad2,
  electronics: Bolt,
  fashion: Shirt,
  'sports & fitness': Dumbbell,
  'pet supplies': PawPrint,
  automotive: Car,
};

function renderCategoryFallbackIcon(name) {
  const IconComponent = CATEGORY_ICONS[(name || '').toLowerCase().trim()] || Tag;
  return <IconComponent aria-hidden="true" strokeWidth={1.5} className="size-1/2 transition-[scale] duration-300 ease-out-soft text-tint-ink group-hover:scale-110" />;
}

function CardImage({ src, alt = '', className, eager = false }) {
  return (
    <div className={cn('pointer-events-none absolute transition-[translate,rotate,scale] duration-300 ease-out-soft', className)}>
      <Image
        src={src}
        alt={alt}
        aria-hidden={alt ? undefined : true}
        fill
        sizes="(max-width: 768px) 20vw, 120px"
        className="object-contain"
        loading={eager ? 'eager' : 'lazy'}
      />
    </div>
  );
}

export default function CategoryPillCard({ category, index = 0, href }) {
  const img1 = category.image
    ? optimizeCloudinaryUrl(category.image, CLOUDINARY_IMAGE_PRESETS.categoryCircle)
    : '';
  const img2 = category.secondaryImage
    ? optimizeCloudinaryUrl(category.secondaryImage, CLOUDINARY_IMAGE_PRESETS.categoryCircle)
    : '';
  const img3 = category.tertiaryImage
    ? optimizeCloudinaryUrl(category.tertiaryImage, CLOUDINARY_IMAGE_PRESETS.categoryCircle)
    : '';

  const images = [img1, img2, img3].filter(Boolean);
  const hasThreeImages = Boolean(img1 && img2 && img3);
  const hasTwoImages = !hasThreeImages && images.length === 2;
  const hasOneImage = images.length === 1;
  const targetHref = href || `/products?category=${category.slug || category.id || category._id}`;

  const name = category.name || category.label;

  return (
    <Link href={targetHref} className="group flex size-full select-none flex-col items-center rounded-2xl text-center">
      <div
        data-category-tint={getCategoryFamily(name)}
        className="relative flex aspect-square w-[88%] items-center justify-center rounded-2xl bg-tint transition-[scale] duration-300 ease-out-soft group-hover:scale-[1.04] group-active:scale-[0.97]"
      >
        {hasThreeImages ? (
          <>
            <CardImage src={img2} className="top-[26%] left-[-8%] size-[58%] -rotate-12 group-hover:-translate-x-2 group-hover:-rotate-22 group-hover:scale-105" />
            <CardImage src={img3} className="top-[26%] right-[-8%] size-[58%] rotate-12 group-hover:translate-x-2 group-hover:rotate-22 group-hover:scale-105" />
            <CardImage src={img1} alt={name || 'Category'} eager={index < 2} className="top-[8%] left-[13%] size-[74%] group-hover:-translate-y-[14%] group-hover:scale-110" />
          </>
        ) : hasTwoImages ? (
          <>
            <CardImage src={images[0]} alt={name || 'Category'} eager={index < 2} className="top-[20%] left-[-6%] size-[60%] -rotate-6 group-hover:-translate-x-2 group-hover:-rotate-15 group-hover:scale-105" />
            <CardImage src={images[1]} className="top-[20%] right-[-6%] size-[60%] rotate-6 group-hover:translate-x-2 group-hover:rotate-15 group-hover:scale-105" />
          </>
        ) : hasOneImage ? (
          <CardImage src={images[0]} alt={name || 'Category'} eager={index < 2} className="inset-[8%] group-hover:-translate-y-[10%] group-hover:scale-110" />
        ) : (
          renderCategoryFallbackIcon(name)
        )}
      </div>

      <span className="mt-2 line-clamp-2 text-xs leading-snug font-semibold text-foreground transition-colors group-hover:text-primary md:text-sm md:leading-snug">
        {name}
      </span>
    </Link>
  );
}
