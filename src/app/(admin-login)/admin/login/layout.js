import '@/app/admin/admin.css';
import { AdminLoginShell } from '@/components/admin/AdminShell';

// Outside src/app/admin, so the login page does not wait for a session or show the admin frame while loading.
export default function AdminLoginLayout({ children }) {
  return <AdminLoginShell>{children}</AdminLoginShell>;
}
