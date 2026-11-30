const UPLOAD_SEGMENT = "/image/upload/";

// Asks Cloudinary for a resized, auto-format copy so phones don't download full-size uploads.
export function sizedImage(url: string, widthPx: number): string {
  if (!url.includes("res.cloudinary.com") || !url.includes(UPLOAD_SEGMENT)) return url;
  return url.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}w_${widthPx},c_limit,f_auto,q_auto/`);
}

export function imageSrcSet(url: string, widthsPx: readonly number[]): string | undefined {
  if (!url.includes("res.cloudinary.com")) return undefined;
  return widthsPx.map((w) => `${sizedImage(url, w)} ${w}w`).join(", ");
}
