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
    <div className="store-container py-6 md:py-10">
      <div className="mx-auto max-w-2xl">
        <Skeleton className="mb-4 -ml-3 h-(--control-md) w-20 rounded-lg" />
        <SkeletonLines className="type-page" widths={['8em']} />
        <SkeletonLines className="mt-2 text-base" widths={['min(22rem, 95%)']} />

        <div className="mt-6 flex flex-col gap-6">
          <Card className="py-5">
            <CardHeader>
              <SkeletonLines className="type-title" widths={['4rem']} />
              <SkeletonLines className="text-sm" widths={['17rem']} />
            </CardHeader>
            <CardContent>
              <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
                <FieldSkeleton label="4.5rem" />
                <FieldSkeleton label="7rem" hasNote />
              </div>
            </CardContent>
          </Card>

          <Card className="pt-5">
            <CardHeader>
              <SkeletonLines className="type-title" widths={['9rem']} />
              <SkeletonLines className="text-sm" widths={['19rem']} />
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <FieldSkeleton label="6.5rem" />
              <div className="grid gap-5 md:grid-cols-2 md:gap-4">
                <FieldSkeleton label="2rem" />
                <FieldSkeleton label="7.5rem" />
              </div>
              <FieldSkeleton label="7.5rem" inputClassName="h-28" />
            </CardContent>
            <CardFooter className="mt-1">
              <Skeleton className="ml-auto h-(--control-md) w-full rounded-lg sm:w-36" />
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}

function FieldSkeleton({ label = '6rem', hasNote = false, inputClassName = 'h-(--control-field)' }) {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonLines className="text-sm leading-snug" widths={[label]} />
      <Skeleton className={`w-full rounded-lg ${inputClassName}`} />
      {hasNote ? <SkeletonLines className="text-sm" widths={['95%', '30%']} /> : null}
    </div>
  );
}
