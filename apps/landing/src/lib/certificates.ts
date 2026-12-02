import "server-only";
import { z } from "zod";
import { getAdminDb } from "./firebase-admin";

const COLLECTION = "event_certificates";

const certificateSchema = z.object({
  event_title: z.string().trim().min(1),
  template_base64: z.string().min(1),
  attendees: z.array(z.object({ name: z.string().trim().min(1), email: z.string().trim() })).catch([]),
});

export interface CertificateEvent {
  id: string;
  eventTitle: string;
}

export interface CertificateMatch {
  name: string;
  eventTitle: string;
  templateBase64: string;
}

export async function listCertificateEvents(): Promise<CertificateEvent[]> {
  // Only the title field is fetched, so attendee lists and templates stay in Firestore.
  const snapshot = await getAdminDb().collection(COLLECTION).select("event_title").get();
  return snapshot.docs
    .flatMap((d) => {
      const title = z.string().trim().min(1).safeParse(d.get("event_title"));
      return title.success ? [{ id: d.id, eventTitle: title.data }] : [];
    })
    .sort((a, b) => a.eventTitle.localeCompare(b.eventTitle));
}

// Only the matching attendee's name leaves the server, never the attendee list.
export async function findCertificate(certificateId: string, email: string): Promise<CertificateMatch | null> {
  const snapshot = await getAdminDb().collection(COLLECTION).doc(certificateId).get();
  if (!snapshot.exists) return null;
  const parsed = certificateSchema.safeParse(snapshot.data());
  if (!parsed.success) return null;
  const wanted = email.trim().toLowerCase();
  const attendee = parsed.data.attendees.find((a) => a.email.toLowerCase() === wanted);
  return attendee ? { name: attendee.name, eventTitle: parsed.data.event_title, templateBase64: parsed.data.template_base64 } : null;
}
