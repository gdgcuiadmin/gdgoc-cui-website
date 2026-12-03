import { z } from "zod";

// Zod pieces for admin forms. Inputs are what the form holds (strings), outputs are what the database stores.

export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const optionalUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Use a full link that starts with https://")
  .transform((v) => v || null);

export const requiredUrl = z
  .string()
  .trim()
  .min(1, "Add a link.")
  .max(2000)
  .refine((v) => /^https?:\/\/\S+$/i.test(v), "Use a full link that starts with https://");

export const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email.")
  .transform((v) => v || null);

export const orderIndex = z.number({ error: "Enter a number." }).int("Use a whole number.").min(0).max(10_000);

export const uuid = z.uuid();
