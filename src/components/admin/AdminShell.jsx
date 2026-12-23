import AdminLayoutShell from '@/components/admin/AdminLayoutShell';
import { Skeleton } from '@/components/ui/skeleton';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { getAdminSession } from '@/features/user/user-guards';

/** The admin frame. Without an admin session it renders nothing and sends the visitor to the login page. */
export async function AdminShell({ children }) {
  const [session, settings] = await Promise.all([
    getAdminSession(),
    getStoreSettings().catch(() => ({})),
  ]);
  const sessionUser = session?.user?.isAdmin ? session.user : null;

  return (
    <AdminLayoutShell sessionUser={sessionUser} settings={settings}>
      {children}
    </AdminLayoutShell>
  );
}

/** The login page: admin colours, without the frame. */
export async function AdminLoginShell({ children }) {
  const settings = await getStoreSettings().catch(() => ({}));

  return (
    <AdminLayoutShell sessionUser={null} settings={settings}>
      {children}
    </AdminLayoutShell>
  );
}

export function AdminShellSkeleton({ children = null }) {
  return (
    <div className="admin-theme min-h-screen">
      <div className="admin-shell-grid">
        <aside className="admin-shell-sidebar hidden shrink-0 border-r border-border/70 bg-white md:block">
          <div className="flex h-full flex-col gap-3 bg-white px-3 py-3 text-foreground">
            <div className="flex items-center gap-2 px-0.5 py-0.5">
              <Skeleton className="size-7 rounded-md" />
              <div className="flex min-w-0 flex-col gap-1">
                <Skeleton className="h-3 w-24 rounded-md" />
                <Skeleton className="h-2.5 w-12 rounded-md" />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              {Array.from({ length: 8 }).map((_, index) => (
                <Skeleton key={index} className="h-8 rounded-lg" />
              ))}
            </div>

            <div className="mt-auto flex flex-col gap-2 border-t border-border pt-3">
              <Skeleton className="h-8 rounded-lg" />
              <div className="flex items-center gap-2 rounded-lg border border-border bg-white px-2.5 py-2">
                <Skeleton className="size-7 rounded-full" />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Skeleton className="h-3 w-24 rounded-md" />
                  <Skeleton className="h-2.5 w-32 rounded-md" />
                </div>
              </div>
              <Skeleton className="h-8 rounded-lg" />
            </div>
          </div>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border/80 bg-[color:color-mix(in_oklab,var(--color-card)_94%,white)]/95 backdrop-blur">
            <div className="flex min-h-12 items-center justify-between gap-2 px-2.5 py-1.5 sm:px-3 md:min-h-13 md:px-5 xl:px-6">
              <div className="flex items-center gap-2">
                <Skeleton className="size-9 rounded-lg md:hidden" />
                <Skeleton className="hidden size-8 rounded-lg md:block" />
                <Skeleton className="h-4 w-28 rounded-md" />
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Skeleton className="h-8 w-24 rounded-md sm:w-32" />
                <Skeleton className="size-8 rounded-full" />
                <Skeleton className="size-8 rounded-full" />
              </div>
            </div>
          </header>

          <main className="flex-1 px-2 py-2 pb-6 sm:px-3 sm:pb-6 md:px-4 md:py-4 md:pb-4 xl:px-6">
            <div className="w-full">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
