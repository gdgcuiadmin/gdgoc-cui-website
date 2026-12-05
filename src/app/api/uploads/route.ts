import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";

import { isUploadTarget, MAX_UPLOAD_BYTES, UPLOAD_TARGETS, uploadProblem } from "@/lib/uploads";
import { AuthError, requireRole } from "@/server/session";
import { blobEnabled, storeImage } from "@/server/storage";

// Admin image uploads.
// With Vercel Blob, the browser asks here for a short-lived token and sends the file straight to Blob,
// so large photos never pass through a function (Vercel caps request bodies at 4.5 MB).
// Without a Blob token (local development), the browser posts the file here and it's written to disk.

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

export async function POST(request: Request) {
  try {
    if (blobEnabled()) {
      const body = (await request.json()) as HandleUploadBody;
      const result = await handleUpload({
        token: process.env.BLOB_READ_WRITE_TOKEN,
        body,
        request,
        onBeforeGenerateToken: async (pathname, clientPayload) => {
          await requireRole("editor");
          if (
            !isUploadTarget(clientPayload) ||
            !pathname.startsWith(`${UPLOAD_TARGETS[clientPayload].folder}/`)
          ) {
            throw new Error("Unknown upload target.");
          }
          return {
            allowedContentTypes: [...UPLOAD_TARGETS[clientPayload].types],
            maximumSizeInBytes: MAX_UPLOAD_BYTES,
            addRandomSuffix: true,
          };
        },
      });
      return NextResponse.json(result);
    }

    await requireRole("editor");
    const form = await request.formData();
    const target = form.get("target");
    const file = form.get("file");
    if (!isUploadTarget(target) || !(file instanceof File))
      return fail("Send one image and its target.");
    const problem = uploadProblem(target, file.type, file.size);
    if (problem) return fail(problem);
    return NextResponse.json({ url: await storeImage(file, target) });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.message, 403);
    return fail(error instanceof Error ? error.message : "The upload failed.", 500);
  }
}
