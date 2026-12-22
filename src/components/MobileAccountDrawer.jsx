'use client';

import { signOut } from 'next-auth/react';
import { useState } from 'react';
import { Heart, LogOut, Package, Settings, X } from 'lucide-react';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

function AccountMenuButton({ icon: Icon, label, onClick, destructive = false }) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      className={cn(
        'h-auto w-full justify-start rounded-2xl px-4 py-3 text-left',
        destructive
          ? 'text-destructive hover:bg-destructive/8 hover:text-destructive'
          : 'text-foreground hover:bg-muted/70'
      )}
    >
      <Icon data-icon="inline-start" />
      {label}
    </Button>
  );
}

/** The account panel on phones. Only signed-in shoppers load it. */
export default function MobileAccountDrawer({ session, open, onOpenChange, onNavigate }) {
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  return (
    <>
      <Drawer open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
        <DrawerContent
          overlayClassName="z-[60] md:hidden"
          className="pointer-events-none z-[60] border-0 bg-transparent shadow-none md:hidden data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:max-h-none data-[vaul-drawer-direction=bottom]:rounded-none"
          overlayStyle={{ bottom: 'calc(env(safe-area-inset-bottom) + var(--mobile-bottom-nav-offset))' }}
        >
          <div className="pointer-events-none mx-auto flex w-full max-w-xl flex-col justify-end">
            <div className="pointer-events-auto mx-auto w-full max-w-xl max-h-[calc(80vh-var(--mobile-bottom-nav-offset))] overflow-y-auto rounded-t-[1.35rem] border-t border-border/80 bg-popover text-sm text-popover-foreground shadow-[0_-18px_50px_rgba(15,23,42,0.12)]">
              <DrawerHeader className="px-5 pb-3 pt-5 text-left">
                <DrawerTitle>Your account</DrawerTitle>
                <DrawerDescription>Manage your orders, wishlist, and settings.</DrawerDescription>
              </DrawerHeader>

              <div className="flex flex-col gap-4 px-5 pb-4 pt-1">
                <div className="flex items-center gap-3 rounded-[1.4rem] border border-border/70 bg-muted/45 px-4 py-3.5">
                  <Avatar className="size-11">
                    <AvatarImage src={session.user?.image} alt={session.user?.name || 'User'} />
                    <AvatarFallback>{(session.user?.name || 'U').charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{session.user?.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{session.user?.email}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <AccountMenuButton
                    icon={Settings}
                    label="Account Settings"
                    onClick={() => onNavigate('/settings')}
                  />
                  <AccountMenuButton
                    icon={Package}
                    label="My Orders"
                    onClick={() => onNavigate('/orders')}
                  />
                  <AccountMenuButton
                    icon={Heart}
                    label="Wishlist"
                    onClick={() => onNavigate('/wishlist')}
                  />
                </div>
                <Separator />
                <div className="flex flex-col gap-2">
                  <p className="px-1 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    More actions
                  </p>
                  <AccountMenuButton
                    icon={LogOut}
                    label="Log out"
                    destructive
                    onClick={() => {
                      onOpenChange(false);
                      setTimeout(() => setLogoutConfirmOpen(true), 350);
                    }}
                  />
                </div>
                <div className="md:hidden w-full shrink-0" style={{ height: 'calc(env(safe-area-inset-bottom) + var(--mobile-bottom-nav-offset))' }} />
              </div>
            </div>
          </div>
        </DrawerContent>
      </Drawer>

      <AlertDialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <AlertDialogContent className="max-w-[300px] p-5 rounded-xl gap-4" showCloseButton={false}>
          <div className="flex justify-between items-start">
            <AlertDialogTitle className="text-base font-semibold">Are you sure to logout?</AlertDialogTitle>
            <Button 
              variant="ghost" 
              size="icon" 
              className="size-7 rounded-md -mt-1.5 -mr-1.5 text-muted-foreground hover:bg-muted"
              onClick={() => setLogoutConfirmOpen(false)}
            >
              <X className="size-4" />
            </Button>
          </div>
          <AlertDialogFooter className="mt-2">
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setLogoutConfirmOpen(false);
                signOut();
              }}
              className="w-full rounded-lg font-semibold"
            >
              Logout
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
