import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';

const triggerClass = 'items-center py-4 font-heading text-lg font-semibold text-foreground';

/** Description and reviews, open from the start: side by side on wide screens, in the columns of the photos and buy box. */
export default function ProductDetailsTabs({ reviewCount, descriptionContent, reviewsContent }) {
  return (
    <Accordion
      type="multiple"
      defaultValue={['description', 'reviews']}
      className="mt-8 md:mt-14 lg:grid lg:grid-cols-2 lg:items-start lg:gap-12"
    >
      <AccordionItem value="description" className="border-t border-border not-last:border-b-0">
        <AccordionTrigger heading="h2" className={triggerClass}>Description</AccordionTrigger>
        <AccordionContent className="pb-6">{descriptionContent}</AccordionContent>
      </AccordionItem>

      <AccordionItem value="reviews" id="product-reviews" className="scroll-mt-[calc(6rem+var(--announcement-height))] border-t border-border md:scroll-mt-[calc(8rem+var(--announcement-height))]">
        <AccordionTrigger heading="h2" className={triggerClass}>Reviews ({reviewCount})</AccordionTrigger>
        <AccordionContent className="pb-6">{reviewsContent}</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
