import { formatRichTextDescriptionHtml } from '@/lib/richText';
import { cn } from '@/lib/utils';

export default function ProductDescription({ description, fallback, className }) {

  return (
    <div className={cn('max-w-[65ch] text-base leading-relaxed text-muted-foreground wrap-anywhere', className)}>
      <div
        className="[&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_h1]:my-3 [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-foreground [&_h2]:my-3 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-foreground [&>*:first-child]:mt-0 [&_img]:my-4 [&_img]:max-w-full [&_iframe]:aspect-video [&_iframe]:w-full [&_iframe]:rounded-xl [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_video]:my-4 [&_video]:max-w-full"
        dangerouslySetInnerHTML={{ __html: formatRichTextDescriptionHtml(description) || formatRichTextDescriptionHtml(fallback) }}
      />
    </div>
  );
}

