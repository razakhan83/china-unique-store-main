import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import AdminPaymentSettingsClient from '@/features/settings/components/admin/AdminPaymentSettingsClient';
import { PageIntroSkeleton } from '@/features/settings/components/admin/settingsShared';
import { getStoreSettings } from '@/features/settings/settings-queries';
import { requireAdmin } from '@/features/user/user-guards';

export async function AdminPaymentSettings() {
  await requireAdmin({ permission: 'manageSettings' });
  const settings = await getStoreSettings();

  return <AdminPaymentSettingsClient initialSettings={settings} />;
}

function PaymentCardSkeleton({ help = ['26rem'] }) {
  return (
    <Card className="surface-card">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Skeleton className="size-5 shrink-0" />
          <SkeletonLines className="w-48 text-base leading-snug" />
        </div>
        <SkeletonLines className="text-sm" widths={['30rem']} />
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-muted/20 p-4">
          <div className="min-w-0 flex-1 space-y-0.5">
            <SkeletonLines className="text-base leading-snug" widths={['13rem']} />
            <SkeletonLines className="text-sm leading-normal" widths={help} />
          </div>
          <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminPaymentSettingsSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-20">
      <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
        <PageIntroSkeleton titleWidth="w-72 max-w-full" descriptionWidth="w-[28rem] max-w-full" />
        <Skeleton className="h-9 w-36 shrink-0 rounded-lg" />
      </div>
      <div className="grid gap-6">
        <PaymentCardSkeleton help={['100%', '20%']} />
        <PaymentCardSkeleton />
        <PaymentCardSkeleton />
      </div>
    </div>
  );
}
