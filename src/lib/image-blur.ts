import "server-only";
import { readFile } from "node:fs/promises";

import { unstable_cache } from "next/cache";
import sharp from "sharp";

import { localUploadFile } from "@/server/storage";

import { isStoredImage } from "./uploads";

async function readStoredImage(src: string): Promise<Buffer> {
  const localFile = localUploadFile(src);
  if (localFile) return readFile(localFile);
  const response = await fetch(src, { cache: "force-cache" });
  if (!response.ok) throw new Error(`fetch failed (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

async function buildBlurPlaceholder(src: string): Promise<string> {
  const tiny = await sharp(await readStoredImage(src))
    .resize(16)
    .jpeg({ quality: 40 })
    .toBuffer();
  return `data:image/jpeg;base64,${tiny.toString("base64")}`;
}

// Every upload gets a new random name, so a stored image never changes and its placeholder can be kept.
// The cache holds the few hundred bytes of the result, so regenerating a page doesn't download and resize
// the original again (the fetch cache above skips files over 2 MB). A failure throws, so it isn't kept.
const cachedBlurPlaceholder = unstable_cache(buildBlurPlaceholder, ["blur-placeholder"], {
  revalidate: false,
});

// A tiny copy as a data URL, for next/image's blur-up placeholder. Undefined if the image can't be read.
export async function blurPlaceholder(src: string): Promise<string | undefined> {
  if (!isStoredImage(src)) return undefined;
  try {
    return await cachedBlurPlaceholder(src);
  } catch {
    return undefined;
  }
}
