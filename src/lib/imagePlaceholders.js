import { optimizeCloudinaryUrl } from '@/lib/cloudinaryImage';

const FALLBACK_BLUR_DATA_URL =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgdmlld0JveD0iMCAwIDQwIDQwIj48cmVjdCB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIGZpbGw9InRyYW5zcGFyZW50Ii8+PC9zdmc+";

// A blur placeholder is tiny. Anything larger is not a placeholder and is refused.
const MAX_DATA_URL_LENGTH = 20_000;
const MAX_REMOTE_BYTES = 50_000;
const DATA_IMAGE_PATTERN = /^data:image\/(?:png|jpe?g|webp|avif|gif);base64,[A-Za-z0-9+/=]+$/;

// Only images from this store's own Cloudinary account are ever fetched by the server.
// This stops the server being used to fetch arbitrary or internal URLs (SSRF).
export function isAllowedCloudinaryImageUrl(value) {
  let parsed;
  try {
    parsed = new URL(String(value || '').trim());
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:' || parsed.hostname !== 'res.cloudinary.com') return false;
  if (parsed.username || parsed.password || (parsed.port && parsed.port !== '443')) return false;
  if (!parsed.pathname.includes('/image/upload/')) return false;

  const cloudName = String(process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  if (cloudName && !parsed.pathname.startsWith(`/${cloudName}/`)) return false;

  return true;
}

export { FALLBACK_BLUR_DATA_URL };

// Returns the data URL only when it is a small, real image. Returns '' otherwise,
// so callers fall back to generating a tiny placeholder from the Cloudinary URL
// instead of storing a full-size image as the "blur" value.
export async function generateBlurDataURLFromDataUrl(dataUrl) {
  const value = String(dataUrl || '').trim();
  if (!value || value.length > MAX_DATA_URL_LENGTH || !DATA_IMAGE_PATTERN.test(value)) {
    return '';
  }
  return value;
}

export async function generateBlurDataURLFromRemoteUrl(url) {
  const source = String(url || '').trim();
  if (!source || !isAllowedCloudinaryImageUrl(source)) return FALLBACK_BLUR_DATA_URL;

  try {
    // Ask Cloudinary for a 20x20 low-quality version so the download stays tiny.
    const optimizedUrl = optimizeCloudinaryUrl(source, {
      width: 20,
      height: 20,
      crop: 'pad',
      background: 'rgb:f4f4f5',
      quality: 30,
      format: 'jpg',
    });

    if (!isAllowedCloudinaryImageUrl(optimizedUrl)) return FALLBACK_BLUR_DATA_URL;

    const response = await fetch(optimizedUrl, { cache: 'no-store', redirect: 'error' });
    if (!response.ok) return FALLBACK_BLUR_DATA_URL;

    const contentType = String(response.headers.get('content-type') || '').split(';')[0].trim();
    if (!contentType.startsWith('image/')) return FALLBACK_BLUR_DATA_URL;

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > MAX_REMOTE_BYTES) return FALLBACK_BLUR_DATA_URL;

    return `data:${contentType};base64,${buffer.toString('base64')}`;
  } catch (error) {
    console.warn('[Blur Generator] Failed to generate placeholder for remote URL, using fallback:', error.message);
    return FALLBACK_BLUR_DATA_URL;
  }
}
