import "server-only";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { isStoredImage } from "./uploads";
import { localUploadFile } from "@/server/storage";

async function readStoredImage(src: string): Promise<Buffer> {
  const localFile = localUploadFile(src);
  if (localFile) return readFile(localFile);
  const response = await fetch(src, { cache: "force-cache" });
  if (!response.ok) throw new Error(`fetch failed (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}

// A tiny copy as a data URL, for next/image's blur-up placeholder. Undefined if the image can't be read.
export async function blurPlaceholder(src: string): Promise<string | undefined> {
  if (!isStoredImage(src)) return undefined;
  try {
    const tiny = await sharp(await readStoredImage(src)).resize(16).jpeg({ quality: 40 }).toBuffer();
    return `data:image/jpeg;base64,${tiny.toString("base64")}`;
  } catch {
    return undefined;
  }
}
