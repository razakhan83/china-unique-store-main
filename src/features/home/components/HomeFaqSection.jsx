import Link from 'next/link';
import { ArrowRight, Minus, Plus } from 'lucide-react';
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

        <div className="flex w-full flex-col self-start rounded-2xl border border-border bg-card px-4 md:px-6">
          {HOME_FAQS.map((faq, index) => (
            <details
              key={faq.id}
              open={index === 0}
              className="group not-last:border-b"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 text-left text-base font-semibold outline-none transition hover:text-primary focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                <span>{faq.question}</span>
                <Plus aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-open:hidden" />
                <Minus aria-hidden="true" className="hidden size-4 shrink-0 text-muted-foreground group-open:inline" />
              </summary>
              <div className="max-w-prose pb-5 text-sm leading-relaxed text-muted-foreground md:text-base">
                {faq.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
