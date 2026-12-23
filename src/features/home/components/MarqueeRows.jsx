import { withKeys } from '@/lib/withKeys';
import Image from 'next/image';
import Link from 'next/link';

import MarqueeTrack from '@/features/home/components/MarqueeTrack';

function MarqueeCard({ product }) {
  return (
    <Link
      href={`/products/${product.slug}`}
      prefetch={false}
      className="block relative aspect-[4/5] rounded-xl overflow-hidden bg-card border border-border/40 shadow-sm hover:shadow-md hover:-translate-y-1 hover:scale-[1.02] transition-[transform,box-shadow,border-color,opacity] duration-300 w-[120px] sm:w-[150px] md:w-[180px] shrink-0 group/card flex flex-col"
    >
      <div className="relative w-full aspect-square bg-white flex items-center justify-center p-2.5 shrink-0 border-b border-border/10">
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            className="object-contain p-2 transition-transform duration-500 group-hover/card:scale-105"
            sizes="(max-width: 640px) 25vw, 15vw"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center text-muted-foreground text-xs">No Image</div>
        )}
      </div>

      <div className="p-2 sm:p-2.5 flex-1 flex flex-col justify-center min-w-0 bg-card">
        <p className="font-semibold text-foreground text-[10px] sm:text-xs md:text-sm line-clamp-1 group-hover/card:text-primary transition-colors text-center">
          {product.name}
        </p>
      </div>
    </Link>
  );
}

/** Splits the products over three moving rows. The third row is hidden on phones. */
export default function MarqueeRows({ products }) {
  return [0, 1, 2].map((rowIndex) => {
    const inRow = products.filter((_, index) => index % 3 === rowIndex);
    const row = inRow.length > 0 ? inRow : products;

    return (
      <MarqueeTrack
        key={rowIndex}
        direction={rowIndex === 1 ? 'left' : 'right'}
        className={rowIndex === 2 ? 'hidden md:block' : ''}
      >
        {/* Shown twice in a row, so the loop has no visible seam. */}
        {withKeys([...row, ...row], (product) => product.slug).map(({ item: product, key }) => (
          <MarqueeCard key={key} product={product} />
        ))}
      </MarqueeTrack>
    );
  });
}
