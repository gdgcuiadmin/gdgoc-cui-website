import "server-only";
import { and, asc, desc, eq, gte, ne, not, or, lt } from "drizzle-orm";

import type { GoogleColor } from "@/components/gate/gate-shape";
import { db } from "@/server/db/client";
import { events, galleryImages, resources, teamMembers } from "@/server/db/schema";

const CAMPUS_TIME_ZONE = "Asia/Karachi";

export interface SiteEvent {
  id: string;
  title: string;
  description: string;
  date: string;
  time: string;
  location: string;
  color: GoogleColor;
  tags: string[];
  imageUrl?: string;
  registrationUrl?: string;
}

export interface Member {
  id: string;
  name: string;
  position: string;
  department: string;
  bio: string;
  imageUrl?: string;
  links: { label: string; href: string }[];
}

export interface Lead {
  name: string;
  position: string;
  paragraphs: string[];
  imageUrl?: string;
  linkedinUrl?: string;
}

export interface Photo {
  id: string;
  imageUrl: string;
  title: string;
  alt: string;
  description?: string;
  eventTitle?: string;
}

export interface Resource {
  id: string;
  name: string;
  description: string;
  url: string;
  category: string;
}

const campusToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: CAMPUS_TIME_ZONE }).format(new Date());

const eventColumns = {
  id: events.id,
  title: events.title,
  description: events.description,
  date: events.date,
  time: events.time,
  location: events.location,
  color: events.color,
  tags: events.tags,
  imageUrl: events.imageUrl,
  registrationUrl: events.registrationUrl,
};

const toSiteEvent = ({
  imageUrl,
  registrationUrl,
  ...event
}: { imageUrl: string | null; registrationUrl: string | null } & Omit<
  SiteEvent,
  "imageUrl" | "registrationUrl"
>): SiteEvent => ({
  ...event,
  imageUrl: imageUrl ?? undefined,
  registrationUrl: registrationUrl ?? undefined,
});

// An event is upcoming until its day has passed on campus; after that it counts as past even if nobody marked it completed.
export async function getEvents(): Promise<{ upcoming: SiteEvent[]; past: SiteEvent[] }> {
  const today = campusToday();
  const isUpcoming = and(eq(events.status, "upcoming"), gte(events.date, today));
  const [upcoming, past] = await Promise.all([
    db
      .select(eventColumns)
      .from(events)
      .where(isUpcoming)
      .orderBy(asc(events.date), asc(events.title)),
    db
      .select(eventColumns)
      .from(events)
      .where(
        and(
          ne(events.status, "cancelled"),
          or(not(eq(events.status, "upcoming")), lt(events.date, today)),
        ),
      )
      .orderBy(desc(events.date), asc(events.title)),
  ]);
  return { upcoming: upcoming.map(toSiteEvent), past: past.map(toSiteEvent) };
}

// Members for the core team section: active members other than the lead, who has a section of their own.
export async function getMembers(): Promise<Member[]> {
  const rows = await db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.active, true), eq(teamMembers.isLead, false)))
    .orderBy(asc(teamMembers.orderIndex), asc(teamMembers.name));
  return rows.map((m) => ({
    id: m.id,
    name: m.name,
    position: m.position,
    department: m.department,
    bio: m.bio,
    imageUrl: m.imageUrl ?? undefined,
    links: [
      m.linkedinUrl && { label: "LinkedIn", href: m.linkedinUrl },
      m.githubUrl && { label: "GitHub", href: m.githubUrl },
      m.twitterUrl && { label: "X", href: m.twitterUrl },
      m.email && { label: "Email", href: `mailto:${m.email}` },
    ].filter((link): link is { label: string; href: string } => Boolean(link)),
  }));
}

export async function getLead(): Promise<Lead | null> {
  const [lead] = await db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.isLead, true), eq(teamMembers.active, true)))
    .limit(1);
  if (!lead) return null;
  return {
    name: lead.name,
    position: lead.position,
    // A blank line in the bio starts a new paragraph.
    paragraphs: lead.bio
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean),
    imageUrl: lead.imageUrl ?? undefined,
    linkedinUrl: lead.linkedinUrl ?? undefined,
  };
}

export async function getPhotos(): Promise<Photo[]> {
  const rows = await db
    .select({
      id: galleryImages.id,
      imageUrl: galleryImages.imageUrl,
      title: galleryImages.title,
      altText: galleryImages.altText,
      description: galleryImages.description,
      eventTitle: events.title,
    })
    .from(galleryImages)
    .leftJoin(events, eq(events.id, galleryImages.eventId))
    .orderBy(asc(galleryImages.orderIndex), asc(galleryImages.createdAt));
  return rows.map((p) => ({
    id: p.id,
    imageUrl: p.imageUrl,
    title: p.title,
    alt: p.altText || p.title || "Photo from a GDG on Campus COMSATS Lahore event",
    description: p.description ?? undefined,
    eventTitle: p.eventTitle ?? undefined,
  }));
}

export async function getResources(): Promise<Resource[]> {
  return db
    .select({
      id: resources.id,
      name: resources.name,
      description: resources.description,
      url: resources.url,
      category: resources.category,
    })
    .from(resources)
    .orderBy(asc(resources.category), asc(resources.orderIndex), asc(resources.name));
}
