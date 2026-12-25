'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLinkStatus } from 'next/link';

import { buttonVariants } from '@/components/ui/button-variants';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

function PaginationLinkInner({ pageKey, label, onPendingChange }) {
  const { pending } = useLinkStatus();

  useEffect(() => {
    if (!onPendingChange) return undefined;
    onPendingChange(pageKey, pending);
    return () => onPendingChange(pageKey, false);
  }, [onPendingChange, pageKey, pending]);

  return (
    <span className="relative grid h-full w-full place-items-center leading-none">
      <span className={cn('inline-flex items-center gap-1 transition-opacity duration-150', pending ? 'opacity-0' : 'opacity-100')}>
        {label}
      </span>
      <span className="pointer-events-none absolute inset-0 grid place-items-center">
        <Spinner
          className={cn(
            'size-4 transition-opacity duration-150',
            pending ? 'opacity-100' : 'opacity-0',
          )}
        />
      </span>
    </span>
  );
}

// Previous and Next: an arrow on phones, arrow and word from there up.
const stepClass = 'min-w-11 px-2! sm:px-3!';

function PaginationAnchor({
  href,
  disabled = false,
  active = false,
  label,
  className,
  kind = 'page',
  pageKey,
  onPendingChange,
}) {
  const content = (
    <PaginationLinkInner pageKey={pageKey} label={label} onPendingChange={onPendingChange} />
  );

  if (disabled) {
    return (
      <span
        aria-disabled="true"
        className={cn(buttonVariants({ variant: 'ghost', size: kind === 'page' ? 'icon' : 'default' }), kind !== 'page' && stepClass, 'pointer-events-none opacity-50', className)}
      >
        {content}
      </span>
    );
  }

  const linkRender = <Link href={href} prefetch={false} scroll={false} />;

  if (kind === 'previous') {
    return (
      <PaginationPrevious
        render={linkRender}
        className={cn(stepClass, className)}
      >
        {content}
      </PaginationPrevious>
    );
  }

  if (kind === 'next') {
    return (
      <PaginationNext
        render={linkRender}
        className={cn(stepClass, className)}
      >
        {content}
      </PaginationNext>
    );
  }

  return (
    <PaginationLink
      render={linkRender}
      isActive={active}
      className={cn('tabular-nums', active && 'border-transparent bg-primary-soft text-primary hover:bg-primary-soft hover:text-primary', className)}
    >
      {content}
    </PaginationLink>
  );
}

export default function AppPagination({
  page = 1,
  totalPages = 1,
  getHref,
  onPendingChange,
  className,
}) {
  if (totalPages <= 1) return null;

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)
    .filter((current) => current === 1 || current === totalPages || Math.abs(current - page) <= 1);
  const pageItems = [];

  pageNumbers.forEach((pageNumber, index) => {
    if (index > 0 && pageNumber - pageNumbers[index - 1] > 1) {
      pageItems.push({ type: 'ellipsis', key: `ellipsis-${pageNumbers[index - 1]}-${pageNumber}` });
    }

    pageItems.push({ type: 'page', key: `page-${pageNumber}`, pageNumber });
  });

  return (
    <Pagination className={className}>
      <PaginationContent className="flex-wrap justify-center">
        <PaginationItem>
          <PaginationAnchor
            href={getHref(Math.max(1, page - 1))}
            disabled={page <= 1}
            label={<><ChevronLeft /><span className="max-sm:sr-only">Prev</span></>}
            kind="previous"
            pageKey={`page-${page - 1}`}
            onPendingChange={onPendingChange}
          />
        </PaginationItem>

        {pageItems.map((item) => {
          if (item.type === 'ellipsis') {
            return (
              <PaginationItem key={item.key}>
                <PaginationEllipsis className="max-sm:w-6" />
              </PaginationItem>
            );
          }

          return (
            <PaginationItem
              key={item.key}
              // A phone has no room for the pages on both sides of the current one.
              className={cn(
                Math.abs(item.pageNumber - page) === 1 && item.pageNumber > 2 && item.pageNumber < totalPages - 1 && 'max-sm:hidden',
              )}
            >
              <PaginationAnchor
                href={getHref(item.pageNumber)}
                active={item.pageNumber === page}
                label={String(item.pageNumber)}
                pageKey={`page-${item.pageNumber}`}
                onPendingChange={onPendingChange}
              />
            </PaginationItem>
          );
        })}

        <PaginationItem>
          <PaginationAnchor
            href={getHref(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            label={<><span className="max-sm:sr-only">Next</span><ChevronRight /></>}
            kind="next"
            pageKey={`page-${page + 1}`}
            onPendingChange={onPendingChange}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
