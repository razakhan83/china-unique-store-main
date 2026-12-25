import Link from 'next/link';

import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { buttonVariants } from '@/components/ui/button-variants';
import { SITE_NAME } from '@/lib/siteSeo';
import { cn } from '@/lib/utils';
import { createWhatsAppUrl } from '@/lib/whatsapp';

/** The wholesale invitation at the top of the footer, on the home page. */
export default function FooterWholesale({ whatsappNumber, storeName }) {
  const wholesaleLink = createWhatsAppUrl(
    whatsappNumber,
    `Hello ${storeName || SITE_NAME}, I am interested in wholesale / bulk pricing. \nProducts: \nQuantity: \nCity: `,
  );

  return (
    <section
      id="footer-wholesale"
      aria-labelledby="wholesale-heading"
      className="mb-8 flex flex-col gap-5 border-b border-white/15 pb-8 md:mb-10 md:flex-row md:items-center md:justify-between md:gap-10 md:pb-10"
    >
      <div className="min-w-0">
        <h2 id="wholesale-heading" className="type-section">Wholesale and bulk orders</h2>
        <p className="mt-1.5 max-w-xl text-sm text-pretty text-primary-muted md:text-base">
          For shops and online resellers. Send us the products, quantities and your city on WhatsApp and we will reply with wholesale prices.
        </p>
      </div>

      <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:flex-col lg:flex-row-reverse">
        {wholesaleLink ? (
          <a href={wholesaleLink} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'inverse', size: 'lg' })}>
            <WhatsAppIcon data-icon="inline-start" />
            Request wholesale prices
          </a>
        ) : null}
        <Link href="/contact-us" scroll={true} className={cn(buttonVariants({ variant: 'link', size: 'lg' }), 'text-white')}>
          Other ways to reach us
        </Link>
      </div>
    </section>
  );
}
