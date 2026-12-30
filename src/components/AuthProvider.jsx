'use client';

import { startTransition, useEffect, useState } from 'react';
import { SessionContext, SessionProvider, useSession } from 'next-auth/react';

const LOADING_SESSION = { data: undefined, status: 'loading', update: async () => null };
const UNAUTHENTICATED_SESSION = { data: null, status: 'unauthenticated', update: async () => null };
const AUTH_CHECK_PATHS = ['/admin', '/auth', '/orders', '/settings'];

function shouldProbeSession() {
  if (typeof document === 'undefined') return false;
  if (document.cookie.includes('cu_auth_hint=1')) return true;
  const pathname = window.location.pathname || '';
  return AUTH_CHECK_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function SessionRelay({ onChange }) {
  const session = useSession();

  useEffect(() => {
    startTransition(() => onChange(session));
  }, [onChange, session]);

  return null;
}

/**
 * next-auth's provider answers with an urgent update shortly after the page loads. Around the
 * whole app, that would force React to hydrate everything at once and freeze the page for a
 * moment. So it runs beside the app and its answer is passed on as a background update.
 * Anonymous storefront visitors without the cu_auth_hint cookie skip /api/auth/session altogether.
 */
export default function AuthProvider({ children }) {
  const [probe, setProbe] = useState(false);
  const [session, setSession] = useState(LOADING_SESSION);

  useEffect(() => {
    if (shouldProbeSession()) {
      startTransition(() => setProbe(true));
    } else {
      startTransition(() => setSession(UNAUTHENTICATED_SESSION));
    }
  }, []);

  return (
    <>
      {probe ? (
        <SessionProvider refetchOnWindowFocus={false} refetchWhenOffline={false}>
          <SessionRelay onChange={setSession} />
        </SessionProvider>
      ) : null}
      <SessionContext.Provider value={session}>{children}</SessionContext.Provider>
    </>
  );
}
