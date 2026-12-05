"use server";

import { and, eq, ne } from "drizzle-orm";

import {
  eventFormSchema,
  memberFormSchema,
  photoFormSchema,
  resourceFormSchema,
} from "@/lib/admin/content-schemas";
import { uuid } from "@/lib/admin/fields";

import { ActionError, parse, revalidatePublic, runAction } from "../action-utils";
import { db } from "../db/client";
import { events, galleryImages, resources, teamMembers } from "../db/schema";

const NOT_FOUND = "That item no longer exists. Reload the page.";

const one = <T>(rows: T[]): T => {
  const [row] = rows;
  if (!row) throw new ActionError(NOT_FOUND);
  return row;
};

// Events show on the home page, and their titles label certificates.
export async function saveEvent(id: string | null, input: unknown) {
  return runAction("editor", async () => {
    const values = parse(eventFormSchema, input);
    const row = id
      ? one(
          await db
            .update(events)
            .set(values)
            .where(eq(events.id, parse(uuid, id)))
            .returning({ id: events.id }),
        )
      : one(await db.insert(events).values(values).returning({ id: events.id }));
    revalidatePublic("/", "/certificates");
    return row;
  });
}

// The foreign keys do the rest: its certificate and attendees are deleted, its photos are unlinked.
export async function deleteEvent(id: string) {
  return runAction("editor", async () => {
    one(
      await db
        .delete(events)
        .where(eq(events.id, parse(uuid, id)))
        .returning({ id: events.id }),
    );
    revalidatePublic("/", "/certificates");
    return undefined;
  });
}

// Making someone the lead clears the previous lead in the same transaction (a unique index allows only one).
export async function saveMember(id: string | null, input: unknown) {
  return runAction("editor", async () => {
    const values = parse(memberFormSchema, input);
    const memberId = id ? parse(uuid, id) : null;
    const row = await db.transaction(async (tx) => {
      if (values.isLead) {
        await tx
          .update(teamMembers)
          .set({ isLead: false })
          .where(
            memberId
              ? and(eq(teamMembers.isLead, true), ne(teamMembers.id, memberId))
              : eq(teamMembers.isLead, true),
          );
      }
      return memberId
        ? one(
            await tx
              .update(teamMembers)
              .set(values)
              .where(eq(teamMembers.id, memberId))
              .returning({ id: teamMembers.id }),
          )
        : one(await tx.insert(teamMembers).values(values).returning({ id: teamMembers.id }));
    });
    revalidatePublic("/team");
    return row;
  });
}

export async function setMemberActive(id: string, active: boolean) {
  return runAction("editor", async () => {
    one(
      await db
        .update(teamMembers)
        .set({ active: Boolean(active) })
        .where(eq(teamMembers.id, parse(uuid, id)))
        .returning({ id: teamMembers.id }),
    );
    revalidatePublic("/team");
    return undefined;
  });
}

export async function deleteMember(id: string) {
  return runAction("editor", async () => {
    one(
      await db
        .delete(teamMembers)
        .where(eq(teamMembers.id, parse(uuid, id)))
        .returning({ id: teamMembers.id }),
    );
    revalidatePublic("/team");
    return undefined;
  });
}

export async function savePhoto(id: string | null, input: unknown) {
  return runAction("editor", async () => {
    const values = parse(photoFormSchema, input);
    const row = id
      ? one(
          await db
            .update(galleryImages)
            .set(values)
            .where(eq(galleryImages.id, parse(uuid, id)))
            .returning({ id: galleryImages.id }),
        )
      : one(await db.insert(galleryImages).values(values).returning({ id: galleryImages.id }));
    revalidatePublic("/");
    return row;
  });
}

export async function deletePhoto(id: string) {
  return runAction("editor", async () => {
    one(
      await db
        .delete(galleryImages)
        .where(eq(galleryImages.id, parse(uuid, id)))
        .returning({ id: galleryImages.id }),
    );
    revalidatePublic("/");
    return undefined;
  });
}

export async function saveResource(id: string | null, input: unknown) {
  return runAction("editor", async () => {
    const values = parse(resourceFormSchema, input);
    const row = id
      ? one(
          await db
            .update(resources)
            .set(values)
            .where(eq(resources.id, parse(uuid, id)))
            .returning({ id: resources.id }),
        )
      : one(await db.insert(resources).values(values).returning({ id: resources.id }));
    revalidatePublic("/");
    return row;
  });
}

export async function deleteResource(id: string) {
  return runAction("editor", async () => {
    one(
      await db
        .delete(resources)
        .where(eq(resources.id, parse(uuid, id)))
        .returning({ id: resources.id }),
    );
    revalidatePublic("/");
    return undefined;
  });
}
