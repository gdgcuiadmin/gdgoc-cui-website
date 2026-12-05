import { z } from "zod";

// Shared by the contact form (instant feedback) and the server action (the real check).
export const contactSchema = z.object({
  name: z.string().trim().min(2, "Tell us your name.").max(100, "Keep your name under 100 characters."),
  email: z.email("That email doesn't look right. Check it and try again."),
  subject: z
    .string()
    .trim()
    .min(3, "Add a short subject so we know what it's about.")
    .max(200, "Keep the subject under 200 characters."),
  message: z
    .string()
    .trim()
    .min(10, "Write a little more, at least a sentence.")
    .max(5000, "Keep the message under 5,000 characters."),
});

export type ContactValues = z.infer<typeof contactSchema>;
