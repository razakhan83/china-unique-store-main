'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, LayoutGrid, LogOut, Package, Settings } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import LogoutDialog from '@/features/user/components/LogoutDialog';

/** Account menu for a signed-in shopper. Loaded only once there is a session. */
export default function NavbarAccountMenu({ session }) {
  const router = useRouter();
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loadedAvatarSrc, setLoadedAvatarSrc] = useState('');
  const avatarSrc = session.user?.image || '';
  const isAvatarLoaded = !avatarSrc || loadedAvatarSrc === avatarSrc;

  return (
    <div className="hidden md:block">
      <DropdownMenu>
        <DropdownMenuTrigger title="Account" aria-label="Account" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full outline-none select-none hover:bg-primary-soft aria-expanded:bg-primary-soft focus-visible:ring-3 focus-visible:ring-ring">
          <Avatar className="size-9">
            {!isAvatarLoaded ? <Skeleton className="absolute inset-0 rounded-full" /> : null}
            <AvatarImage
              src={avatarSrc}
              alt=""
              className={isAvatarLoaded ? 'opacity-100' : 'opacity-0'}
              onLoad={() => setLoadedAvatarSrc(avatarSrc)}
              onError={() => setLoadedAvatarSrc(avatarSrc)}
            />
            <AvatarFallback>{(session.user?.name || 'U').charAt(0)}</AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" sideOffset={8}>
          <DropdownMenuGroup>
            <DropdownMenuLabel className="font-normal">
              <p className="truncate text-sm font-semibold text-foreground">{session.user?.name}</p>
              <p className="truncate text-xs text-muted-foreground">{session.user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push('/orders')}>
              <Package />
              My orders
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push('/wishlist')}>
              <Heart />
              Wishlist
            </DropdownMenuItem>
            {session.user?.isAdmin ? (
              <DropdownMenuItem onClick={() => router.push('/admin')}>
                <LayoutGrid />
                Admin panel
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem onClick={() => router.push('/settings')}>
              <Settings />
              Account settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => setLogoutConfirmOpen(true)}>
              <LogOut />
              Log out
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <LogoutDialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen} />
    </div>
  );
}
