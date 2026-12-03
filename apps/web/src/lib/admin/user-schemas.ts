import { z } from "zod";

export const staffRoleSchema = z.enum(["admin", "editor"]);

export const allowlistEntrySchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email.")),
  role: staffRoleSchema,
});

export type AllowlistEntryInput = z.input<typeof allowlistEntrySchema>;
