'use client';

import { withKeys } from '@/lib/withKeys';
import { useEffect, useRef } from 'react';

const RESUME_DELAY_MS = 150;

/** The moving announcement strip. It rests while it is out of view and while the page scrolls, to keep scrolling smooth. */
export default function AnnouncementMarquee({ items = [] }) {
  const trackRef = useRef(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    let isVisible = true;
    let resumeTimer = null;
    const pause = () => { track.style.animationPlayState = 'paused'; };
    const resume = () => {
      resumeTimer = null;
      if (isVisible) track.style.animationPlayState = '';
    };

    const onScroll = () => {
      if (resumeTimer === null) pause();
      else clearTimeout(resumeTimer);
      resumeTimer = setTimeout(resume, RESUME_DELAY_MS);
    };
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (!isVisible) pause();
      else if (resumeTimer === null) resume();
    });

    observer.observe(track.parentElement);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      clearTimeout(resumeTimer);
    };
  }, []);

  if (items.length === 0) return null;

  const characters = items.reduce((count, item) => count + item.length, 0);
  // One copy has to be wider than the screen. Four repeats take 80 to 150 seconds, fewer take their share of that.
  const repeats = Math.min(4, Math.ceil(480 / characters));
  const duration = (Math.min(150, Math.max(80, characters * 1.5)) * repeats) / 4;
  const messages = Array.from({ length: repeats }, () => items).flat();

  return (
    <div className="announcement-marquee mask-edge" style={{ '--announcement-marquee-duration': `${duration}s` }}>
      <div ref={trackRef} className="announcement-marquee__track">
        {[0, 1].map((copy) => (
          <div key={copy} className="announcement-marquee__content" aria-hidden={copy === 1 ? 'true' : undefined}>
            {withKeys(messages, (text) => text).map(({ item: text, key }) => (
              <span key={key} className="announcement-marquee__item">
                <span className="announcement-marquee__label">{text}</span>
                <span className="announcement-marquee__separator" aria-hidden="true">
                  <span className="size-1 rounded-full bg-current opacity-60" />
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
