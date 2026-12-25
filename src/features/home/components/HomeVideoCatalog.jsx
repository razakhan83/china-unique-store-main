'use client';

import { useState, useRef, useEffect } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

function shouldReduceMedia() {
  if (typeof window === 'undefined') return false;
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const saveData = Boolean(connection?.saveData);
  const slow = connection?.effectiveType === '2g' || connection?.effectiveType === 'slow-2g';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return saveData || slow || reducedMotion;
}

export default function HomeVideoCatalog({ title, pcVideo, mobileVideo }) {
  // null until the screen size is known, so only the right file is ever downloaded.
  const [isDesktop, setIsDesktop] = useState(null);
  const [isInView, setIsInView] = useState(false);
  // The shopper's own choice. null leaves it to autoplay.
  const [wantsPlay, setWantsPlay] = useState(null);
  const [canAutoplay, setCanAutoplay] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [loadedUrl, setLoadedUrl] = useState('');
  const containerRef = useRef(null);
  const videoRef = useRef(null);

  const video = isDesktop === null
    ? null
    : isDesktop ? pcVideo : (mobileVideo?.url ? mobileVideo : pcVideo);
  const url = video?.url || '';
  const poster = video?.poster || video?.thumbnail || (isDesktop ? '' : pcVideo?.poster) || '';
  const isPlaying = isInView && (wantsPlay ?? canAutoplay);

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 640px)');
    const handler = (event) => setIsDesktop(event.matches);
    const frame = window.requestAnimationFrame(() => {
      setIsDesktop(mql.matches);
      setCanAutoplay(!shouldReduceMedia());
    });
    mql.addEventListener('change', handler);
    return () => {
      window.cancelAnimationFrame(frame);
      mql.removeEventListener('change', handler);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
        if (entry.isIntersecting) setHasStarted(true);
      },
      { rootMargin: '80px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    if (isPlaying) {
      node.play?.().catch(() => {});
    } else {
      node.pause?.();
    }
  }, [isPlaying, url, hasStarted]);

  if (!pcVideo?.url && !mobileVideo?.url) return null;

  const isVisible = loadedUrl === url || Boolean(poster);

  return (
    <section
      ref={containerRef}
      aria-label={title || 'Store video'}
      className={cn('store-section bg-background', !pcVideo?.url && 'sm:hidden')}
    >
      {title ? (
        <h2 className="sr-only">{title}</h2>
      ) : null}
      <div className="store-container">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted sm:aspect-[21/9] xl:aspect-[3/1]">
          {isPlaying && !isVisible ? (
            <Skeleton className="absolute inset-0 size-full" />
          ) : null}
          {url && hasStarted ? (
            <video
              key={url}
              ref={videoRef}
              src={url}
              loop
              muted
              playsInline
              preload="none"
              poster={poster || undefined}
              onCanPlay={() => setLoadedUrl(url)}
              className={cn(
                'size-full object-cover transition-opacity duration-200',
                isVisible ? 'opacity-100' : 'opacity-0'
              )}
            />
          ) : null}
          {url ? (
            <Button
              variant="inverse"
              size="icon"
              onClick={() => setWantsPlay(!isPlaying)}
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
              className="absolute right-3 bottom-3 rounded-full"
            >
              {isPlaying
                ? <Pause aria-hidden="true" className="size-4 fill-current" />
                : <Play aria-hidden="true" className="size-4 translate-x-px fill-current" />}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
