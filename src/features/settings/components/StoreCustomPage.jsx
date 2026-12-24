import { withKeys } from '@/lib/withKeys';
import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { DELIVERY_DAYS_MAJOR_CITIES, DELIVERY_DAYS_OTHER_CITIES, RETURN_WINDOW_DAYS } from '@/features/settings/settings-policy';
import Image from 'next/image';
import { ArrowUpRight, CircleHelp, FileText, Lock, Phone, RotateCcw, Store, Truck } from 'lucide-react';
import { settingsTags } from '@/features/settings/settings-cache';
import { DEFAULT_CUSTOM_PAGES, getCustomPageBySlug } from '@/features/settings/settings-custom-pages';
import { getStoreCustomPageBySlug, getStoreSettings } from '@/features/settings/settings-queries';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import { formatStorePhone, resolveStorePhone, storePhoneTelHref } from '@/features/settings/settings-contact';
import { sanitizeRichTextHtml } from '@/lib/richText';
import { findUrlRedirect, isStaticStoreSlug } from '@/lib/storeRoutes';

const PAGE_META = {
  'about-us': { Icon: Store, label: 'Our Story' },
  faq: { Icon: CircleHelp, label: 'Help Center' },
  'privacy-policy': { Icon: Lock, label: 'Legal' },
  'refund-policy': { Icon: RotateCcw, label: 'Policy' },
  'shipping-policy': { Icon: Truck, label: 'Shipping' },
};

function getContentBlocks(content = '') {
  return String(content || '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
}

/* ─── Section heading used inside policy articles ─── */
function SectionHeading({ children }) {
  return (
    <h2 className="mb-3 mt-10 text-base font-semibold text-foreground first:mt-0">
      {children}
    </h2>
  );
}

/** A built-in text page such as the policies. Shows the 404 page when it is switched off. */
export async function StoreCustomPage({ slug }) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.customPages, settingsTags.all);

  const [page, settings] = await Promise.all([getStoreCustomPageBySlug(slug), getStoreSettings()]);

  if (!page || page.isEnabled === false) {
    notFound();
  }

  return <CustomPageContent page={page} settings={settings} />;
}

/** "About us" always shows: it falls back to the built-in text. */
export async function AboutUsPage() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.customPages, settingsTags.all);

  let page = null;
  let settings = null;
  try {
    [page, settings] = await Promise.all([getStoreCustomPageBySlug('about-us'), getStoreSettings()]);
  } catch {
    // Fall through to the built-in page below.
  }

  return <CustomPageContent page={page || getCustomPageBySlug(DEFAULT_CUSTOM_PAGES, 'about-us')} settings={settings} />;
}

/** A page made in the admin, or the redirect set up for its address. */
export async function StoreCustomPageOrRedirect({ slug }) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.customPages, settingsTags.all);

  if (!slug || isStaticStoreSlug(slug)) {
    notFound();
  }

  const [page, settings] = await Promise.all([getStoreCustomPageBySlug(slug), getStoreSettings()]);

  if (!page || page.isEnabled === false) {
    const match = findUrlRedirect(settings?.urlRedirects, slug);

    if (match?.targetPath) {
      if (match.statusCode === 302) {
        redirect(match.targetPath);
      } else {
        permanentRedirect(match.targetPath);
      }
    }

    notFound();
  }

  return <CustomPageContent page={page} settings={settings} />;
}

