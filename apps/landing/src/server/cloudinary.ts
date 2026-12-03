// Cloudinary signing. Server code and scripts only; the API secret must never reach the browser.
import { createHash } from "node:crypto";

export const UPLOAD_TARGETS = {
  events: { folder: "gdgoc/events", formats: "jpg,jpeg,png,webp,avif" },
  team: { folder: "gdgoc/team", formats: "jpg,jpeg,png,webp,avif" },
  gallery: { folder: "gdgoc/gallery", formats: "jpg,jpeg,png,webp,avif" },
  // The certificate PDF is drawn on the template in the browser with pdf-lib, which only reads PNG and JPEG.
  certificates: { folder: "gdgoc/certificates", formats: "jpg,jpeg,png" },
} as const;

export type UploadTarget = keyof typeof UPLOAD_TARGETS;

export function cloudinaryConfig() {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = process.env;
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

// https://cloudinary.com/documentation/authentication_signatures
export function signParams(params: Record<string, string | number>, apiSecret: string) {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1").update(payload + apiSecret).digest("hex");
}

export interface SignedUpload {
  url: string;
  fields: Record<string, string>;
}

/** Fields for one browser upload straight to Cloudinary, valid for about an hour. */
export function signUploadFor(target: UploadTarget): SignedUpload | null {
  const config = cloudinaryConfig();
  if (!config) return null;
  const { folder, formats } = UPLOAD_TARGETS[target];
  const params = { allowed_formats: formats, folder, timestamp: Math.floor(Date.now() / 1000) };
  return {
    url: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
    fields: {
      allowed_formats: params.allowed_formats,
      folder: params.folder,
      timestamp: String(params.timestamp),
      api_key: config.apiKey,
      signature: signParams(params, config.apiSecret),
    },
  };
}

/** Server-side upload (used by the Firestore import). Returns the secure_url. */
export async function uploadImage(file: Blob, target: UploadTarget, fileName = "upload"): Promise<string> {
  const signed = signUploadFor(target);
  if (!signed) throw new Error("Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to upload images.");
  const body = new FormData();
  for (const [key, value] of Object.entries(signed.fields)) body.append(key, value);
  body.append("file", file, fileName);
  const response = await fetch(signed.url, { method: "POST", body });
  const json = (await response.json()) as { secure_url?: string; error?: { message?: string } };
  if (!response.ok || !json.secure_url) throw new Error(json.error?.message ?? `Cloudinary upload failed (${response.status})`);
  return json.secure_url;
}
