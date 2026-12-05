// Upload rules shared by the admin (browser), the server and the scripts.

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export const UPLOAD_TARGETS = {
  events: { folder: "events", types: PHOTO_TYPES },
  team: { folder: "team", types: PHOTO_TYPES },
  gallery: { folder: "gallery", types: PHOTO_TYPES },
  // The certificate PDF is drawn on the template in the browser with pdf-lib, which only reads PNG and JPEG.
  certificates: { folder: "certificates", types: ["image/png", "image/jpeg"] },
} as const satisfies Record<string, { folder: string; types: readonly string[] }>;

export type UploadTarget = keyof typeof UPLOAD_TARGETS;

export const isUploadTarget = (value: unknown): value is UploadTarget =>
  typeof value === "string" && Object.hasOwn(UPLOAD_TARGETS, value);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** Without a Blob token, uploads are written to a local folder and served from this path (development only). */
export const LOCAL_UPLOAD_PATH = "/uploads/";

const BLOB_URL = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//;

/** True for images this site stored itself: in Vercel Blob, or in the local uploads folder. */
export const isStoredImage = (src: string) =>
  BLOB_URL.test(src) || src.startsWith(LOCAL_UPLOAD_PATH);

export function uploadProblem(target: UploadTarget, type: string, size: number): string | null {
  if (!(UPLOAD_TARGETS[target].types as readonly string[]).includes(type)) {
    return target === "certificates"
      ? "Use a PNG or JPEG image for the template."
      : "Use a JPEG, PNG, WebP or AVIF image.";
  }
  if (size > MAX_UPLOAD_BYTES) return "That image is over 10 MB. Use a smaller one.";
  return null;
}
