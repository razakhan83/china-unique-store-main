'use client';

import { startTransition, useEffect, useState } from 'react';
import { SessionContext, SessionProvider, useSession } from 'next-auth/react';

const LOADING_SESSION = { data: undefined, status: 'loading', update: async () => null };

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
 */
export default function AuthProvider({ children }) {
  const [session, setSession] = useState(LOADING_SESSION);

  return (
    <>
      <SessionProvider refetchOnWindowFocus={false} refetchWhenOffline={false}>
        <SessionRelay onChange={setSession} />
      </SessionProvider>
      <SessionContext.Provider value={session}>{children}</SessionContext.Provider>
    </>
  );
}
