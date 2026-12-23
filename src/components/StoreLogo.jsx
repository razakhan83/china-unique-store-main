'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Store } from 'lucide-react';

import { cn } from '@/lib/utils';
import { optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';
import { SITE_NAME } from '@/lib/siteSeo';

function BrandFallback({ storeName = SITE_NAME, invert = false, compact = false }) {
  const title = String(storeName || SITE_NAME).trim() || SITE_NAME;
  const shortName = title.replace(/\bstore\b/i, '').trim() || title;
  const iconClass = invert ? 'bg-white/10 text-white' : 'bg-primary/10 text-primary';
  const titleClass = invert ? 'text-primary-foreground' : 'text-primary';
  const subtitleClass = invert ? 'text-primary-foreground/70' : 'text-muted-foreground';

  return (
    <>
      <div className={cn('flex items-center justify-center rounded-xl', compact ? 'size-11' : 'size-10', iconClass)}>
        <Store className="size-5" />
      </div>
      <div className="min-w-0">
        <p className={cn('truncate font-semibold uppercase tracking-[0.12em]', compact ? 'text-base' : 'text-sm', titleClass)}>
          {shortName}
        </p>
        <p className={cn('truncate text-xs', subtitleClass)}>Home and lifestyle store</p>
      </div>
    </>
  );
}

export default function StoreLogo({
  href = '/',
  storeName = SITE_NAME,
  lightLogoUrl = '',
  darkLogoUrl = '',
  logoScalePercent = 100,
  variant = 'dark-surface',
  className,
  priority = false,
  compact = false,
  onClick,
  isLink = true,
}) {
  const [imageError, setImageError] = useState(false);

  const prefersLightLogo = variant === 'dark-surface';
  const preferredLogoUrl = prefersLightLogo ? lightLogoUrl : darkLogoUrl;
  const fallbackLogoUrl = prefersLightLogo ? darkLogoUrl : lightLogoUrl;
  const rawLogo = String(preferredLogoUrl || '').trim() || String(fallbackLogoUrl || '').trim();
  const logoUrl = rawLogo ? optimizeCloudinaryUrl(rawLogo, { width: 320, format: 'avif', quality: 'auto' }) : '';
  const hasLogo = Boolean(logoUrl) && !imageError;
  const baseHeight = compact ? 52 : 48;
  const safeScalePercent = Math.min(200, Math.max(60, Number(logoScalePercent) || 100));
  const logoScale = 1 + ((safeScalePercent - 100) / 100) * 1.9;

  const innerContent = (
    <>
      {priority && logoUrl ? (
        <link
          rel="preload"
          as="image"
          href={logoUrl}
          type="image/avif"
          fetchPriority="high"
        />
      ) : null}
      {hasLogo ? (
        <div
          className="flex shrink-0 items-center overflow-visible"
          style={{ height: `${baseHeight}px` }}
        >
          <Image
            src={logoUrl}
            alt={storeName || 'Store logo'}
            width={264}
            height={80}
            fetchPriority={priority ? 'high' : 'auto'}
            loading={priority ? 'eager' : 'lazy'}
            sizes={compact ? '208px' : '192px'}
            className="h-auto w-auto object-contain origin-left-center pointer-events-none"
            style={{ height: `${baseHeight}px`, transform: `translateY(3px) scale(${logoScale})` }}
            onError={() => setImageError(true)}
          />
        </div>
      ) : (
        <BrandFallback storeName={storeName} invert={prefersLightLogo} compact={compact} />
      )}
    </>
  );

  if (!isLink) {
    if (!onClick) return <div className={cn('flex min-w-0 items-center gap-3', className)}>{innerContent}</div>;
    return (
      <button type="button" onClick={onClick} className={cn('flex min-w-0 items-center gap-3 cursor-pointer', className)}>
        {innerContent}
      </button>
    );
  }

  return (
    <Link href={href} onClick={onClick} className={cn('flex min-w-0 items-center gap-3', className)}>
      {innerContent}
    </Link>
  );
}
