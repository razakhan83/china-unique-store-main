'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function GlobalError({ error, retry }) {
  useEffect(() => {
    console.error('Global application error:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-center">
      <Image
        src="/undraw_fixing-bugs_13mt.svg"
        alt=""
        width={220}
        height={160}
        className="mb-6 h-auto w-[180px] select-none sm:w-[220px]"
        preload
      />
      <h1 className="type-page">This page could not load</h1>
      <p className="mt-2 max-w-sm text-base text-pretty text-muted-foreground">
        Try again, or go back to the home page.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={() => retry()}>Try again</Button>
        <Button variant="outline" render={<Link href="/" />} nativeButton={false}>Back to home</Button>
      </div>
    </div>
  );
}
