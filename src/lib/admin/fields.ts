import { z } from "zod";

import { isStoredImage } from "../uploads";

// Zod pieces for admin forms. Inputs are what the form holds (strings), outputs are what the database stores.

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const optionalUrl = z
  .string()
  .trim()
  .max(2000)
  .refine(
    (v) => v === "" || /^https?:\/\/\S+$/i.test(v),
    "Use a full link that starts with https://",
  )
  .transform((v) => v || null);

export const requiredUrl = z
  .string()
  .trim()
  .min(1, "Add a link.")
  .max(2000)
  .refine((v) => /^https?:\/\/\S+$/i.test(v), "Use a full link that starts with https://");

// An uploaded image (Vercel Blob, or /uploads/ locally) or a pasted https link.
const isImageSrc = (v: string) => isStoredImage(v) || /^https?:\/\/\S+$/.test(v);
const IMAGE_MESSAGE = "Upload an image, or paste a full link that starts with https://";

export const optionalImage = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || isImageSrc(v), IMAGE_MESSAGE)
  .transform((v) => v || null);

export const requiredImage = z
  .string()
  .trim()
  .min(1, "Add an image.")
  .max(2000)
  .refine(isImageSrc, IMAGE_MESSAGE);

export const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email.")
  .transform((v) => v || null);

export const orderIndex = z
  .number({ error: "Enter a number." })
  .int("Use a whole number.")
  .min(0)
  .max(10_000);

export const uuid = z.uuid();
