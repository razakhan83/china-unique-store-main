import { Suspense } from 'react';
import { Geist_Mono } from 'next/font/google';
import './admin.css';
import { AdminShell, AdminShellSkeleton } from '@/components/admin/AdminShell';

// Geist Mono: admin-only font for code, tables, JSON display
// Excluded from root layout to avoid loading on store pages
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'swap',
  preload: false, // Only load when admin pages are visited
});

export default function AdminLayout({ children }) {
  return (
    <div className={geistMono.variable} suppressHydrationWarning>
      <Suspense fallback={<AdminShellSkeleton />}>
        <AdminShell>{children}</AdminShell>
      </Suspense>
    </div>
  );
}
