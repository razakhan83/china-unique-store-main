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
      // Top of the screen, under the header: never covers the phone navigation or buy bar.
      position="top-center"
      offset={{ top: 76 }}
      mobileOffset={{ top: 'calc(env(safe-area-inset-top, 0px) + 64px)', left: 12, right: 12 }}
      expand={false}
      visibleToasts={2}
      gap={8}
      duration={3000}
      {...props}
    />
  )
}

export { Toaster }
