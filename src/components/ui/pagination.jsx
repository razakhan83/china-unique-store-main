// @ts-nocheck
import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "lucide-react"

/** @param {Record<string, any>} props */
function Pagination({
  className,
  ...props
}) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props} />
  );
}

/** @param {Record<string, any>} props */
function PaginationContent({
  className,
  ...props
}) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex items-center gap-0.5", className)}
      {...props} />
  );
}

/** @param {Record<string, any>} props */
function PaginationItem({
  ...props
}) {
  return <li data-slot="pagination-item" {...props} />;
}

/** @param {Record<string, any>} props */
function PaginationLink({
  className,
  isActive,
  size = "icon",
  render,
  ...props
}) {
  const linkProps = {
    "aria-current": isActive ? "page" : undefined,
    "data-slot": "pagination-link",
    "data-active": isActive,
    ...props,
  };

  return (
    <Button
      variant={isActive ? "outline" : "ghost"}
      size={size}
      className={cn(className)}
      nativeButton={false}
      render={
        render
          ? React.cloneElement(render, linkProps)
          : (
          <a
            {...linkProps} />
          )
      } />
  );
}

/** @param {Record<string, any>} props */
function PaginationPrevious({
  className,
  text = "Previous",
  children,
  ...props
}) {
  return (
    <PaginationLink
      aria-label="Go to previous page"
      size="default"
      className={cn("pl-1.5!", className)}
      {...props}>
      {children ?? (
        <>
          <ChevronLeftIcon data-icon="inline-start" />
          <span className="hidden sm:block">{text}</span>
        </>
      )}
    </PaginationLink>
  );
}

/** @param {Record<string, any>} props */
function PaginationNext({
  className,
  text = "Next",
  children,
  ...props
}) {
  return (
    <PaginationLink
      aria-label="Go to next page"
      size="default"
      className={cn("pr-1.5!", className)}
      {...props}>
      {children ?? (
        <>
          <span className="hidden sm:block">{text}</span>
          <ChevronRightIcon data-icon="inline-end" />
        </>
      )}
    </PaginationLink>
  );
}

/** @param {Record<string, any>} props */
function PaginationEllipsis({
  className,
  ...props
}) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn(
        "flex size-8 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}>
      <MoreHorizontalIcon />
      <span className="sr-only">More pages</span>
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
