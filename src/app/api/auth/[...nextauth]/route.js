import NextAuth from "next-auth";
import { authOptions } from "@/features/user/user-auth";

const AUTH_HINT_COOKIE = "cu_auth_hint";
const AUTH_HINT_MAX_AGE = 60 * 60 * 24 * 30;
const nextAuthHandler = NextAuth(authOptions);

function hasActiveSessionCookie(headers) {
  const setCookies = typeof headers.getSetCookie === "function" ? headers.getSetCookie() : [];
  return setCookies.some(
    (entry) =>
      /(?:^|;\s*)(?:__Secure-)?next-auth\.session-token=/.test(entry) &&
      !/next-auth\.session-token=;(?:|$)/.test(entry) &&
      !/Max-Age=0/i.test(entry),
  );
}

function appendHintCookie(response, active) {
  const headers = new Headers(response.headers);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  headers.append(
    "Set-Cookie",
    active
      ? `${AUTH_HINT_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=${AUTH_HINT_MAX_AGE}${secure}`
      : `${AUTH_HINT_COOKIE}=; Path=/; SameSite=Lax; Max-Age=0${secure}`,
  );
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function wrappedHandler(req, ctx) {
  const response = await nextAuthHandler(req, ctx);
  const pathname = req?.nextUrl?.pathname || "";

  if (pathname.endsWith("/signout")) {
    return appendHintCookie(response, false);
  }

  if (pathname.includes("/callback/") && hasActiveSessionCookie(response.headers)) {
    return appendHintCookie(response, true);
  }

  if (pathname.endsWith("/session") && response.ok) {
    try {
      const data = await response.clone().json();
      const isSignedIn = Boolean(data && typeof data === "object" && Object.keys(data).length > 0 && data.user);
      const reqHasHint = (req.headers.get("cookie") || "").includes(`${AUTH_HINT_COOKIE}=1`);
      if (isSignedIn && !reqHasHint) return appendHintCookie(response, true);
      if (!isSignedIn && reqHasHint) return appendHintCookie(response, false);
    } catch {
      // Leave response untouched if body is non-JSON
    }
  }

  return response;
}

export { wrappedHandler as GET, wrappedHandler as POST };