function CustomPageContent({ page, settings }) {
  const storeName = settings?.storeName || 'China Unique Store';
  const phone = resolveStorePhone(settings?.whatsappNumber);
  const displayPhone = formatStorePhone(phone);
  const telHref = storePhoneTelHref(phone);
  const whatsappUrl = createWhatsAppUrl(phone, `Hello ${storeName}, I have a question.`);
  const meta = PAGE_META[page?.slug] || { Icon: FileText, label: 'Info' };
  const { Icon, label } = meta;

  const rawContent = (page?.content || '')
    .replace(/China Unique Items/gi, storeName || 'China Unique Store')
    .replace(/\[Your WhatsApp Number\]/gi, displayPhone || '+92 318 0211186')
    .replace(/\[Your Support Email\]/gi, settings?.supportEmail || 'support@chinauniquestore.com')
    .replace(/\[Your Brand Name\]/gi, storeName || 'China Unique Store');

  const blocks = getContentBlocks(rawContent);

  return (
    <div className="bg-background pb-24 pt-14 md:pt-18">
      <div className="container mx-auto max-w-2xl px-5 sm:px-6">

        {/* ── Header & Hero ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex-1">
            {/* ── Page badge ── */}
            <div className="mb-4 flex items-center gap-2">
              <Icon className="size-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                {label}
              </span>
            </div>

            {/* ── Title ── */}
            <h1 className="text-2xl md:text-3xl font-bold leading-tight tracking-tight text-foreground">
              {page?.title || 'Store Page'}
            </h1>

            {page?.description ? (
              <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                {page.description}
              </p>
            ) : null}
          </div>

          {page?.slug === 'about-us' && (
            <div className="shrink-0 flex items-center justify-start sm:justify-end">
              <Image
                src="/undraw_plants_md5c.svg"
                alt={storeName ? `About ${storeName}` : 'About Us'}
                width={150}
                height={115}
                className="h-auto w-[130px] sm:w-[150px] object-contain opacity-95 select-none"
                preload
              />
            </div>
          )}
        </div>

        {/* ── Thin rule ── */}
        <div className="mt-8 mb-8 h-px bg-border" />

        {/* ── Body ── */}
        {rawContent?.trim() ? (
          /* Policy / About / Custom page */
          <article className="text-[15px] leading-[1.85] text-foreground/80">
            {/<[a-z][\s\S]*>/i.test(rawContent) ? (
              <div
                className="custom-page-html-content space-y-4 text-[15px] leading-[1.85] text-foreground/85 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-foreground [&_h1]:mt-6 [&_h1]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-foreground [&_h2]:mt-8 [&_h2]:mb-3 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-foreground [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:my-3.5 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-4 [&_li]:my-1.5 [&_a]:text-primary [&_a]:underline [&_a]:font-medium hover:[&_a]:opacity-85 [&_table]:w-full [&_table]:border-collapse [&_table]:my-6 [&_th]:border [&_th]:border-border [&_th]:p-3 [&_th]:bg-muted/40 [&_th]:font-semibold [&_th]:text-left [&_td]:border [&_td]:border-border [&_td]:p-3 [&_blockquote]:border-l-4 [&_blockquote]:border-primary/60 [&_blockquote]:pl-4 [&_blockquote]:py-1 [&_blockquote]:italic [&_blockquote]:my-4 [&_img]:rounded-xl [&_img]:my-5 [&_img]:max-w-full [&_hr]:my-8 [&_hr]:border-border [&_strong]:font-bold [&_strong]:text-foreground"
                dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(rawContent) }}
              />
            ) : (
              withKeys(blocks, (block) => block).map(({ item: block, key }, i) => {
                /* Simple heuristic: short blocks (< 90 chars) that don't end in '.'
                   are likely section headings entered by the admin */
                const looksLikeHeading = block.length < 90 && !block.endsWith('.');
                if (i > 0 && looksLikeHeading) {
                  return <SectionHeading key={key}>{block}</SectionHeading>;
                }
                return (
                  <p key={key} className={i > 0 ? 'mt-5' : ''}>
                    {block}
                  </p>
                );
              })
            )}

            <div className="mt-14 border-t border-border pt-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                  <p>
                    Questions about this page? Call{' '}
                    <a href={telHref} className="font-semibold text-foreground underline underline-offset-4 hover:text-primary">
                      {displayPhone}
                    </a>
                    .
                  </p>
                  <a
                    href={whatsappUrl || '#'}
                    className="inline-flex items-center gap-1.5 font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                  >
                    <Phone className="size-3.5" />
                    Ask us on WhatsApp
                  </a>
                </div>
                <Link
                  href="/products"
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-foreground underline underline-offset-4 hover:text-primary"
                >
                  Browse Products
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </article>
        ) : (
          <p className="text-sm text-muted-foreground">
            This page is being prepared. Please check back soon.
          </p>
        )}
      </div>
    </div>
  );
}

const SKELETON_PARAGRAPH = 'text-[15px] leading-[1.85]';
const SKELETON_HEADING = 'mb-3 text-xl leading-7';

export function StoreCustomPageSkeleton({ hasLongDescription = false, hasImage = false }) {
  return (
    <div className="bg-background pb-24 pt-14 md:pt-18">
      <div className="container mx-auto max-w-2xl px-5 sm:px-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex-1">
            <div className="mb-4 flex items-center gap-2">
              <Skeleton className="size-4" />
              <SkeletonLines className="text-xs" widths={['4rem']} />
            </div>
            <SkeletonLines className="text-2xl leading-tight md:text-3xl" widths={['11rem']} />
            <SkeletonLines className="mt-3 text-[15px] leading-relaxed md:hidden" widths={['95%', '60%']} />
            <SkeletonLines
              className="mt-3 hidden text-[15px] leading-relaxed md:block"
              widths={hasLongDescription ? ['100%', '45%'] : ['95%']}
            />
          </div>
          {hasImage ? <Skeleton className="h-[68px] w-[130px] shrink-0 sm:h-[78px] sm:w-[150px]" /> : null}
        </div>

        <div className="mb-8 mt-8 h-px bg-border" />

        <SkeletonLines className={SKELETON_HEADING} widths={['60%']} />
        <SkeletonLines className={SKELETON_PARAGRAPH} widths={['100%', '70%']} />
        <div className="mt-4 space-y-1.5 pl-6">
          <SkeletonLines className={SKELETON_PARAGRAPH} widths={['100%', '85%']} />
          <SkeletonLines className={SKELETON_PARAGRAPH} widths={['95%', '60%']} />
          <SkeletonLines className={SKELETON_PARAGRAPH} widths={['100%', '40%']} />
        </div>
        <SkeletonLines className={`mt-8 ${SKELETON_HEADING}`} widths={['50%']} />
        <SkeletonLines className={SKELETON_PARAGRAPH} widths={['100%', '95%', '55%']} />
      </div>
    </div>
  );
}
