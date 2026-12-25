'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';

export default function StoreError({ error, retry }) {
  useEffect(() => {
    console.error('Store route error:', error);
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
      <div className="mb-5 flex items-center justify-center select-none">
        <Image
          src="/undraw_fixing-bugs_13mt.svg"
          alt="Something went wrong"
          width={220}
          height={160}
          className="h-auto w-[180px] sm:w-[220px] object-contain"
          preload
        />
      </div>

      <h1 className="type-page">
        Something went wrong
      </h1>

      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        We encountered an issue loading this section. Your cart and data are safe.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={() => retry()}>
          Try again
        </Button>
        <Link 
          href="/"
          className={buttonVariants({ variant: 'outline' })}
        >
          Back to home
        </Link>
      </div>
    </section>
  );
}
