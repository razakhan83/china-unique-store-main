'use client';

import { useState, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { CATEGORIES, FULL_FAQS } from '@/features/settings/settings-faqs';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import { formatStorePhone, resolveStorePhone, storePhoneTelHref } from '@/features/settings/settings-contact';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { cn } from '@/lib/utils';

const FILTERS = [
  { id: 'all', label: 'All FAQs', count: FULL_FAQS.length },
  ...CATEGORIES.map(({ id, label }) => ({ id, label, count: FULL_FAQS.filter((faq) => faq.categoryId === id).length })),
];

export default function FaqPageClient({ whatsappNumber, storeName, pageTitle, pageDescription }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const phone = resolveStorePhone(whatsappNumber);
  const displayPhone = formatStorePhone(phone);
  const whatsappLink = createWhatsAppUrl(phone);

  // Filter FAQs based on search query and selected category
  const filteredFaqs = useMemo(() => {
    return FULL_FAQS.filter((faq) => {
      const matchesCategory = selectedCategory === 'all' || faq.categoryId === selectedCategory;
      const matchesSearch =
        faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-background pt-6 pb-16 md:pt-10 md:pb-24">
      <div className="store-container grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-16">
        <header className="lg:sticky lg:top-[calc(6rem+var(--announcement-height))]">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>FAQ</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <h1 className="type-page mt-4">{pageTitle || 'Frequently asked questions'}</h1>
          <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
            {pageDescription ||
              'Find quick answers regarding shipping times, delivery charges, replacements, and order tracking.'}
          </p>
        </header>

        <div className="min-w-0">
          <InputGroup className="h-12">
            <InputGroupAddon className="pl-3.5">
              <Search aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              type="text"
              enterKeyHint="search"
              placeholder="Search questions or keywords"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search frequently asked questions"
            />
            {searchQuery ? (
              <Button variant="ghost" size="icon" onClick={() => setSearchQuery('')} aria-label="Clear search" className="text-muted-foreground">
                <X />
              </Button>
            ) : null}
          </InputGroup>

          <p role="status" className="sr-only">
            {searchQuery ? `Questions found: ${filteredFaqs.length}` : ''}
          </p>

          <ToggleGroup
            aria-label="Topic"
            variant="outline"
            spacing={2}
            value={[selectedCategory]}
            onValueChange={([category]) => category && setSelectedCategory(category)}
            className="mt-3 w-full flex-wrap"
          >
            {FILTERS.map(({ id, label, count }) => (
              <ToggleGroupItem
                key={id}
                value={id}
                className="h-11 px-3.5 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
              >
                {label} ({count})
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          {filteredFaqs.length > 0 ? (
            <Accordion className="mt-6 border-y border-border">
              {filteredFaqs.map((faq) => (
                <AccordionItem key={faq.id} value={faq.id}>
                  <AccordionTrigger heading="h2" className="items-center gap-4 py-4 text-base font-semibold hover:text-primary hover:no-underline">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="max-w-prose pb-5 text-base leading-relaxed text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <div className="mt-6 border-y border-border py-8">
              <h2 className="type-title">No matching questions</h2>
              <p className="mt-1 text-base break-words text-muted-foreground">
                Nothing here matches &ldquo;{searchQuery}&rdquo;. Try a different word, or message us below.
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
              >
                Show all questions
              </Button>
            </div>
          )}

          <section aria-labelledby="faq-contact" className="mt-10">
            <h2 id="faq-contact" className="type-title">Still have questions?</h2>
            <p className="mt-1 text-base text-muted-foreground">
              Our support team is active Monday to Saturday for fast assistance.
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <a href={whatsappLink || '#'} target="_blank" rel="noopener noreferrer" className={buttonVariants()}>
                <WhatsAppIcon data-icon="inline-start" />
                Chat on WhatsApp
              </a>
              <a href={storePhoneTelHref(phone)} className={cn(buttonVariants({ variant: 'outline' }))}>
                Call {displayPhone}
              </a>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
