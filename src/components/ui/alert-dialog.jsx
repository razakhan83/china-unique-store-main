// @ts-nocheck
"use client"

import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"

export const AlertDialog = AlertDialogPrimitive.Root

export {
  DialogTrigger as AlertDialogTrigger,
  DialogContent as AlertDialogContent,
  DialogHeader as AlertDialogHeader,
  DialogFooter as AlertDialogFooter,
  DialogTitle as AlertDialogTitle,
  DialogDescription as AlertDialogDescription,
  DialogClose as AlertDialogCancel,
} from "@/components/ui/dialog"
