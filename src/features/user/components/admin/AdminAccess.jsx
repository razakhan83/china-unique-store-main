import { AdminSectionSkeleton } from '@/components/admin/AdminSkeletons';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import AdminAccessSectionClient from '@/features/user/components/admin/AdminAccessSectionClient';
import { getConfiguredAdminEmails, isAdminEmail } from '@/features/user/user-admin-emails';
import { requireAdmin } from '@/features/user/user-guards';
import { getAdminAccess } from '@/features/user/user-queries';

export async function AdminAccess() {
  const session = await requireAdmin({ permission: 'manageSettings' });
  const isConfiguredAdmin = Boolean(session?.user?.email) && isAdminEmail(session.user.email);

  const configuredAdmins = isConfiguredAdmin ? getConfiguredAdminEmails() : [];
  const staffMembers = isConfiguredAdmin ? (await getAdminAccess()).staffMembers : [];

  return (
    <AdminAccessSectionClient
      isConfiguredAdmin={isConfiguredAdmin}
      configuredAdmins={configuredAdmins}
      initialStaffMembers={staffMembers}
    />
  );
}

export function AdminAccessSkeleton() {
  return (
    <div className="w-full max-w-4xl space-y-8 pb-20">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0 flex-1">
          <SkeletonLines className="text-2xl" widths={['19rem']} />
          <SkeletonLines className="mt-1 text-sm" widths={['34rem']} />
        </div>
        <Skeleton className="h-9 w-full rounded-lg sm:w-40" />
      </div>

      <Card className="rounded-2xl border-border bg-card shadow-sm">
        <CardHeader className="pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Skeleton className="size-5 shrink-0" />
            <SkeletonLines className="w-52 text-base leading-snug" />
          </div>
          <SkeletonLines className="text-xs" widths={['30rem']} />
        </CardHeader>
        <CardContent className="pt-4">
          <div className="divide-y divide-border">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <SkeletonLines className="w-24 text-sm" />
                    <Skeleton className="h-6.5 w-24" />
                    <SkeletonLines className="w-24 text-[11px]" />
                  </div>
                  <SkeletonLines className="text-xs" widths={['11rem']} />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Skeleton className="h-8 w-18 rounded-lg" />
                  <Skeleton className="size-8 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <AdminSectionSkeleton>
        <div className="flex gap-2">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-9 w-40 shrink-0 max-md:h-11" />
        </div>
        <div className="space-y-2 pt-2">
          <SkeletonLines className="text-xs" widths={['12rem']} />
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/35 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Skeleton className="size-4 shrink-0" />
                <SkeletonLines className="w-36 text-sm sm:w-48" />
              </div>
              <Skeleton className="h-6 w-24 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      </AdminSectionSkeleton>
    </div>
  );
}
