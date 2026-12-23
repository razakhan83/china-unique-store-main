// @ts-nocheck
import 'server-only';

import { cache } from 'react';
import { redirect } from 'next/navigation';
import { connection, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { authOptions } from '@/features/user/user-auth';
import { hasPermission } from '@/features/user/user-permissions';

export const NO_PERMISSION_MESSAGE = 'Your staff role does not allow this action.';
export const DEMO_MODE_MESSAGE = 'Demo Mode: Actions are disabled. You have read-only access.';
export const DEMO_PII_RESTRICTED_MESSAGE = 'Demo Mode: Access to real customer data is restricted.';

export const getAdminSession = cache(async () => {
  // Without this, Next.js also starts a prerender of the page on each visit, which repeats the
  // page's database queries and is then thrown away.
  await connection();
  return getServerSession(authOptions);
});

export async function requireAdmin({ permission } = {}) {
  const session = await getAdminSession();

  if (!session || !session.user?.isAdmin || session.user?.isDemo) {
    redirect('/admin/login');
  }
  if (!hasPermission(session, permission)) {
    redirect('/admin');
  }

  return session;
}

export async function requireMutationAccess(options) {
  return requireAdmin(options);
}

/** JSON 401 for Route Handlers — never redirect (redirects become 500 in API catch blocks). */
export async function requireApiAdmin({ permission } = {}) {
  const session = await getAdminSession();

  if (!session || !session.user?.isAdmin || session.user?.isDemo) {
    return {
      session: null,
      error: NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 }),
    };
  }

  if (!hasPermission(session, permission)) {
    return {
      session: null,
      error: NextResponse.json({ success: false, error: NO_PERMISSION_MESSAGE }, { status: 403 }),
    };
  }

  return { session, error: null };
}
