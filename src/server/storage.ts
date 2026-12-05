// Where uploaded images live. Server code and scripts only.
//
// With BLOB_READ_WRITE_TOKEN set (Vercel sets it when a Blob store is connected), files go to Vercel Blob.
// Without it, they're written to .uploads (gitignored) and served by app/uploads/[...path],
// so the admin and the import work locally with no keys at all. Vercel's file system is read-only,
// so there the token is required.
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { put } from "@vercel/blob";

import {
  EXTENSIONS,
  LOCAL_UPLOAD_PATH,
  UPLOAD_TARGETS,
  uploadProblem,
  type UploadTarget,
} from "@/lib/uploads";

export const LOCAL_UPLOAD_DIR = path.join(process.cwd(), ".uploads");

export const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const localStorageAllowed = () => !process.env.VERCEL;

/** Stores one image and returns the URL to save: a Blob URL, or a local /uploads/ path. */
export async function storeImage(file: Blob, target: UploadTarget): Promise<string> {
  const problem = uploadProblem(target, file.type, file.size);
  if (problem) throw new Error(problem);
  const pathname = `${UPLOAD_TARGETS[target].folder}/${randomUUID()}.${EXTENSIONS[file.type]}`;

  if (blobEnabled()) {
    // The token is passed on purpose: without it the SDK prefers a Vercel OIDC token when it can find one
    // (e.g. after `vercel link`), which fails for environments the store doesn't allow.
    const blob = await put(pathname, file, {
      access: "public",
      contentType: file.type,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  }
  if (!localStorageAllowed())
    throw new Error(
      "Uploads need a Vercel Blob store. Connect one to the project to set BLOB_READ_WRITE_TOKEN.",
    );
  const filePath = path.join(LOCAL_UPLOAD_DIR, pathname);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, Buffer.from(await file.arrayBuffer()));
  return `${LOCAL_UPLOAD_PATH}${pathname}`;
}

/** The file behind a local /uploads/ path, or null if the path tries to leave the uploads folder. */
export function localUploadFile(src: string): string | null {
  if (!src.startsWith(LOCAL_UPLOAD_PATH)) return null;
  const filePath = path.resolve(
    LOCAL_UPLOAD_DIR,
    decodeURIComponent(src.slice(LOCAL_UPLOAD_PATH.length).split("?")[0] ?? ""),
  );
  return filePath.startsWith(LOCAL_UPLOAD_DIR + path.sep) ? filePath : null;
}
