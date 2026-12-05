import { z } from "zod";

import { isStoredImage } from "../uploads";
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

// Visitors' browsers fetch the template to draw the PDF, so it has to be an image this site stored.
export const templateUrl = z
  .string()
  .trim()
  .min(1, "Upload the certificate template.")
  .refine(isStoredImage, "Upload the template here instead of linking to it.");

export const certificateFormSchema = z.object({
  eventId: z.string().min(1, "Pick the event.").pipe(uuid),
  templateUrl,
  attendees: attendeesSchema,
});

export type CertificateFormInput = z.input<typeof certificateFormSchema>;
