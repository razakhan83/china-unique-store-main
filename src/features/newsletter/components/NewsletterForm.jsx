'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { subscribeToNewsletterAction } from '@/features/newsletter/newsletter-actions';
import { runTask } from '@/lib/runTask';

export default function NewsletterForm() {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    await runTask(async () => {
      const result = await subscribeToNewsletterAction(email);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setIsSubscribed(true);
      toast.success('Thank you for subscribing!');
      setEmail('');
    }, () => {
      toast.error('We could not save your email. Please try again.');
    }, () => {
      setIsLoading(false);
    });
  };

  return (
    <div className="mb-8 flex flex-col gap-5 border-b border-white/15 pb-8 md:mb-10 md:flex-row md:items-center md:justify-between md:gap-10 md:pb-10">
      <div className="min-w-0">
        <h2 className="type-section">Subscribe for discounts &amp; new arrivals</h2>
        <p className="mt-1.5 text-sm text-primary-muted">Get updates on exclusive discounts and new arrivals.</p>
      </div>

      {isSubscribed ? (
        <p role="status" className="flex min-h-11 items-center gap-2 text-sm font-semibold">
          <Check className="size-4" aria-hidden="true" />
          Thank you for subscribing!
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="flex w-full gap-2 md:max-w-md">
          <Input
            id="newsletter-email"
            name="email"
            autoComplete="email"
            type="email"
            aria-label="Email address for newsletter"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email address"
            required
            disabled={isLoading}
            className="flex-1 focus-visible:border-white focus-visible:ring-white/50"
          />
          <Button type="submit" variant="inverse" disabled={isLoading} className="min-w-28">
            {isLoading ? 'Subscribing…' : 'Subscribe'}
          </Button>
        </form>
      )}
    </div>
  );
}
