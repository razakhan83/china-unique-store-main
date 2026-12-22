// @ts-nocheck
"use client";

import { createContext, useContext } from "react";
import { cn } from "@/lib/utils";

const SkeletonContext = createContext({
  animate: true,
  variant: "shimmer",
});

/** @param {Record<string, any>} props */
function SkeletonProvider({ animate = true, variant = "shimmer", children }) {
  return (
    <SkeletonContext.Provider value={{ animate, variant }}>
      {children}
    </SkeletonContext.Provider>
  );
}

function useSkeletonContext() {
  return useContext(SkeletonContext);
}

/** @param {Record<string, any>} props */
function Skeleton({ className, animate, variant, ...props }) {
  const context = useContext(SkeletonContext);
  const isAnimated = animate !== undefined ? animate : (context?.animate ?? true);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden rounded-md bg-skeleton",
        isAnimated && "animate-pulse duration-1000",
        className
      )}
      {...props}
    />
  );
}

/** @param {Record<string, any>} props */
function SkeletonText({ className, width = "w-20", animate, variant, ...props }) {
  return (
    <Skeleton
      animate={animate}
      variant={variant}
      className={cn(`h-4 ${width}`, className)}
      {...props}
    />
  );
}

/**
 * Takes exactly the room of real text: give it the text classes of what it stands for
 * and one width per line. Widths may be any CSS length; they never exceed the parent.
 * @param {Record<string, any>} props
 */
function SkeletonLines({ className, widths = ["100%"] }) {
  return (
    <div aria-hidden="true" className={className}>
      {widths.map((width, index) => (
        <div key={index} className="flex h-[1lh] items-center">
          <Skeleton className="h-[0.75em] max-w-full rounded-sm" style={{ width }} />
        </div>
      ))}
    </div>
  );
}

/** @param {Record<string, any>} props */
function SkeletonCard({ className, animate, variant, ...props }) {
  return (
    <div className={cn("admin-stat-card p-6 flex flex-col gap-4", className)} {...props}>
      <Skeleton animate={animate} variant={variant} className="size-8 rounded-md" />
      <div className="space-y-2">
        <SkeletonText animate={animate} variant={variant} width="w-[60px]" className="h-6" />
        <SkeletonText animate={animate} variant={variant} width="w-[90px]" className="h-3" />
      </div>
    </div>
  );
}

/** @param {Record<string, any>} props */
function SkeletonRow({ className, columns = 6, animate, variant, ...props }) {
  // Default skeleton row for tables
  return (
    <tr className={cn("border-b border-border transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted", className)} {...props}>
      <td className="p-4 align-middle"><SkeletonText animate={animate} variant={variant} width="w-[100px]" /></td>
      <td className="p-4 align-middle space-y-1">
        <SkeletonText animate={animate} variant={variant} width="w-[120px]" />
        <SkeletonText animate={animate} variant={variant} width="w-[90px]" className="h-3" />
      </td>
      <td className="p-4 align-middle"><Skeleton animate={animate} variant={variant} className="h-5 w-[60px] rounded-full" /></td>
      <td className="p-4 align-middle space-y-1">
        <SkeletonText animate={animate} variant={variant} width="w-[80px]" />
        <SkeletonText animate={animate} variant={variant} width="w-[60px]" className="h-3" />
      </td>
      <td className="p-4 align-middle"><Skeleton animate={animate} variant={variant} className="h-6 w-[90px] rounded-full" /></td>
      <td className="p-4 align-middle text-right flex justify-end"><SkeletonText animate={animate} variant={variant} width="w-[60px]" /></td>
    </tr>
  );
}

/** @param {Record<string, any>} props */
function SkeletonProductRow({ className, animate, variant, ...props }) {
  return (
    <tr className={cn("border-b border-border transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted", className)} {...props}>
      <td className="p-4 align-middle">
        <div className="flex items-center gap-3">
          <Skeleton animate={animate} variant={variant} className="size-10 rounded-md shrink-0" />
          <div className="space-y-1">
            <SkeletonText animate={animate} variant={variant} width="w-[140px]" />
            <SkeletonText animate={animate} variant={variant} width="w-[80px]" className="h-3" />
          </div>
        </div>
      </td>
      <td className="p-4 align-middle"><SkeletonText animate={animate} variant={variant} width="w-[60px]" /></td>
      <td className="p-4 align-middle"><SkeletonText animate={animate} variant={variant} width="w-[80px]" /></td>
      <td className="p-4 align-middle"><Skeleton animate={animate} variant={variant} className="h-5 w-[85px] rounded-full" /></td>
      <td className="p-4 align-middle"><Skeleton animate={animate} variant={variant} className="h-5 w-[60px] rounded-full" /></td>
      <td className="p-4 align-middle text-right flex justify-end"><Skeleton animate={animate} variant={variant} className="size-8 rounded-md" /></td>
    </tr>
  );
}

export { Skeleton, SkeletonLines, SkeletonText, SkeletonCard, SkeletonRow, SkeletonProductRow, SkeletonProvider, useSkeletonContext };
