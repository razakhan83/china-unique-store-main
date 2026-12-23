// Only navigate to a local path. NextAuth can return an absolute URL after login.
export function callbackPath(value, fallback = '/', origin) {
  if (typeof value !== 'string' || !value || /[\\\u0000-\u001f\u007f]/.test(value)) return fallback;
  if (value.startsWith('//') || (!value.startsWith('/') && !origin)) return fallback;
  try {
    const base = origin || 'https://local.invalid';
    const url = new URL(value, base);
    if (url.origin !== base || url.username || url.password || !/^\/(?!\/)/.test(url.pathname)) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
