import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/server/db/client";
import { certificateAttendees, eventCertificates, events } from "@/server/db/schema";

export interface CertificateEvent {
  id: string;
  eventTitle: string;
}

export interface CertificateMatch {
  name: string;
  eventTitle: string;
  templateUrl: string;
}

export async function listCertificateEvents(): Promise<CertificateEvent[]> {
  return db
    .select({ id: eventCertificates.id, eventTitle: events.title })
    .from(eventCertificates)
    .innerJoin(events, eq(events.id, eventCertificates.eventId))
    .orderBy(asc(events.title));
}

// Only the matching attendee's name leaves the server, never the attendee list.
export async function findCertificate(
  certificateId: string,
  email: string,
): Promise<CertificateMatch | null> {
  const id = z.uuid().safeParse(certificateId);
  if (!id.success) return null;
  const [match] = await db
    .select({
      name: certificateAttendees.name,
      eventTitle: events.title,
      templateUrl: eventCertificates.templateUrl,
    })
    .from(certificateAttendees)
    .innerJoin(eventCertificates, eq(eventCertificates.id, certificateAttendees.certificateId))
    .innerJoin(events, eq(events.id, eventCertificates.eventId))
    .where(
      and(
        eq(certificateAttendees.certificateId, id.data),
        eq(certificateAttendees.email, email.trim().toLowerCase()),
      ),
    )
    .limit(1);
  return match ?? null;
}
