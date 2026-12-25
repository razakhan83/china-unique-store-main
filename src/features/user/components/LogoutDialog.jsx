'use client';

import { signOut } from 'next-auth/react';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

/** Asks before signing the shopper out. Shared by the account menus and the phone menu. */
export default function LogoutDialog({ open, onOpenChange, onConfirm }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="gap-5 p-5 sm:max-w-sm" showCloseButton={false}>
        <AlertDialogHeader>
          <AlertDialogTitle className="type-title font-semibold">Log out of your account?</AlertDialogTitle>
          <AlertDialogDescription>
            You will need to sign in again to see your orders and saved details.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              onOpenChange(false);
              onConfirm?.();
              signOut();
            }}
          >
            Log out
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
