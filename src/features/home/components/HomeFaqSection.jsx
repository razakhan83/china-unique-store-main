import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { buttonVariants } from '@/components/ui/button-variants';
import { HOME_FAQS } from '@/features/settings/settings-faqs';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';

export default function HomeFaqSection({ whatsappUrl = '' }) {
  return (
    <section className="store-section bg-background">
      <div className="store-container grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div>
          <h2 className="type-section text-foreground">Frequently asked questions</h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground md:text-base">
            Quick answers about shipping, orders and tracking. Have more questions about your order?
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-3">
            {whatsappUrl ? (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'soft' })}>
                <WhatsAppIcon data-icon="inline-start" />
                WhatsApp support
              </a>
            ) : null}
            <Link href="/faq" scroll={true} className={buttonVariants({ variant: 'ghost' })}>
              View all FAQs
              <ArrowRight aria-hidden="true" data-icon="inline-end" />
            </Link>
          </div>
        </div>

        <Accordion defaultValue={['h1']} className="self-start rounded-2xl border border-border bg-card px-4 md:px-6">
          {HOME_FAQS.map((faq) => (
            <AccordionItem key={faq.id} value={faq.id}>
              <AccordionTrigger className="items-center gap-4 py-4 text-base font-semibold hover:text-primary hover:no-underline">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="max-w-prose pb-5 text-sm leading-relaxed text-muted-foreground md:text-base">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
