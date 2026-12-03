import { z } from "zod";
import { uuid } from "./fields";

export const MAX_ATTENDEES = 5000;

const attendee = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().toLowerCase().pipe(z.email()),
});

export const attendeesSchema = z
  .array(attendee)
  .min(1, "Import at least one attendee.")
  .max(MAX_ATTENDEES, `At most ${MAX_ATTENDEES} attendees per import.`);

// pdf-lib fetches the template in the browser, and Cloudinary serves it with the CORS headers that needs.
export const templateUrl = z
  .string()
  .trim()
  .min(1, "Upload the certificate template.")
  .refine((v) => v.startsWith("https://res.cloudinary.com/"), "Upload the template here so it's hosted on Cloudinary.");

export const certificateFormSchema = z.object({
  eventId: z.string().min(1, "Pick the event.").pipe(uuid),
  templateUrl,
  attendees: attendeesSchema,
});

export type CertificateFormInput = z.input<typeof certificateFormSchema>;
