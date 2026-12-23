import { Suspense } from 'react';
import { AdminFeedback, AdminFeedbackSkeleton } from '@/features/feedback/components/admin/AdminFeedback';

export const metadata = {
  title: 'Website Feedback & Suggestions | Admin',
};

export default function AdminFeedbackPage() {
  return (
    <Suspense fallback={<AdminFeedbackSkeleton />}>
      <AdminFeedback />
    </Suspense>
  );
}
