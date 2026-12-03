"use server";

import { runAction } from "../action-utils";
import { blobEnabled } from "../storage";

/** Tells the admin whether to upload straight to Vercel Blob or through /api/uploads to local disk. */
export async function uploadMode() {
  return runAction<"blob" | "local">("editor", async () => (blobEnabled() ? "blob" : "local"));
}
