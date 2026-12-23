import { Skeleton } from '@/components/ui/skeleton';
import CoverPhotosClient from '@/features/home/components/admin/CoverPhotosClient';
import { getAdminCoverPhotos } from '@/features/home/home-queries';
import { requireAdmin } from '@/features/user/user-guards';

export default async function AdminCoverPhotos() {
  await requireAdmin({ permission: 'viewProducts' });
  const coverPhotos = await getAdminCoverPhotos();

  return <CoverPhotosClient initialSlides={coverPhotos} />;
}

function PageIntroSkeleton({ titleWidth = 'w-56', descriptionWidth = 'w-80', action = false }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-2">
        <Skeleton className={`h-8 rounded-lg ${titleWidth}`} />
        <Skeleton className={`h-4 rounded-md ${descriptionWidth}`} />
      </div>
      {action ? <Skeleton className="h-10 w-36 rounded-xl" /> : null}
    </div>
  );
}

function FormFieldSkeleton({ tall = false }) {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-4 w-28 rounded-md" />
      <Skeleton className={`rounded-xl ${tall ? 'h-24' : 'h-11'}`} />
    </div>
  );
}

export function AdminCoverPhotosSkeleton() {
  return (
    <div className="max-w-5xl">
      <div className="flex flex-col gap-6">
        <PageIntroSkeleton titleWidth="w-44" descriptionWidth="w-[28rem]" />
        <div className="surface-card rounded-xl p-5 md:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-lg" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-5 w-44 rounded-md" />
                <Skeleton className="h-3 w-72 max-w-full rounded-md" />
              </div>
            </div>
            <Skeleton className="h-10 w-28 rounded-xl" />
          </div>
          <div className="grid gap-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="overflow-hidden rounded-2xl border border-border bg-background shadow-[0_16px_40px_rgba(0,0,0,0.08)]">
                <div className="border-b border-border bg-muted/25 px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-2">
                      <Skeleton className="h-3 w-16 rounded-md" />
                      <Skeleton className="h-4 w-40 rounded-md" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Skeleton className="size-9 rounded-lg" />
                      <Skeleton className="size-9 rounded-lg" />
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-4 p-4">
                  <FormFieldSkeleton />
                  <div className="grid gap-3 xl:grid-cols-3">
                    {Array.from({ length: 3 }).map((__, tileIndex) => (
                      <div key={tileIndex} className="rounded-2xl border border-border bg-background/70 p-3">
                        <div className="mb-3 flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <Skeleton className="size-10 rounded-xl" />
                            <div className="flex flex-col gap-2">
                              <Skeleton className="h-4 w-24 rounded-md" />
                              <Skeleton className="h-3 w-40 rounded-md" />
                            </div>
                          </div>
                          <Skeleton className="h-8 w-20 rounded-xl" />
                        </div>
                        <Skeleton className="aspect-[16/9] rounded-xl" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 flex items-center gap-4">
            <Skeleton className="h-10 w-36 rounded-xl" />
            <Skeleton className="h-4 w-52 rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}
