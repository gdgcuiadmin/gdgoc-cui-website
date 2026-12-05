"use server";

import { z } from "zod";

import { findCertificate, type CertificateMatch } from "@/lib/certificates";

const lookupSchema = z.object({
  certificateId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
  email: z.email().max(254),
});

export type LookupResult =
  | { kind: "found"; match: CertificateMatch }
  | { kind: "missing" }
  | { kind: "invalid" };

export async function lookupCertificate(input: unknown): Promise<LookupResult> {
  const parsed = lookupSchema.safeParse(input);
  if (!parsed.success) return { kind: "invalid" };
  const match = await findCertificate(parsed.data.certificateId, parsed.data.email);
  return match ? { kind: "found", match } : { kind: "missing" };
}
