import Image from 'next/image';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button-variants';
import NotFoundRedirectChecker from '@/features/settings/components/NotFoundRedirectChecker';
import { cn } from '@/lib/utils';

export const metadata = {
  title: "404 - Page Not Found",
  description: 'The page you were looking for does not exist or has been moved.',
};

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-background px-4 py-12 text-center">
      <NotFoundRedirectChecker />
      <Image
        src="/undraw_page-not-found_6wni (1).svg"
        alt=""
        width={240}
        height={170}
        className="mb-6 h-auto w-[180px] select-none sm:w-[240px]"
        preload
      />
      <h1 className="type-page">Page not found</h1>
      <p className="mt-2 max-w-sm text-base text-pretty text-muted-foreground">
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Link href="/" className={buttonVariants()}>Back to home</Link>
        <Link href="/products" className={cn(buttonVariants({ variant: 'outline' }))}>Browse products</Link>
      </div>
    </div>
  );
}
