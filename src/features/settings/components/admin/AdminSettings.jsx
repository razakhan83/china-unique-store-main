import { Skeleton } from '@/components/ui/skeleton';
import AdminSettingsClient from '@/features/settings/components/admin/AdminSettingsClient';
import { FormFieldSkeleton, PageIntroSkeleton } from '@/features/settings/components/admin/settingsShared';
import { getAdminSettings } from '@/features/settings/settings-queries';
import { getConfiguredAdminEmails, isAdminEmail } from '@/features/user/user-admin-emails';
import { requireAdmin } from '@/features/user/user-guards';
import { getAdminAccess } from '@/features/user/user-queries';

export async function AdminSettings() {
  const session = await requireAdmin({ permission: 'manageSettings' });
  // Only the owner accounts manage who else is an admin.
  const isConfiguredAdmin = Boolean(session?.user?.email) && isAdminEmail(session.user.email);

  const [settings, access] = await Promise.all([
    getAdminSettings(),
    isConfiguredAdmin ? getAdminAccess() : null,
  ]);
  const adminAccess = access && {
    configuredAdmins: getConfiguredAdminEmails(),
    initialDynamicAdmins: access.dynamicAdmins,
  };

  return <AdminSettingsClient initialSettings={settings} adminAccess={adminAccess} />;
}

export function AdminSettingsSkeleton() {
  return (
    <div className="max-w-5xl">
      <div className="flex flex-col gap-6">
        <PageIntroSkeleton titleWidth="w-44" descriptionWidth="w-[26rem]" />
        {Array.from({ length: 5 }).map((_, index) => (
          <div key={index} className="surface-card rounded-xl p-5 md:p-6">
            <div className="mb-5 flex items-center gap-3">
              <Skeleton className="size-10 rounded-lg" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-5 w-40 rounded-md" />
                <Skeleton className="h-3 w-72 max-w-full rounded-md" />
              </div>
            </div>
            <div className="flex flex-col gap-4">
              {index === 1 ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  {Array.from({ length: 2 }).map((__, tileIndex) => (
                    <div key={tileIndex} className="rounded-2xl border border-border bg-background/75 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-col gap-2">
                          <Skeleton className="h-4 w-32 rounded-md" />
                          <Skeleton className="h-3 w-48 rounded-md" />
                        </div>
                        <Skeleton className="h-9 w-24 rounded-xl" />
                      </div>
                      <Skeleton className="mt-4 h-36 rounded-2xl" />
                      <Skeleton className="mt-4 h-11 rounded-xl" />
                    </div>
                  ))}
                </div>
              ) : index === 3 ? (
                <>
                  <div className="flex items-center justify-between rounded-lg border border-border bg-muted/35 px-4 py-3">
                    <div className="flex flex-col gap-2">
                      <Skeleton className="h-4 w-28 rounded-md" />
                      <Skeleton className="h-3 w-56 rounded-md" />
                    </div>
                    <Skeleton className="h-6 w-12 rounded-full" />
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Skeleton className="mb-2 h-4 w-44 rounded-md" />
                      <Skeleton className="h-11 rounded-xl" />
                    </div>
                    <Skeleton className="h-10 w-24 rounded-xl" />
                  </div>
                  <div className="flex flex-col gap-2">
                    {Array.from({ length: 3 }).map((__, messageIndex) => (
                      <div key={messageIndex} className="rounded-lg border border-border bg-muted/20 px-4 py-3">
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <Skeleton className="h-3 w-20 rounded-md" />
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-8 w-16 rounded-lg" />
                            <Skeleton className="h-8 w-20 rounded-lg" />
                          </div>
                        </div>
                        <Skeleton className="h-4 w-full rounded-md" />
                      </div>
                    ))}
                  </div>
                </>
              ) : index === 4 ? (
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-4 md:flex-row md:items-center md:justify-between">
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-4 w-40 rounded-md" />
                    <Skeleton className="h-3 w-60 rounded-md" />
                  </div>
                  <Skeleton className="h-10 w-40 rounded-xl" />
                </div>
              ) : (
                <>
                  <FormFieldSkeleton />
                  <FormFieldSkeleton />
                  <FormFieldSkeleton tall />
                </>
              )}
            </div>
          </div>
        ))}
        <div className="flex items-center gap-4 pb-4">
          <Skeleton className="h-10 w-36 rounded-xl" />
          <Skeleton className="h-4 w-52 rounded-md" />
        </div>
      </div>
    </div>
  );
}
