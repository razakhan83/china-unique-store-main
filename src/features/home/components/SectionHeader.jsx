import { ArrowRight } from 'lucide-react';
import Link from '@/components/IntentLink';
import { buttonVariants } from '@/components/ui/button-variants';
import { cn } from '@/lib/utils';

/** The invisible area around it makes the 36px button a 44px target on phones. */
function ViewAllLink({ href, label }) {
  return (
    <Link
      href={href}
      aria-label={label ? `View all: ${label}` : undefined}
      className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'relative after:absolute after:inset-x-0 after:-inset-y-1')}
    >
      View all
      <ArrowRight aria-hidden="true" data-icon="inline-end" />
    </Link>
  );
}

/** Title on the left, "View all" and the arrows (children) on the right, on every screen size. */
export default function SectionHeader({ title, description, viewAllHref, viewAllLabel = title, className, children }) {
  return (
    <div className={cn('mb-5 flex items-start justify-between gap-4 md:mb-6', className)}>
      <div className="min-w-0">
        {title ? <h2 className="type-section flex min-h-9 items-center text-foreground">{title}</h2> : null}
        {description ? <p className="mt-1 max-w-prose text-sm text-muted-foreground md:text-base">{description}</p> : null}
      </div>
      {viewAllHref || children ? (
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {viewAllHref ? <ViewAllLink href={viewAllHref} label={viewAllLabel} /> : null}
          {children}
        </div>
      ) : null}
    </div>
  );
}
