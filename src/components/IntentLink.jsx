'use client';

import Link from 'next/link';

import { useIntentPrefetch } from '@/hooks/useIntentPrefetch';

/**
 * A link that loads its whole page as soon as the shopper points at it or touches it.
 * For pages that differ per link, such as a product or a category: a plain <Link> only
 * prepares what those pages have in common, so the shopper would first see a placeholder.
 */
export default function IntentLink({ href, ...props }) {
  const intentProps = useIntentPrefetch();

  return <Link href={href} {...intentProps(href)} {...props} />;
}
