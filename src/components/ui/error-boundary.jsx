'use client';

import { useTransition } from 'react';
import { catchError } from 'next/error';
import { RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';

/** Shown in place of one section that failed, while the rest of the page keeps working. */
function ErrorFallback({ title = 'This section could not load', body = 'Please try again in a moment.' }, { retry }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div role="alert" className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card px-4 py-8 text-center">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground">{body}</p>
      <Button
        variant="outline"
        size="sm"
        className="mt-2"
        disabled={isPending}
        aria-busy={isPending}
        onClick={() => startTransition(() => retry())}
      >
        <RotateCcw className={isPending ? 'animate-spin' : ''} />
        Try again
      </Button>
    </div>
  );
}

/** Lets notFound() and redirect() through, and re-fetches server data on retry. */
export const ErrorBoundary = catchError(ErrorFallback);
