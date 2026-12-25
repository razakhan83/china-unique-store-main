'use client';

import { useState } from 'react';
import { Heart, LogOut, Package, Settings } from 'lucide-react';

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
import LogoutDialog from '@/features/user/components/LogoutDialog';
import { cn } from '@/lib/utils';

function AccountMenuButton({ icon: Icon, label, onClick, destructive = false }) {
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      className={cn(
        'h-12 w-full justify-start gap-3 px-3 text-base font-medium has-data-[icon=inline-start]:pl-3 [&_svg]:size-5',
        destructive && 'text-destructive hover:bg-destructive/10 hover:text-destructive',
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
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent
          overlayClassName="z-[60] md:hidden"
          className="pointer-events-none max-h-none rounded-none border-0 bg-transparent shadow-none md:hidden"
          overlayStyle={{ bottom: 'calc(env(safe-area-inset-bottom) + var(--mobile-bottom-nav-offset))' }}
        >
          <div className="pointer-events-none mx-auto flex w-full max-w-xl flex-col justify-end">
            <div className="pointer-events-auto mx-auto w-full max-w-xl max-h-[calc(80vh-var(--mobile-bottom-nav-offset))] overflow-y-auto overscroll-contain rounded-t-2xl bg-popover text-sm text-popover-foreground">
              <DrawerHeader className="flex flex-row items-center gap-3 px-5 pb-3 pt-5 text-left">
                <Avatar className="size-11">
                  <AvatarImage src={session.user?.image} alt="" />
                  <AvatarFallback>{(session.user?.name || 'U').charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <DrawerTitle className="type-title truncate">{session.user?.name || 'Your account'}</DrawerTitle>
                  <DrawerDescription className="truncate">{session.user?.email}</DrawerDescription>
                </div>
              </DrawerHeader>

              <div className="flex flex-col gap-1 px-2 pb-4">
                <AccountMenuButton icon={Package} label="My orders" onClick={() => onNavigate('/orders')} />
                <AccountMenuButton icon={Heart} label="Wishlist" onClick={() => onNavigate('/wishlist')} />
                <AccountMenuButton icon={Settings} label="Account settings" onClick={() => onNavigate('/settings')} />
                <Separator className="my-1" />
                <AccountMenuButton
                  icon={LogOut}
                  label="Log out"
                  destructive
                  onClick={() => {
                    onOpenChange(false);
                    setTimeout(() => setLogoutConfirmOpen(true), 350);
                  }}
                />
                <div className="md:hidden w-full shrink-0" style={{ height: 'calc(env(safe-area-inset-bottom) + var(--mobile-bottom-nav-offset))' }} />
              </div>
            </div>
          </div>
        </DrawerContent>
      </Drawer>

      <LogoutDialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen} />
    </>
  );
}
