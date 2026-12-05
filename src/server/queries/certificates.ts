import "server-only";
import { and, asc, count, desc, eq, isNull } from "drizzle-orm";

import { db } from "../db/client";
import { certificateAttendees, eventCertificates, events } from "../db/schema";

export const listCertificates = () =>
  db
    .select({
      id: eventCertificates.id,
      eventId: events.id,
      eventTitle: events.title,
      eventDate: events.date,
      templateUrl: eventCertificates.templateUrl,
      createdAt: eventCertificates.createdAt,
      attendees: count(certificateAttendees.id),
    })
    .from(eventCertificates)
    .innerJoin(events, eq(events.id, eventCertificates.eventId))
    .leftJoin(certificateAttendees, eq(certificateAttendees.certificateId, eventCertificates.id))
    .groupBy(eventCertificates.id, events.id)
    .orderBy(desc(events.date));

// Completed events that don't have a certificate yet.
export const listCertificateCandidates = () =>
  db
    .select({ id: events.id, title: events.title, date: events.date })
    .from(events)
    .leftJoin(eventCertificates, eq(eventCertificates.eventId, events.id))
    .where(and(eq(events.status, "completed"), isNull(eventCertificates.id)))
    .orderBy(desc(events.date));

export async function getCertificate(id: string) {
  const [certificate] = await db
    .select({
      id: eventCertificates.id,
      eventTitle: events.title,
      eventDate: events.date,
      templateUrl: eventCertificates.templateUrl,
    })
    .from(eventCertificates)
    .innerJoin(events, eq(events.id, eventCertificates.eventId))
    .where(eq(eventCertificates.id, id))
    .limit(1);
  if (!certificate) return null;
  const attendees = await db
    .select({
      id: certificateAttendees.id,
      name: certificateAttendees.name,
      email: certificateAttendees.email,
    })
    .from(certificateAttendees)
    .where(eq(certificateAttendees.certificateId, id))
    .orderBy(asc(certificateAttendees.name));
  return { ...certificate, attendees };
}

// Certificates with their attendees, for a campaign that emails everyone their certificate.
export async function listCertificatesWithAttendees() {
  const certificates = await db.query.eventCertificates.findMany({
    columns: { id: true },
    with: {
      event: { columns: { title: true, date: true } },
      attendees: { columns: { name: true, email: true }, orderBy: { name: "asc" } },
    },
  });
  return certificates
    .map(({ id, event, attendees }) => ({
      id,
      eventTitle: event.title,
      eventDate: event.date,
      attendees,
    }))
    .sort((a, b) => b.eventDate.localeCompare(a.eventDate));
}

export type CertificateRow = Awaited<ReturnType<typeof listCertificates>>[number];
export type CertificateCandidate = Awaited<ReturnType<typeof listCertificateCandidates>>[number];
export type CertificateWithAttendees = Awaited<
  ReturnType<typeof listCertificatesWithAttendees>
>[number];
export type CertificateDetail = NonNullable<Awaited<ReturnType<typeof getCertificate>>>;
