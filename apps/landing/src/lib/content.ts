import "server-only";
import { collection, getDocs } from "firebase/firestore/lite";
import { z } from "zod";
import type { GoogleColor } from "@/components/gate/gate-shape";
import { getDb } from "./firebase";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const CAMPUS_TIME_ZONE = "Asia/Karachi";

const optionalUrl = z.url().optional().catch(undefined);

const eventSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().catch(""),
  date: z.string().regex(ISO_DATE),
  time: z.string().trim().catch(""),
  location: z.string().trim().catch(""),
  status: z.enum(["upcoming", "completed", "cancelled"]).catch("completed"),
  color: z.string().catch("google-blue"),
  tags: z.array(z.string().trim().min(1)).catch([]),
  image_url: optionalUrl,
  registration_url: optionalUrl,
});

const memberSchema = z.object({
  name: z.string().trim().min(1),
  position: z.string().trim().catch(""),
  department: z.string().trim().catch(""),
  bio: z.string().trim().catch(""),
  image_url: optionalUrl,
  linkedin_url: optionalUrl,
  github_url: optionalUrl,
  twitter_url: optionalUrl,
  email: z.email().optional().catch(undefined),
  order_index: z.number().catch(0),
  active: z.boolean().catch(false),
});

const photoSchema = z.object({
  image_url: z.url(),
  title: z.string().trim().catch(""),
  alt_text: z.string().trim().catch(""),
  description: z.string().trim().optional().catch(undefined),
  event_id: z.string().nullish().catch(undefined),
  order_index: z.number().catch(0),
});

const resourceSchema = z.object({
  name: z.string().trim().min(1),
  description: z.string().trim().catch(""),
  url: z.url(),
  category: z.string().trim().min(1).catch("Other"),
  order_index: z.number().catch(0),
});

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

async function readCollection<T>(name: string, schema: z.ZodType<T>): Promise<{ id: string; data: T }[]> {
  const snapshot = await getDocs(collection(getDb(), name));
  return snapshot.docs.flatMap((doc) => {
    const parsed = schema.safeParse(doc.data());
    if (parsed.success) return [{ id: doc.id, data: parsed.data }];
    console.warn(JSON.stringify({ msg: "skipped invalid document", collection: name, id: doc.id }));
    return [];
  });
}

const toGoogleColor = (value: string): GoogleColor => {
  const name = value.replace("google-", "");
  return name === "red" || name === "yellow" || name === "green" ? name : "blue";
};

const campusToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: CAMPUS_TIME_ZONE }).format(new Date());

export async function getEvents(): Promise<{ upcoming: SiteEvent[]; past: SiteEvent[] }> {
  const rows = await readCollection("events", eventSchema);
  const today = campusToday();
  const events = rows
    .filter(({ data }) => data.status !== "cancelled")
    .map(({ id, data }) => ({
      isUpcoming: data.status === "upcoming" && data.date >= today,
      event: {
        id,
        title: data.title,
        description: data.description,
        date: data.date,
        time: data.time,
        location: data.location,
        color: toGoogleColor(data.color),
        tags: data.tags,
        imageUrl: data.image_url,
        registrationUrl: data.registration_url,
      } satisfies SiteEvent,
    }));

  return {
    upcoming: events.filter((e) => e.isUpcoming).map((e) => e.event).sort((a, b) => a.date.localeCompare(b.date)),
    past: events.filter((e) => !e.isUpcoming).map((e) => e.event).sort((a, b) => b.date.localeCompare(a.date)),
  };
}

export async function getMembers(): Promise<Member[]> {
  const rows = await readCollection("team_members", memberSchema);
  return rows
    .filter(({ data }) => data.active)
    .sort((a, b) => a.data.order_index - b.data.order_index)
    .map(({ id, data }) => ({
      id,
      name: data.name,
      position: data.position,
      department: data.department,
      bio: data.bio,
      imageUrl: data.image_url,
      links: [
        data.linkedin_url && { label: "LinkedIn", href: data.linkedin_url },
        data.github_url && { label: "GitHub", href: data.github_url },
        data.twitter_url && { label: "X", href: data.twitter_url },
        data.email && { label: "Email", href: `mailto:${data.email}` },
      ].filter((link): link is { label: string; href: string } => Boolean(link)),
    }));
}

export async function getPhotos(): Promise<Photo[]> {
  const [rows, eventRows] = await Promise.all([
    readCollection("gallery_images", photoSchema),
    readCollection("events", z.object({ title: z.string() })),
  ]);
  const eventTitles = new Map(eventRows.map(({ id, data }) => [id, data.title]));
  return rows
    .sort((a, b) => a.data.order_index - b.data.order_index)
    .map(({ id, data }) => ({
      id,
      imageUrl: data.image_url,
      title: data.title,
      alt: data.alt_text || data.title || "Photo from a GDG on Campus COMSATS Lahore event",
      description: data.description,
      eventTitle: data.event_id ? eventTitles.get(data.event_id) : undefined,
    }));
}

export async function getResources(): Promise<Resource[]> {
  const rows = await readCollection("resources", resourceSchema);
  return rows
    .sort((a, b) => a.data.category.localeCompare(b.data.category) || a.data.order_index - b.data.order_index)
    .map(({ id, data }) => ({ id, name: data.name, description: data.description, url: data.url, category: data.category }));
}
