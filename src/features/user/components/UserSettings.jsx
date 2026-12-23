import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getServerSession } from 'next-auth';

import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Skeleton, SkeletonLines } from '@/components/ui/skeleton';
import SettingsClient from '@/features/user/components/SettingsClient';
import { authOptions } from '@/features/user/user-auth';
import { getUserProfile } from '@/features/user/user-queries';

export async function UserSettings() {
  await connection();
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    redirect('/');
  }

  const user = await getUserProfile(session.user.email);
  const profile = {
    name: user?.name || session.user.name || '',
    email: session.user.email,
    phone: user?.phone || '',
    city: user?.city || '',
    address: user?.address || '',
    landmark: user?.landmark || '',
  };

  return <SettingsClient profile={profile} />;
}

/** Same cards and fields as the settings form. */
export function UserSettingsSkeleton() {
  return (
    <div className="container mx-auto max-w-2xl px-4 py-8">
      <Skeleton className="-ml-2 mb-6 h-8 w-[74px] rounded-lg" />
      <div className="space-y-6">
        <div>
          <SkeletonLines className="text-2xl md:text-3xl" widths={['6em']} />
          <SkeletonLines className="mt-1 sm:hidden" widths={['95%', '25%']} />
          <SkeletonLines className="mt-1 hidden sm:block" widths={['25rem']} />
        </div>

        <Card className="border border-border/60">
          <CardHeader>
            <SkeletonLines className="text-xl leading-snug" widths={['11.5rem']} />
            <SkeletonLines className="text-sm" widths={['17rem']} />
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <FieldSkeleton label="4.5rem" />
              <FieldSkeleton label="7rem" hasNote />
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border/60">
          <CardHeader>
            <SkeletonLines className="text-xl leading-snug" widths={['12rem']} />
            <SkeletonLines className="text-sm" widths={['19rem']} />
          </CardHeader>
          <CardContent className="space-y-5">
            <FieldSkeleton label="6.5rem" />
            <div className="grid gap-4 md:grid-cols-2">
              <FieldSkeleton label="2rem" />
              <FieldSkeleton label="7.5rem" />
            </div>
            <FieldSkeleton label="7.5rem" hasNote inputClassName="h-[100px]" />
          </CardContent>
          <CardFooter className="border-t border-border/40 bg-muted/10 px-6 py-4">
            <Skeleton className="ml-auto h-8 w-[136px] rounded-lg" />
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

function FieldSkeleton({ label = '6rem', hasNote = false, inputClassName = 'h-8' }) {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonLines className="text-sm leading-snug" widths={[label]} />
      <Skeleton className={`w-full rounded-lg ${inputClassName}`} />
      {hasNote ? <SkeletonLines className="px-1 text-[10px]" widths={['90%']} /> : null}
    </div>
  );
}
