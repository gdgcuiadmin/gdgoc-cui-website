import "server-only";
import { asc, desc, eq, getColumns } from "drizzle-orm";

import { db } from "../db/client";
import { events, galleryImages, resources, teamMembers } from "../db/schema";

// Reads for the admin screens. Callers must already have checked the session.

export const listEvents = () =>
  db.select().from(events).orderBy(desc(events.date), asc(events.title));

export const getEvent = async (id: string) =>
  (await db.select().from(events).where(eq(events.id, id)).limit(1))[0] ?? null;

export const listEventOptions = () =>
  db
    .select({ id: events.id, title: events.title, date: events.date, status: events.status })
    .from(events)
    .orderBy(desc(events.date));

export const listMembers = () =>
  db
    .select()
    .from(teamMembers)
    .orderBy(
      desc(teamMembers.isLead),
      desc(teamMembers.active),
      asc(teamMembers.orderIndex),
      asc(teamMembers.name),
    );

export const listPhotos = () =>
  db
    .select({ ...getColumns(galleryImages), eventTitle: events.title })
    .from(galleryImages)
    .leftJoin(events, eq(events.id, galleryImages.eventId))
    .orderBy(asc(galleryImages.orderIndex), desc(galleryImages.createdAt));

export const getPhoto = async (id: string) =>
  (await db.select().from(galleryImages).where(eq(galleryImages.id, id)).limit(1))[0] ?? null;

export const listResources = () =>
  db
    .select()
    .from(resources)
    .orderBy(asc(resources.category), asc(resources.orderIndex), asc(resources.name));

export const getResource = async (id: string) =>
  (await db.select().from(resources).where(eq(resources.id, id)).limit(1))[0] ?? null;

export const listResourceCategories = async () =>
  (
    await db
      .selectDistinct({ category: resources.category })
      .from(resources)
      .orderBy(asc(resources.category))
  ).map((r) => r.category);

export type EventRow = Awaited<ReturnType<typeof listEvents>>[number];
export type MemberRow = Awaited<ReturnType<typeof listMembers>>[number];
export type PhotoRow = Awaited<ReturnType<typeof listPhotos>>[number];
export type ResourceRow = Awaited<ReturnType<typeof listResources>>[number];
export type EventOption = Awaited<ReturnType<typeof listEventOptions>>[number];
