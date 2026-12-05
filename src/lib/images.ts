import { isStoredImage } from "./uploads";

// Resized copies through Next's image optimizer (on Vercel, Vercel's), so phones don't download full-size uploads.
// These are the only widths the optimizer accepts; next.config.ts uses the same lists.
export const DEVICE_SIZES = [640, 750, 828, 1080, 1200, 1920, 2048, 3840];
export const IMAGE_SIZES = [16, 32, 48, 64, 96, 128, 256, 384];
const WIDTHS = [...IMAGE_SIZES, ...DEVICE_SIZES].sort((a, b) => a - b);
const QUALITY = 75;

const allowedWidth = (widthPx: number) =>
  WIDTHS.find((w) => w >= widthPx) ?? WIDTHS[WIDTHS.length - 1]!;

const optimized = (url: string, width: number) =>
  `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=${QUALITY}`;

/** A copy at least `widthPx` wide. Links to images hosted elsewhere are returned unchanged. */
export function sizedImage(url: string, widthPx: number): string {
  return isStoredImage(url) ? optimized(url, allowedWidth(widthPx)) : url;
}

export function imageSrcSet(url: string, widthsPx: readonly number[]): string | undefined {
  if (!isStoredImage(url)) return undefined;
  const widths = [...new Set(widthsPx.map(allowedWidth))];
  return widths.map((w) => `${optimized(url, w)} ${w}w`).join(", ");
}
