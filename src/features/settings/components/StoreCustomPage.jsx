import { withKeys } from '@/lib/withKeys';
import { cacheLife, cacheTag } from 'next/cache';
import Link from 'next/link';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import Image from 'next/image';
import WhatsAppIcon from '@/components/icons/WhatsAppIcon';
import { settingsTags } from '@/features/settings/settings-cache';
import { DEFAULT_CUSTOM_PAGES, getCustomPageBySlug } from '@/features/settings/settings-custom-pages';
import { getStoreCustomPageBySlug, getStoreSettings, getVisibleCustomPage } from '@/features/settings/settings-queries';
import { buttonVariants } from '@/components/ui/button-variants';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import { createWhatsAppUrl } from '@/lib/whatsapp';
import { formatStorePhone, resolveStorePhone, storePhoneTelHref } from '@/features/settings/settings-contact';
import { sanitizeRichTextHtml } from '@/lib/richText';
import { findUrlRedirect, isStaticStoreSlug } from '@/lib/storeRoutes';

const BODY = 'text-base leading-relaxed text-foreground';

// Pages written in the admin arrive as HTML, so their tags are styled from here.
const HTML_CONTENT = [
  '[&>*:first-child]:mt-0 [&_p]:my-4',
  '[&_h1]:type-section [&_h1]:mt-10 [&_h1]:mb-3 [&_h2]:type-section [&_h2]:mt-10 [&_h2]:mb-3 [&_h3]:type-title [&_h3]:mt-8 [&_h3]:mb-2',
  '[&_ul]:my-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1.5 [&_li]:marker:text-muted-foreground',
  '[&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_strong]:font-semibold',
  '[&_table]:my-6 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm [&_th]:border [&_th]:border-border [&_th]:bg-muted [&_th]:p-3 [&_th]:text-left [&_th]:font-semibold [&_td]:border [&_td]:border-border [&_td]:p-3',
  '[&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_img]:my-6 [&_img]:max-w-full [&_img]:rounded-xl [&_hr]:my-8 [&_hr]:border-border',
].join(' ');

function getContentBlocks(content = '') {
  return String(content || '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
}

/** A built-in text page such as the policies. Shows the 404 page when it is switched off. */
export async function StoreCustomPage({ slug }) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.all);

  const [page, settings] = await Promise.all([getVisibleCustomPage(slug), getStoreSettings()]);

  return <CustomPageContent page={page} settings={settings} />;
}

/** "About us" always shows: it falls back to the built-in text. */
export async function AboutUsPage() {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.all);

  const [page, settings] = await Promise.all([getStoreCustomPageBySlug('about-us'), getStoreSettings()]);

  return <CustomPageContent page={page || getCustomPageBySlug(DEFAULT_CUSTOM_PAGES, 'about-us')} settings={settings} />;
}

/** A page made in the admin, or the redirect set up for its address. */
export async function StoreCustomPageOrRedirect({ slug }) {
  'use cache';
  cacheLife('foreverish');
  cacheTag(settingsTags.all);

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
  const rawContent = (page?.content || '')
    .replace(/China Unique Items/gi, storeName || 'China Unique Store')
    .replace(/\[Your WhatsApp Number\]/gi, displayPhone || '+92 318 0211186')
    .replace(/\[Your Support Email\]/gi, settings?.supportEmail || 'support@chinauniquestore.com')
    .replace(/\[Your Brand Name\]/gi, storeName || 'China Unique Store');

  const blocks = getContentBlocks(rawContent);

  return (
    <div className="bg-background pt-8 pb-16 md:pt-14 md:pb-24">
      <div className="store-container">
        <article className="mx-auto max-w-xl">
          <header className="border-b border-border pb-8">
            <h1 className="type-page">{page?.title || 'Store page'}</h1>
            {page?.description ? (
              <p className="mt-3 text-base leading-relaxed text-pretty text-muted-foreground">{page.description}</p>
            ) : null}
            {page?.slug === 'about-us' ? (
              <Image
                src="/undraw_plants_md5c.svg"
                alt=""
                width={150}
                height={115}
                className="mt-6 h-auto w-[150px] select-none"
                preload
              />
            ) : null}
          </header>

          {rawContent?.trim() ? (
            <div className={`pt-8 break-words ${BODY}`}>
              {/<[a-z][\s\S]*>/i.test(rawContent) ? (
                <div
                  className={`custom-page-html-content ${HTML_CONTENT}`}
                  dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(rawContent) }}
                />
              ) : (
                withKeys(blocks, (block) => block).map(({ item: block, key }, i) => {
                  /* Simple heuristic: short blocks (< 90 chars) that don't end in '.'
                     are likely section headings entered by the admin */
                  const looksLikeHeading = block.length < 90 && !block.endsWith('.');
                  if (i > 0 && looksLikeHeading) {
                    return <h2 key={key} className="type-section mt-10 mb-3">{block}</h2>;
                  }
                  return (
                    <p key={key} className="my-4 first:mt-0">
                      {block}
                    </p>
                  );
                })
              )}

              <footer className="mt-12 border-t border-border pt-6">
                <p className="text-sm text-muted-foreground">
                  Questions about this page? Call{' '}
                  <a href={telHref} className="font-semibold text-foreground underline underline-offset-4 hover:text-primary">
                    {displayPhone}
                  </a>
                  .
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a href={whatsappUrl || '#'} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'soft' })}>
                    <WhatsAppIcon data-icon="inline-start" />
                    Ask us on WhatsApp
                  </a>
                  <Link href="/products" className={buttonVariants({ variant: 'ghost' })}>
                    Browse products
                  </Link>
                </div>
              </footer>
            </div>
          ) : (
            <p className="pt-8 text-base text-muted-foreground">
              This page is being prepared. Check back soon.
            </p>
          )}
        </article>
      </div>
    </div>
  );
}

const SKELETON_PARAGRAPH = 'text-base leading-relaxed';

export function StoreCustomPageSkeleton({ hasLongDescription = false, hasImage = false }) {
  return (
    <div className="bg-background pt-8 pb-16 md:pt-14 md:pb-24">
      <div className="store-container">
        <div className="mx-auto max-w-xl">
          <div className="border-b border-border pb-8">
            <SkeletonLines className="type-page" widths={['11rem']} />
            <SkeletonLines className="mt-3 text-base leading-relaxed md:hidden" widths={['95%', '60%']} />
            <SkeletonLines
              className="mt-3 hidden text-base leading-relaxed md:block"
              widths={hasLongDescription ? ['100%', '55%'] : ['95%']}
            />
            {hasImage ? <Skeleton className="mt-6 h-[78px] w-[150px]" /> : null}
          </div>

          <div className="pt-8">
            <SkeletonLines className="type-section mb-3" widths={['60%']} />
            <SkeletonLines className={SKELETON_PARAGRAPH} widths={['100%', '70%']} />
            <div className="my-4 flex flex-col gap-1.5 pl-6">
              <SkeletonLines className={SKELETON_PARAGRAPH} widths={['100%', '85%']} />
              <SkeletonLines className={SKELETON_PARAGRAPH} widths={['95%', '60%']} />
              <SkeletonLines className={SKELETON_PARAGRAPH} widths={['100%', '40%']} />
            </div>
            <SkeletonLines className="type-section mt-10 mb-3" widths={['50%']} />
            <SkeletonLines className={SKELETON_PARAGRAPH} widths={['100%', '95%', '55%']} />
          </div>
        </div>
      </div>
    </div>
  );
}
