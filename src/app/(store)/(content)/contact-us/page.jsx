import { Suspense } from 'react';

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { ContactDetails, ContactDetailsSkeleton } from '@/features/settings/components/ContactDetails';
import { pageMetadata } from '@/lib/siteSeo';

export const metadata = pageMetadata({
  canonical: '/contact-us',
  title: 'Contact Us',
  description: 'Contact China Unique customer support on WhatsApp, phone, or email for order assistance and inquiries.',
});

export default function ContactUsPage() {
  return (
    <div className="bg-background pt-6 pb-16 md:pt-10 md:pb-24">
      <div className="store-container">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>Contact us</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <header className="mt-4">
          <h1 className="type-page">Contact us</h1>
          <p className="mt-3 max-w-prose text-base leading-relaxed text-muted-foreground">
            For an existing order, send your order ID on WhatsApp. It is the quickest way for us to find it.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-10 pt-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-16">
          <Suspense fallback={<ContactDetailsSkeleton />}>
            <ContactDetails />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
