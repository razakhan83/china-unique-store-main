import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import AdminShippingClient from '@/features/settings/components/admin/AdminShippingClient';
import { FormFieldSkeleton, PageIntroSkeleton } from '@/features/settings/components/admin/settingsShared';
import { getAdminSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminShipping() {
  await requireAdmin({ permission: 'manageSettings' });
  const settings = await getAdminSettings();

  return <AdminShippingClient initialSettings={settings} />;
}

export function AdminShippingSkeleton() {
  return (
    <div className="max-w-3xl space-y-6">
      <PageIntroSkeleton titleWidth="w-52" descriptionWidth="w-[26rem]" />
      <Card className="rounded-2xl border-border shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-xl" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-28 rounded-md" />
              <Skeleton className="h-3 w-52 rounded-md" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <FormFieldSkeleton />
            <FormFieldSkeleton />
          </div>
          <Skeleton className="h-px w-full" />
          <FormFieldSkeleton />
          <Skeleton className="h-11 w-48 rounded-xl" />
        </CardContent>
      </Card>
    </div>
  );
}
