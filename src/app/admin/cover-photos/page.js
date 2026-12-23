import { Suspense } from 'react';
import AdminCoverPhotos, { AdminCoverPhotosSkeleton } from '@/features/home/components/admin/AdminCoverPhotos';

export default function AdminCoverPhotosPage() {
  return (
    <Suspense fallback={<AdminCoverPhotosSkeleton />}>
      <AdminCoverPhotos />
    </Suspense>
  );
}
