"use server";

import { and, eq, inArray } from "drizzle-orm";

import {
  attendeesSchema,
  certificateFormSchema,
  templateUrl,
} from "@/lib/admin/certificate-schemas";
import { uuid } from "@/lib/admin/fields";

import { ActionError, parse, revalidatePublic, runAction } from "../action-utils";
import { db, type Db } from "../db/client";
import { campaigns, certificateAttendees, eventCertificates, events } from "../db/schema";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Attendee = { name: string; email: string };

const CHUNK = 500;

// Same email twice in one file: the first row wins. Existing attendees are left as they are.
async function insertAttendees(tx: Tx, certificateId: string, attendees: Attendee[]) {
  const byEmail = new Map<string, Attendee>();
  for (const a of attendees) if (!byEmail.has(a.email)) byEmail.set(a.email, a);
  const unique = [...byEmail.values()];
  let added = 0;
  for (let i = 0; i < unique.length; i += CHUNK) {
    const rows = await tx
      .insert(certificateAttendees)
      .values(
        unique.slice(i, i + CHUNK).map((a) => ({ certificateId, name: a.name, email: a.email })),
      )
      .onConflictDoNothing()
      .returning({ id: certificateAttendees.id });
    added += rows.length;
  }
  return added;
}

export async function createCertificate(input: unknown) {
  return runAction("editor", async () => {
    const values = parse(certificateFormSchema, input);
    const row = await db.transaction(async (tx) => {
      const [event] = await tx
        .select({ status: events.status })
        .from(events)
        .where(eq(events.id, values.eventId))
        .limit(1);
      if (!event) throw new ActionError("That event no longer exists.");
      if (event.status !== "completed")
        throw new ActionError("Certificates can only be added to completed events.");
      const [created] = await tx
        .insert(eventCertificates)
        .values({ eventId: values.eventId, templateUrl: values.templateUrl })
        .onConflictDoNothing({ target: eventCertificates.eventId })
        .returning({ id: eventCertificates.id });
      if (!created) throw new ActionError("This event already has a certificate.");
      const added = await insertAttendees(tx, created.id, values.attendees);
      return { id: created.id, added };
    });
    revalidatePublic("/certificates");
    return row;
  });
}

export async function addAttendees(certificateId: string, input: unknown) {
  return runAction("editor", async () => {
    const id = parse(uuid, certificateId);
    const attendees = parse(attendeesSchema, input);
    const added = await db.transaction(async (tx) => {
      const [certificate] = await tx
        .select({ id: eventCertificates.id })
        .from(eventCertificates)
        .where(eq(eventCertificates.id, id))
        .limit(1);
      if (!certificate) throw new ActionError("That certificate no longer exists.");
      return insertAttendees(tx, id, attendees);
    });
    return { added, skipped: attendees.length - added };
  });
}

export async function removeAttendees(certificateId: string, attendeeIds: string[]) {
  return runAction("editor", async () => {
    const id = parse(uuid, certificateId);
    const ids = parse(uuid.array().min(1).max(5000), attendeeIds);
    await db
      .delete(certificateAttendees)
      .where(
        and(eq(certificateAttendees.certificateId, id), inArray(certificateAttendees.id, ids)),
      );
    return undefined;
  });
}

export async function replaceTemplate(certificateId: string, url: string) {
  return runAction("editor", async () => {
    const [row] = await db
      .update(eventCertificates)
      .set({ templateUrl: parse(templateUrl, url) })
      .where(eq(eventCertificates.id, parse(uuid, certificateId)))
      .returning({ id: eventCertificates.id });
    if (!row) throw new ActionError("That certificate no longer exists.");
    return undefined;
  });
}

export async function deleteCertificate(certificateId: string) {
  return runAction("editor", async () => {
    const id = parse(uuid, certificateId);
    // The database refuses too; this names the campaign so the person knows what to do.
    const [campaign] = await db
      .select({ name: campaigns.name })
      .from(campaigns)
      .where(eq(campaigns.certificateId, id))
      .limit(1);
    if (campaign)
      throw new ActionError(
        `The campaign “${campaign.name}” emails this certificate. Delete that campaign first.`,
      );
    const [row] = await db
      .delete(eventCertificates)
      .where(eq(eventCertificates.id, id))
      .returning({ id: eventCertificates.id });
    if (!row) throw new ActionError("That certificate no longer exists.");
    revalidatePublic("/certificates");
    return undefined;
  });
}
