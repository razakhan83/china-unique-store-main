'use client';

import { useSession } from 'next-auth/react';

/** Picks between two server-rendered pieces by whether the browser already knows the shopper is signed in. */
export default function SessionSwitch({ signedIn, guest }) {
  const { status } = useSession();
  return status === 'authenticated' ? signedIn : guest;
}
