import { ROLE_PRESETS } from '@/features/user/user-staff-roles';

// Staff permissions. The owner (ADMIN_EMAIL / ADMIN_EMAILS) and admin emails that are not
// listed as staff have every permission. A listed staff member only has their own.
export const ALL_PERMISSIONS = 'all';

export function resolveStaffPermissions(member) {
  if (!member) return ALL_PERMISSIONS;
  if (String(member.status || 'Active') !== 'Active') return null;
  const stored = member.permissions && !Array.isArray(member.permissions) ? member.permissions : null;
  const source = stored && Object.keys(stored).length > 0 ? stored : ROLE_PRESETS[member.role] || {};
  return Object.keys(source).filter((key) => source[key] === true);
}

export function hasPermission(session, permission) {
  const user = session?.user;
  if (!user?.isAdmin || user.isDemo) return false;
  if (!permission) return true;
  const granted = user.permissions;
  return granted === ALL_PERMISSIONS || (Array.isArray(granted) && granted.includes(permission));
}
