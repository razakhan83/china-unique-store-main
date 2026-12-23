import { Suspense } from 'react';

import { NewsletterSubscribers, NewsletterSubscribersSkeleton } from '@/features/newsletter/components/admin/NewsletterSubscribers';

export const metadata = {
  title: 'Newsletter Subscribers | Admin Panel',
};

export default function NewsletterPage() {
  return (
    <Suspense fallback={<NewsletterSubscribersSkeleton />}>
      <NewsletterSubscribers />
    </Suspense>
  );
}
