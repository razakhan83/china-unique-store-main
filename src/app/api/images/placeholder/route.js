import { NextResponse } from "next/server";

import { requireApiAdmin } from "@/features/user/user-guards";
import {
  generateBlurDataURLFromDataUrl,
  generateBlurDataURLFromRemoteUrl,
  isAllowedCloudinaryImageUrl,
  FALLBACK_BLUR_DATA_URL,
} from "@/lib/imagePlaceholders";

// Admin-only: builds a blur placeholder for an image already uploaded to this
// store's Cloudinary account. Any other URL is rejected.
export async function POST(req) {
  const { error: authError } = await requireApiAdmin({ permission: 'editProducts' });
  if (authError) return authError;

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request body." }, { status: 400 });
  }

  const imageUrl = typeof body?.imageUrl === "string" ? body.imageUrl.trim() : "";
  const dataUrl = typeof body?.dataUrl === "string" ? body.dataUrl.trim() : "";

  if (!imageUrl && !dataUrl) {
    return NextResponse.json(
      { success: false, error: "Image data URL or image URL is required." },
      { status: 400 },
    );
  }

  if (imageUrl && !isAllowedCloudinaryImageUrl(imageUrl)) {
    return NextResponse.json(
      { success: false, error: "Only images uploaded to this store's Cloudinary account are allowed." },
      { status: 400 },
    );
  }

  try {
    const blurDataURL = imageUrl
      ? await generateBlurDataURLFromRemoteUrl(imageUrl)
      : (await generateBlurDataURLFromDataUrl(dataUrl)) || FALLBACK_BLUR_DATA_URL;

    return NextResponse.json({ success: true, blurDataURL });
  } catch (error) {
    console.error("[images/placeholder] Failed to generate placeholder:", error);
    return NextResponse.json({ success: false, error: "Failed to generate placeholder." }, { status: 500 });
  }
}
