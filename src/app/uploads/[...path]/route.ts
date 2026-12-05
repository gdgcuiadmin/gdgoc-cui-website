import { readFile } from "node:fs/promises";
import path from "node:path";

import { LOCAL_UPLOAD_PATH } from "@/lib/uploads";
import { localUploadFile } from "@/server/storage";

// Serves images stored in the local uploads folder (development without a Blob token).

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  const filePath = localUploadFile(LOCAL_UPLOAD_PATH + segments.join("/"));
  const type = filePath ? TYPES[path.extname(filePath)] : undefined;
  if (!filePath || !type) return new Response("Not found", { status: 404 });
  try {
    const bytes = await readFile(filePath);
    // Every upload gets a new random name, so a stored file never changes.
    return new Response(bytes, {
      headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
