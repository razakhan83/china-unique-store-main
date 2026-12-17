'use client';

import { useEffect, useRef, useState } from 'react';
import { Users, Package, Star, Truck, Wallet, MessageCircle, ShieldCheck } from 'lucide-react';
import SectionDoodleBackground from '@/components/home/SectionDoodleBackground';
import { cn } from '@/lib/utils';
import { SITE_NAME } from '@/lib/siteSeo';
import { RETURN_WINDOW_DAYS } from '@/lib/storePolicy';

// A real number is shown only once it is big enough to mean something. Below that the
// tile falls back to a plain fact about how the store works, never an invented figure.
const MIN_REAL_COUNT = 25;
const MIN_REVIEWS_FOR_PERCENT = 10;

// Rounds down so "1,230+" is always true.
function toSafeCount(value) {
  const n = Math.max(0, Math.floor(Number(value) || 0));
  return n >= 100 ? Math.floor(n / 10) * 10 : n;
}

function buildStats({ deliveredOrders, customers, reviewCount, positiveReviewCount }) {
  const real = [];
  if (deliveredOrders >= MIN_REAL_COUNT) {
    real.push({ label: 'Orders Delivered', icon: Package, isNumeric: true, target: toSafeCount(deliveredOrders), suffix: '+' });
  }
  if (customers >= MIN_REAL_COUNT) {
    real.push({ label: 'Customers Served', icon: Users, isNumeric: true, target: toSafeCount(customers), suffix: '+' });
  }
  if (reviewCount >= MIN_REVIEWS_FOR_PERCENT) {
    real.push({
      label: 'Positive Reviews',
      icon: Star,
      isNumeric: true,
      target: Math.round((positiveReviewCount / reviewCount) * 100),
      suffix: '%',
    });
  }

  const facts = [
    { label: 'Delivery', icon: Truck, isNumeric: false, target: 'Nationwide' },
    { label: 'Payment', icon: Wallet, isNumeric: false, target: 'Cash on Delivery' },
    { label: 'Support', icon: MessageCircle, isNumeric: false, target: 'WhatsApp' },
    { label: 'Replacement Window', icon: ShieldCheck, isNumeric: false, target: `${RETURN_WINDOW_DAYS} days` },
  ];

  return [...real, ...facts].slice(0, 4).map((stat) => ({ prefix: '', suffix: '', ...stat }));
}

function StatItem({ stat }) {
  const [count, setCount] = useState(stat.isNumeric ? stat.target : 0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const itemRef = useRef(null);

  useEffect(() => {
    if (!stat.isNumeric || !stat.target) return;
    // The final number is already shown, so there is nothing to do without motion.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    let observer = null;
    const startCountAnimation = () => {
      if (hasAnimated) return;
      setHasAnimated(true);

      let startTime = null;
      const duration = 1600;

      const animate = (currentTime) => {
        if (!startTime) startTime = currentTime;
        const progress = Math.min((currentTime - startTime) / duration, 1);
        const easeProgress = 1 - Math.pow(1 - progress, 3);

        setCount(Math.floor(easeProgress * stat.target));

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          setCount(stat.target);
        }
      };

      setCount(0);
      requestAnimationFrame(animate);
    };

    if (typeof IntersectionObserver !== 'undefined' && itemRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            startCountAnimation();
            observer.disconnect();
          }
        },
        { threshold: 0.05 }
      );
      observer.observe(itemRef.current);
    } else {
      startCountAnimation();
    }

    return () => {
      if (observer) observer.disconnect();
    };
  }, [hasAnimated, stat.isNumeric, stat.target]);

  const displayValue = stat.isNumeric
    ? `${stat.prefix}${count.toLocaleString()}${stat.suffix}`
    : stat.target;

  return (
    <div
      ref={itemRef}
      className={cn(
        'flex flex-col items-center justify-center p-4 sm:p-7 md:p-8 text-center',
        'bg-card border border-border/80 rounded-2xl shadow-none',
        'transition duration-300'
      )}
    >
      <div className="mb-2.5 sm:mb-3 flex items-center justify-center text-primary">
        <stat.icon strokeWidth={1.75} className="size-6 sm:size-7 md:size-8" />
      </div>
      <div className={cn(
        'font-bold tracking-tight text-foreground mb-1 md:mb-1.5 tabular-nums',
        stat.isNumeric ? 'text-xl sm:text-2xl md:text-3xl' : 'text-lg sm:text-xl md:text-2xl'
      )}>
        {displayValue}
      </div>
      <div className="text-[0.72rem] sm:text-xs md:text-xs font-semibold text-muted-foreground uppercase tracking-wider max-w-[120px] md:max-w-[140px] mx-auto leading-tight">
        {stat.label}
      </div>
    </div>
  );
}

export default function AnimatedStats({
  deliveredOrders = 0,
  customers = 0,
  reviewCount = 0,
  positiveReviewCount = 0,
  storeName,
}) {
  const stats = buildStats({ deliveredOrders, customers, reviewCount, positiveReviewCount });

  return (
    <section className="relative w-full bg-background py-14 sm:py-16 md:py-24 border-t border-border/40">
      <SectionDoodleBackground />
      <div className="relative z-10 container mx-auto max-w-7xl px-4">
        <div className="mb-10 sm:mb-14 md:mb-20 text-center">
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
            Why Choose <br className="block md:hidden" />
            <span className="text-primary">{storeName || SITE_NAME}?</span>
          </h2>
          <p className="mt-4 sm:mt-6 text-muted-foreground text-xs sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-balance">
            Kitchenware, gadgets and home essentials delivered across Pakistan, with Cash on Delivery and WhatsApp support from a real team.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-4 md:gap-8">
          {stats.map((stat) => (
            <StatItem key={stat.label} stat={stat} />
          ))}
        </div>
      </div>
    </section>
  );
}
