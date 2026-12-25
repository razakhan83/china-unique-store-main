// @ts-nocheck
"use client"

import { Toaster as Sonner } from "sonner"

/** @param {Record<string, any>} props */
function Toaster({ ...props }) {
  return (
    <Sonner
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast !bg-card !text-foreground !border-border shadow-lg rounded-xl font-sans pointer-events-auto",
          title: "group-[.toast]:text-foreground group-[.toast]:font-semibold",
          description: "group-[.toast]:text-muted-foreground",
          actionButton:
            "!bg-primary !text-primary-foreground rounded-lg font-semibold px-4 py-2 shrink-0 ms-auto border border-primary shadow-md",
          cancelButton:
            "!bg-secondary !text-muted-foreground rounded-lg border border-border",
          success:
            "!border-success/25 !bg-card",
          error:
            "!border-destructive/25 !bg-card",
          info:
            "!border-primary/20 !bg-card",
          icon: "group-[.toast]:text-primary",
          closeButton: "!bg-card !text-muted-foreground !border-border hover:!bg-muted",
        },
      }}
      closeButton
      // Under the header, next to the cart. Phones get the full width; the bottom there belongs to the
      // navigation, the buy bar and the keyboard. The distances are set per page in theme.css.
      position="top-right"
      offset={{ top: 'var(--toast-top)', right: 'var(--toast-right)' }}
      mobileOffset={{ top: 'var(--toast-top)', left: 12, right: 12 }}
      expand={false}
      visibleToasts={2}
      gap={8}
      duration={4000}
      {...props}
    />
  )
}

export { Toaster }
