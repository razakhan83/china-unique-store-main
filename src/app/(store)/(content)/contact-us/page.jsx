import { Suspense } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

import { ContactDetails, ContactDetailsSkeleton } from '@/features/settings/components/ContactDetails';
import { pageMetadata } from '@/lib/siteSeo';

export const metadata = pageMetadata({
  canonical: '/contact-us',
  title: 'Contact Us',
  description: 'Contact China Unique customer support on WhatsApp, phone, or email for order assistance and inquiries.',
});

export default function ContactUsPage() {
  return (
    <div className="bg-background pb-24 pt-6 sm:pt-10">
      <div className="container mx-auto max-w-5xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/" className="transition-colors hover:text-primary">Home</Link>
          <ChevronRight className="size-3" aria-hidden />
          <span className="font-medium text-foreground">Contact Us</span>
        </nav>

        <header className="border-b border-border pb-6">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Contact us</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            For an existing order, send your order ID on WhatsApp. It is the quickest way for us to find it.
          </p>
        </header>

        <div className="grid gap-10 pt-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
          <Suspense fallback={<ContactDetailsSkeleton />}>
            <ContactDetails />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
