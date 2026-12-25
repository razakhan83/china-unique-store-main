"use client"
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cn } from "@/lib/utils"
import { cva } from "class-variance-authority"

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold tracking-[0.02em] transition-colors focus:outline-none focus:ring-2 focus:ring-ring/20",
  {
    variants: {
      variant: {
        default:
          "border-primary/15 bg-primary/10 text-primary",
        secondary:
          "border-border bg-secondary text-secondary-foreground",
        emerald:
          "border-success/15 bg-success/10 text-success",
        success:
          "border-success/15 bg-success/10 text-success",
        accent:
          "border-accent/25 bg-accent/18 text-accent-foreground",
        destructive:
          "border-destructive/15 bg-destructive/10 text-destructive",
        info:
          "border-info/15 bg-info/10 text-info",
        warning:
          "border-warning/40 bg-warning/20 text-warning-foreground",
        outline: 
          "border-border bg-background text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

/** @param {Record<string, any>} props */
function Badge({ className, variant, render, ...props }) {
  return useRender({
    defaultTagName: "span",
    render,
    state: { slot: "badge", variant },
    props: mergeProps({ className: cn(badgeVariants({ variant }), className) }, props),
  })
}

export { Badge }
