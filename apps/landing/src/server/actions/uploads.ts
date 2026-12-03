"use server";

import { z } from "zod";
import { parse, runAction } from "../action-utils";
import { signUploadFor, UPLOAD_TARGETS, type SignedUpload, type UploadTarget } from "../cloudinary";
import { ActionError } from "../action-utils";

const targetSchema = z.enum(Object.keys(UPLOAD_TARGETS) as [UploadTarget, ...UploadTarget[]]);

export async function signUpload(target: UploadTarget) {
  return runAction<SignedUpload>("editor", async () => {
    const signed = signUploadFor(parse(targetSchema, target));
    if (!signed) throw new ActionError("Image uploads aren't set up here (Cloudinary keys are missing). Paste an image link instead.");
    return signed;
  });
}
