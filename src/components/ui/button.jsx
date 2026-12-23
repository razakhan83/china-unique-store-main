// @ts-nocheck
"use client"

import { Loader2 } from "lucide-react";
import { Button as ButtonPrimitive } from "@base-ui/react/button"

import { buttonVariants } from "@/components/ui/button-variants"
import { cn } from "@/lib/utils"

/**
 * @param {Object} props
 * @param {string} [props.className]
 * @param {"default"|"outline"|"secondary"|"ghost"|"destructive"|"admin-success"|"admin-destructive"|"link"} [props.variant]
 * @param {"default"|"xs"|"sm"|"lg"|"icon"|"icon-xs"|"icon-sm"|"icon-lg"} [props.size]
 * @param {any} [props.children]
 * @param {any} [props.rest]
 */
function Button({
  className = "",
  variant = "default",
  size = "default",
  loading = false,
  disabled = false,
  children,
  ...props
}) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(
        buttonVariants({ variant, size, className }),
        loading && "cursor-wait opacity-80"
      )}
      disabled={disabled || loading}
      aria-busy={loading}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="size-4 animate-spin shrink-0" />
          {children}
        </>
      ) : (
        children
      )}
    </ButtonPrimitive>
  );
}

export { Button }
