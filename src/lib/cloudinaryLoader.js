/**
 * Custom Next.js image loader that delegates resizing and format negotiation directly to Cloudinary CDN.
 * Non-Cloudinary URLs (local /public assets, Google avatars, SVGs) pass through untouched at zero Vercel cost.
 */
export default function cloudinaryLoader({ src, width, quality }) {
  if (!src || typeof src !== 'string') return '';
  if (!src.startsWith('https://res.cloudinary.com/') || !src.includes('/image/upload/')) {
    return src;
  }

  try {
    const parsed = new URL(src);
    const segments = parsed.pathname.split('/');
    const uploadIndex = segments.findIndex((segment) => segment === 'upload');
    if (uploadIndex === -1) return src;

    const targetWidth = Math.max(16, Math.round(Number(width) || 640));
    const q = quality ? `q_${quality}` : 'q_auto';
    const nextSegment = segments[uploadIndex + 1] || '';

    // Replace existing width/quality/format transform segment if present, otherwise insert one.
    const isTransform = /^(?:[a-z]{1,3}_[^/]+)(?:,(?:[a-z]{1,3}_[^/]+))*$/.test(nextSegment);
    if (isTransform) {
      const parts = nextSegment
        .split(',')
        .filter((part) => !part.startsWith('w_') && !part.startsWith('q_') && !part.startsWith('f_'));
      // If original preset locked an exact square/aspect height, scale height proportionally.
      const hPart = parts.find((part) => part.startsWith('h_'));
      const wPart = nextSegment.split(',').find((part) => part.startsWith('w_'));
      if (hPart && wPart) {
        const origW = Number(wPart.slice(2));
        const origH = Number(hPart.slice(2));
        if (origW > 0 && origH > 0) {
          const idx = parts.indexOf(hPart);
          parts[idx] = `h_${Math.round((origH / origW) * targetWidth)}`;
        }
      }
      parts.push(`w_${targetWidth}`, q, 'f_auto');
      segments[uploadIndex + 1] = parts.join(',');
    } else {
      segments.splice(uploadIndex + 1, 0, `c_limit,w_${targetWidth},${q},f_auto`);
    }

    parsed.pathname = segments.join('/');
    return parsed.toString();
  } catch {
    return src;
  }
}
