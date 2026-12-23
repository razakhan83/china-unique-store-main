// Replaces Next.js's built-in polyfill file (see turbopack.resolveAlias in next.config.mjs).
// Next.js supports Chrome/Edge/Firefox 111+ and Safari 16.4+. URL.canParse is the only
// feature in that file which some of those browsers lack.
if (!('canParse' in URL)) {
  URL.canParse = (url, base) => {
    try {
      return Boolean(new URL(url, base));
    } catch {
      return false;
    }
  };
}
