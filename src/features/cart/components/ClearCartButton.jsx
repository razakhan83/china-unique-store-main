'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';

// 44px tall for a finger, 36px to the eye.
const TAP_AREA = "relative after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']";

/** Emptying the cart cannot be undone, so it asks once, in place. */
export default function ClearCartButton({ onClear }) {
  const [step, setStep] = useState('idle');

  if (step !== 'asking') {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        autoFocus={step === 'kept'}
        onClick={() => setStep('asking')}
        className={`-mr-3 text-muted-foreground ${TAP_AREA}`}
      >
        Clear cart
      </Button>
    );
  }

  return (
    <div role="group" aria-label="Remove all items?" className="flex items-center gap-2">
      <Button type="button" variant="ghost" size="sm" autoFocus onClick={() => setStep('kept')} className={TAP_AREA}>
        Keep items
      </Button>
      <Button type="button" variant="destructive" size="sm" onClick={onClear} className={TAP_AREA}>
        Remove all
      </Button>
    </div>
  );
}
