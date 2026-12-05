// One-off move of the Firestore content into Postgres.
//
// 1. Export: reads every collection into firestore.json (gitignored; it holds personal data and is kept as the archive).
// 2. Transform: new ids, cleaned values; certificate templates, the lead photo and every image still on
//    Cloudinary or Firebase Storage are copied into this site's storage (Vercel Blob, or .uploads/ locally).
// 3. Load and verify in one transaction, which commits only when every check passes.
//
// The report (firestore-import-report.json) names documents by their Firestore id and holds no emails.
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { sql } from "drizzle-orm";
import sharp from "sharp";

import { RESOURCE_ICONS } from "../src/lib/admin/content-schemas";
import {
  EXTENSIONS as EXTENSIONS_BY_TYPE,
  uploadProblem,
  type UploadTarget,
} from "../src/lib/uploads";
import * as schema from "../src/server/db/schema";
import { storeImage } from "../src/server/storage";
import { connect, describeError } from "./db";

const USAGE = `Usage: pnpm db:import-firestore [--dry-run] [--from-snapshot <file>] [--reset]
  --dry-run               images are checked but not stored, and the load is rolled back after the checks run
  --from-snapshot <file>  read an earlier firestore.json instead of Firestore
  --reset                 empty the content, certificate and campaign tables first (staff and sign-ins are kept)`;

const SNAPSHOT_FILE = path.resolve("firestore.json");
const REPORT_FILE = path.resolve("firestore-import-report.json");
const LEAD_PHOTO = path.resolve("public/assets/lead.jpg");

// The lead section was hardcoded on the team page before the CMS; it becomes an ordinary team row.
const LEAD = {
  name: "Waqar Ahmad",
  position: "Organizer (Lead)",
  linkedinUrl: "https://www.linkedin.com/in/waqar-ahmad321/",
  bio: [
    "Waqar leads GDG on Campus at COMSATS Lahore. He’s a software engineer, hackathon enthusiast and someone who loves turning crazy ideas into things people can actually use. He’s passionate about technology, building products and creating opportunities for students to explore what they can do beyond the classroom.",
    "With a community of 3,500+ members, the chapter is all about learning, building and making things happen. From hands-on tech sessions and Google-powered learning experiences to hackathons, startup events, company visits and industry collaborations, there’s always something happening. Waqar wants to make sure students don’t just attend events, but leave with new skills, connections, ideas and things they’ve actually built.",
  ].join("\n\n"),
};

// ---------------------------------------------------------------------------
// Snapshot

type Data = Record<string, unknown>;
interface Doc {
  id: string;
  data: Data;
}
interface CampaignDoc extends Doc {
  recipients: Doc[];
}
interface Snapshot {
  exportedAt: string;
  collections: {
    events: Doc[];
    team_members: Doc[];
    gallery_images: Doc[];
    resources: Doc[];
    event_certificates: Doc[];
    campaigns: CampaignDoc[];
  };
}

const COLLECTIONS = [
  "events",
  "team_members",
  "gallery_images",
  "resources",
  "event_certificates",
] as const;

// Firestore Timestamps become ISO strings and byte fields base64, so the archive is plain JSON.
function toPlain(value: unknown): unknown {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(toPlain);
  if (Buffer.isBuffer(value)) return value.toString("base64");
  if (typeof (value as { toDate?: unknown }).toDate === "function")
    return (value as { toDate(): Date }).toDate().toISOString();
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, toPlain(v)]));
}

async function exportFirestore(): Promise<Snapshot> {
  const {
    FIREBASE_PROJECT_ID: projectId,
    FIREBASE_CLIENT_EMAIL: clientEmail,
    FIREBASE_PRIVATE_KEY: privateKey,
  } = process.env;
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY, or pass --from-snapshot.",
    );
  }
  const { cert, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  const firestore = getFirestore(
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey: privateKey.replace(/\\n/g, "\n") }),
    }),
  );
  const read = async (collectionPath: string): Promise<Doc[]> =>
    (await firestore.collection(collectionPath).get()).docs.map((d) => ({
      id: d.id,
      data: toPlain(d.data()) as Data,
    }));

  const [events, teamMembers, galleryImages, resources, certificates, campaignDocs] =
    await Promise.all([...COLLECTIONS.map(read), read("campaigns")]);
  const campaigns = await Promise.all(
    campaignDocs!.map(async (c) => ({
      ...c,
      recipients: await read(`campaigns/${c.id}/recipients`),
    })),
  );
  return {
    exportedAt: new Date().toISOString(),
    collections: {
      events: events!,
      team_members: teamMembers!,
      gallery_images: galleryImages!,
      resources: resources!,
      event_certificates: certificates!,
      campaigns,
    },
  };
}

async function readSnapshot(file: string): Promise<Snapshot> {
  const parsed = JSON.parse(await readFile(file, "utf8")) as Partial<Snapshot>;
  const c = (parsed.collections ?? {}) as Partial<Snapshot["collections"]>;
  const docs = (list: unknown): Doc[] => (Array.isArray(list) ? (list as Doc[]) : []);
  return {
    exportedAt: parsed.exportedAt ?? "unknown",
    collections: {
      events: docs(c.events),
      team_members: docs(c.team_members),
      gallery_images: docs(c.gallery_images),
      resources: docs(c.resources),
      event_certificates: docs(c.event_certificates),
      campaigns: docs(c.campaigns).map((d) => ({
        ...d,
        recipients: docs((d as CampaignDoc).recipients),
      })),
    },
  };
}

// ---------------------------------------------------------------------------
// Values

interface Issue {
  collection: string;
  id: string;
  action: "skipped" | "cleared" | "changed" | "note";
  problem: string;
}

const issues: Issue[] = [];
const note = (collection: string, id: string, action: Issue["action"], problem: string) =>
  issues.push({ collection, id, action, problem });

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const int = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v) : 0);
// Same rule as the database's CHECK constraints.
const isHttpUrl = (v: string) => /^https?:\/\/\S+$/.test(v);
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isRealDate = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  !Number.isNaN(Date.parse(v)) &&
  new Date(v).toISOString().startsWith(v);
// Images still hosted by the old services. The import copies them, so the site no longer depends on either.
const OLD_IMAGE_HOST = /firebasestorage|appspot\.com|res\.cloudinary\.com/i;
const OLD_IMAGE_HOST_SQL = "firebasestorage|appspot\\.com|res\\.cloudinary\\.com";
const oldHostName = (url: string) => (/cloudinary/i.test(url) ? "Cloudinary" : "Firebase Storage");

function time(v: unknown): Date | undefined {
  const s = str(v);
  const parsed = s ? new Date(s) : undefined;
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : undefined;
}

// Leaving a timestamp undefined lets the column default (now) apply.
const timestamps = (data: Data) => ({
  createdAt: time(data.created_at),
  updatedAt: time(data.updated_at),
});

const imageKind = (bytes: Buffer) =>
  bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
    ? "png"
    : bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      ? "jpg"
      : null;

const decodeBase64 = (value: string) =>
  Buffer.from(value.includes(",") ? value.slice(value.indexOf(",") + 1) : value, "base64");

// The old site kept order_index ties in Firestore's document order; the new queries break ties by name.
// Renumbering in the old order keeps every list exactly as it was.
function renumber<T extends { orderIndex?: number }>(
  rows: T[],
  group: (row: T) => string = () => "",
) {
  const sorted = rows
    .map((row, position) => ({ row, position }))
    .sort(
      (a, b) =>
        group(a.row).localeCompare(group(b.row)) ||
        (a.row.orderIndex ?? 0) - (b.row.orderIndex ?? 0) ||
        a.position - b.position,
    );
  const next = new Map<string, number>();
  for (const { row } of sorted) {
    const key = group(row);
    const index = next.get(key) ?? 0;
    row.orderIndex = index;
    next.set(key, index + 1);
  }
}

// ---------------------------------------------------------------------------
// Images

class ImageStore {
  stored = 0;
  private cache = new Map<string, Promise<string>>();

  constructor(private readonly dryRun: boolean) {}

  /** Stores each image once. A dry run still loads and checks it, then returns a placeholder path. */
  store(key: string, target: UploadTarget, load: () => Promise<Blob>): Promise<string> {
    let url = this.cache.get(key);
    if (!url) {
      url = load().then(async (loaded) => {
        const blob = await withSniffedType(loaded);
        const problem = uploadProblem(target, blob.type, blob.size);
        if (problem) throw new Error(`${problem} (got ${blob.type || "an unknown type"})`);
        this.stored += 1;
        return this.dryRun ? `/uploads/dry-run/${target}/${this.stored}` : storeImage(blob, target);
      });
      this.cache.set(key, url);
    }
    return url;
  }
}

// Some hosts label images application/octet-stream; the bytes say what they really are.
async function withSniffedType(blob: Blob): Promise<Blob> {
  if (Object.hasOwn(EXTENSIONS_BY_TYPE, blob.type)) return blob;
  const bytes = Buffer.from(await blob.arrayBuffer());
  const meta = await sharp(bytes)
    .metadata()
    .catch(() => null);
  const type =
    meta?.format === "jpeg" || meta?.format === "png" || meta?.format === "webp"
      ? `image/${meta.format}`
      : meta?.format === "heif" && meta.compression === "av1"
        ? "image/avif"
        : blob.type;
  return new Blob([new Uint8Array(bytes)], { type });
}

async function download(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`download failed (${response.status})`);
  const bytes = await response.arrayBuffer();
  return new Blob([bytes], {
    type: (response.headers.get("content-type") ?? "").split(";")[0]!.trim(),
  });
}

/** An optional image field: kept, copied into this site's storage (old hosts, embedded data URLs), or cleared. */
async function image(
  images: ImageStore,
  collection: string,
  id: string,
  field: string,
  raw: unknown,
  target: UploadTarget,
) {
  const value = str(raw);
  if (!value) return null;
  try {
    if (value.startsWith("data:image/")) {
      const type = value.slice("data:".length, value.indexOf(";"));
      const url = await images.store(
        `${collection}/${id}/${field}`,
        target,
        async () => new Blob([decodeBase64(value)], { type }),
      );
      note(
        collection,
        id,
        "changed",
        `${field} was an embedded image; stored it with the other uploads`,
      );
      return url;
    }
    if (!isHttpUrl(value)) {
      note(collection, id, "cleared", `${field} is not an http(s) link`);
      return null;
    }
    if (OLD_IMAGE_HOST.test(value)) {
      const url = await images.store(value, target, () => download(value));
      note(
        collection,
        id,
        "changed",
        `${field} was on ${oldHostName(value)}; copied it into this site's storage`,
      );
      return url;
    }
    return value;
  } catch (error) {
    note(collection, id, "cleared", `${field} could not be copied: ${(error as Error).message}`);
    return null;
  }
}

function link(collection: string, id: string, field: string, raw: unknown) {
  const value = str(raw);
  if (!value) return null;
  if (isHttpUrl(value)) return value;
  note(collection, id, "cleared", `${field} is not an http(s) link`);
  return null;
}

// ---------------------------------------------------------------------------
// Transform

type Insert<T extends { $inferInsert: unknown }> = T["$inferInsert"] & { id: string };

interface Plan {
  events: Insert<typeof schema.events>[];
  members: Insert<typeof schema.teamMembers>[];
  photos: Insert<typeof schema.galleryImages>[];
  resources: Insert<typeof schema.resources>[];
  certificates: Insert<typeof schema.eventCertificates>[];
  attendees: (typeof schema.certificateAttendees.$inferInsert)[];
  campaigns: Insert<typeof schema.campaigns>[];
  recipients: (typeof schema.campaignRecipients.$inferInsert)[];
}

const EVENT_STATUSES = ["upcoming", "completed", "cancelled"] as const;
const CAMPAIGN_STATUSES = ["draft", "sending", "paused", "completed"] as const;
const RECIPIENT_STATUSES = ["pending", "sending", "sent", "failed"] as const;
const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  list.includes(value as T);

// Same mapping the old site used: "google-red" → red, anything unknown → blue.
function googleColor(raw: unknown) {
  const name = str(raw).replace(/^google-/, "");
  return name === "red" || name === "yellow" || name === "green" ? name : "blue";
}

async function transform(snapshot: Snapshot, images: ImageStore): Promise<Plan> {
  const c = snapshot.collections;
  const plan: Plan = {
    events: [],
    members: [],
    photos: [],
    resources: [],
    certificates: [],
    attendees: [],
    campaigns: [],
    recipients: [],
  };
  const eventIds = new Map<string, string>();

  for (const { id, data } of c.events) {
    const title = str(data.title);
    const date = str(data.date);
    if (!title) {
      note("events", id, "skipped", "no title");
      continue;
    }
    if (!isRealDate(date)) {
      note(
        "events",
        id,
        "skipped",
        `date ${JSON.stringify(data.date ?? null)} is not a YYYY-MM-DD date`,
      );
      continue;
    }
    let status: (typeof EVENT_STATUSES)[number] = "completed";
    if (isOneOf(EVENT_STATUSES, data.status)) status = data.status;
    else
      note(
        "events",
        id,
        "changed",
        `status ${JSON.stringify(data.status ?? null)} became "completed", as the old site showed it`,
      );
    const newId = randomUUID();
    eventIds.set(id, newId);
    plan.events.push({
      id: newId,
      title,
      description: str(data.description),
      date,
      time: str(data.time),
      location: str(data.location),
      status,
      color: googleColor(data.color),
      tags: Array.isArray(data.tags) ? data.tags.map(str).filter(Boolean) : [],
      imageUrl: await image(images, "events", id, "image_url", data.image_url, "events"),
      registrationUrl: link("events", id, "registration_url", data.registration_url),
      ...timestamps(data),
    });
  }

  for (const { id, data } of c.team_members) {
    const name = str(data.name);
    if (!name) {
      note("team_members", id, "skipped", "no name");
      continue;
    }
    if (name.toLowerCase() === LEAD.name.toLowerCase()) {
      note(
        "team_members",
        id,
        "note",
        "has the lead's name; the lead also gets a row of their own, so check for a duplicate",
      );
    }
    let email: string | null = str(data.email).toLowerCase() || null;
    if (email && !isEmail(email)) {
      note("team_members", id, "cleared", "email is not a valid address");
      email = null;
    }
    plan.members.push({
      id: randomUUID(),
      name,
      position: str(data.position),
      department: str(data.department),
      bio: str(data.bio),
      imageUrl: await image(images, "team_members", id, "image_url", data.image_url, "team"),
      linkedinUrl: link("team_members", id, "linkedin_url", data.linkedin_url),
      githubUrl: link("team_members", id, "github_url", data.github_url),
      twitterUrl: link("team_members", id, "twitter_url", data.twitter_url),
      email,
      orderIndex: int(data.order_index),
      // The old site hid members whose active flag was missing.
      active: data.active === true,
      isLead: false,
      ...timestamps(data),
    });
  }
  renumber(plan.members);

  const leadPhoto = await images.store(
    LEAD_PHOTO,
    "team",
    async () => new Blob([await readFile(LEAD_PHOTO)], { type: "image/jpeg" }),
  );
  plan.members.push({
    id: randomUUID(),
    name: LEAD.name,
    position: LEAD.position,
    bio: LEAD.bio,
    imageUrl: leadPhoto,
    linkedinUrl: LEAD.linkedinUrl,
    orderIndex: 0,
    active: true,
    isLead: true,
  });

  for (const { id, data } of c.gallery_images) {
    const imageUrl = await image(
      images,
      "gallery_images",
      id,
      "image_url",
      data.image_url,
      "gallery",
    );
    if (!imageUrl) {
      note("gallery_images", id, "skipped", "no usable image");
      continue;
    }
    const oldEventId = str(data.event_id);
    const eventId = oldEventId ? (eventIds.get(oldEventId) ?? null) : null;
    if (oldEventId && !eventId)
      note("gallery_images", id, "cleared", "event_id points to an event that wasn't imported");
    plan.photos.push({
      id: randomUUID(),
      title: str(data.title),
      description: str(data.description) || null,
      imageUrl,
      altText: str(data.alt_text),
      eventId,
      orderIndex: int(data.order_index),
      ...timestamps(data),
    });
  }
  renumber(plan.photos);

  for (const { id, data } of c.resources) {
    const name = str(data.name);
    const url = str(data.url);
    if (!name || !isHttpUrl(url)) {
      note("resources", id, "skipped", name ? "url is not an http(s) link" : "no name");
      continue;
    }
    const icon = str(data.icon);
    if (icon && !isOneOf(RESOURCE_ICONS, icon))
      note("resources", id, "changed", `icon ${JSON.stringify(icon)} became "BookOpen"`);
    plan.resources.push({
      id: randomUUID(),
      name,
      description: str(data.description),
      url,
      category: str(data.category) || "Other",
      icon: isOneOf(RESOURCE_ICONS, icon) ? icon : "BookOpen",
      color: googleColor(data.color),
      orderIndex: int(data.order_index),
      ...timestamps(data),
    });
  }
  renumber(plan.resources, (r) => r.category ?? "Other");

  const certifiedEvents = new Set<string>();
  // Firestore certificate id -> new id, for campaigns that attach a certificate.
  const certificateIds = new Map<string, string>();
  for (const { id, data } of c.event_certificates) {
    const oldTitle = str(data.event_title);
    let eventId = eventIds.get(str(data.event_id));
    if (!eventId && oldTitle) {
      const byTitle = plan.events.filter((e) => e.title.toLowerCase() === oldTitle.toLowerCase());
      if (byTitle.length === 1) {
        eventId = byTitle[0]!.id;
        note(
          "event_certificates",
          id,
          "note",
          "its event_id didn't match an imported event; linked it by title",
        );
      }
    }
    if (!eventId) {
      note(
        "event_certificates",
        id,
        "skipped",
        "its event wasn't imported and no single event has its title",
      );
      continue;
    }
    if (certifiedEvents.has(eventId)) {
      note(
        "event_certificates",
        id,
        "skipped",
        "an earlier certificate for the same event was already imported",
      );
      continue;
    }
    const template = decodeBase64(str(data.template_base64));
    const kind = imageKind(template);
    if (!kind) {
      note("event_certificates", id, "skipped", "template_base64 is not a PNG or JPEG image");
      continue;
    }
    const event = plan.events.find((e) => e.id === eventId)!;
    if (oldTitle && oldTitle !== event.title) {
      note(
        "event_certificates",
        id,
        "note",
        `the site now shows the event's title ${JSON.stringify(event.title)} instead of ${JSON.stringify(oldTitle)}`,
      );
    }

    const certificateId = randomUUID();
    const seen = new Set<string>();
    (Array.isArray(data.attendees) ? (data.attendees as Data[]) : []).forEach((attendee, index) => {
      const name = str(attendee?.name);
      const email = str(attendee?.email).toLowerCase();
      if (!name || !email)
        note(
          "event_certificates",
          `${id}#${index + 1}`,
          "skipped",
          "attendee has no name or no email",
        );
      else if (seen.has(email))
        note(
          "event_certificates",
          `${id}#${index + 1}`,
          "skipped",
          "attendee repeats an earlier email",
        );
      else {
        seen.add(email);
        plan.attendees.push({ certificateId, name, email });
      }
    });

    let templateUrl: string;
    try {
      const type = kind === "png" ? "image/png" : "image/jpeg";
      templateUrl = await images.store(
        `certificate/${id}`,
        "certificates",
        async () => new Blob([template], { type }),
      );
    } catch (error) {
      note(
        "event_certificates",
        id,
        "skipped",
        `template couldn't be stored: ${(error as Error).message}`,
      );
      plan.attendees = plan.attendees.filter((a) => a.certificateId !== certificateId);
      continue;
    }
    certifiedEvents.add(eventId);
    certificateIds.set(id, certificateId);
    plan.certificates.push({ id: certificateId, eventId, templateUrl, ...timestamps(data) });
  }

  for (const { id, data, recipients } of c.campaigns) {
    const sender = (data.sender ?? {}) as Data;
    const content = (data.content ?? {}) as Data;
    const name = str(data.name);
    const senderEmail = str(sender.email);
    const subject = str(content.subject);
    const body = typeof content.text === "string" ? content.text : "";
    if (!name || !senderEmail || !subject || !body.trim()) {
      note("campaigns", id, "skipped", "missing its name, sender address, subject or text");
      continue;
    }
    let status: (typeof CAMPAIGN_STATUSES)[number] = "draft";
    if (data.status === "sending") {
      // Sending is driven by an open admin tab, and none is open after the move.
      status = "paused";
      note("campaigns", id, "changed", "was sending; imported as paused so it can be resumed");
    } else if (isOneOf(CAMPAIGN_STATUSES, data.status)) status = data.status;
    else
      note(
        "campaigns",
        id,
        "changed",
        `status ${JSON.stringify(data.status ?? null)} became "draft"`,
      );

    // Campaigns made with certificate emails stored { id, event_title } of the certificate they attach.
    let certificateId: string | null = null;
    if (data.certificate) {
      const ref = data.certificate as Data;
      certificateId = certificateIds.get(str(ref.id)) ?? null;
      if (!certificateId)
        note(
          "campaigns",
          id,
          "changed",
          `its attached certificate (${JSON.stringify(str(ref.event_title))}) wasn't imported, so it no longer attaches one`,
        );
    }

    const campaignId = randomUUID();
    const seen = new Set<string>();
    let sent = 0;
    let failed = 0;
    recipients.forEach(({ data: r }, index) => {
      const email = str(r.email).toLowerCase();
      if (!email)
        return note("campaigns", `${id}#${index + 1}`, "skipped", "recipient has no email");
      if (seen.has(email))
        return note(
          "campaigns",
          `${id}#${index + 1}`,
          "skipped",
          "recipient repeats an earlier email",
        );
      seen.add(email);
      const recipientStatus = isOneOf(RECIPIENT_STATUSES, r.status) ? r.status : "pending";
      if (recipientStatus === "sent") sent += 1;
      if (recipientStatus === "failed") failed += 1;
      plan.recipients.push({
        campaignId,
        email,
        name: str(r.name),
        status: recipientStatus,
        attempts: int(r.attempts),
        error: str(r.error) || null,
        messageId: str(r.message_id) || null,
        sentAt: time(r.sent_at) ?? null,
        updatedAt: time(r.updated_at),
      });
    });

    const counts = (data.counts ?? {}) as Data;
    if (
      int(counts.total) !== seen.size ||
      int(counts.sent) !== sent ||
      int(counts.failed) !== failed
    ) {
      note(
        "campaigns",
        id,
        "changed",
        "its stored counts didn't match its recipients; recounted them",
      );
    }
    plan.campaigns.push({
      id: campaignId,
      name,
      status,
      senderName: str(sender.name),
      senderEmail,
      replyTo: str(sender.replyTo) || null,
      subject,
      body,
      certificateId,
      totalCount: seen.size,
      sentCount: sent,
      failedCount: failed,
      // Firestore kept the creator's email; staff accounts don't exist yet, so the link starts empty.
      createdBy: null,
      ...timestamps(data),
    });
  }

  return plan;
}

// ---------------------------------------------------------------------------
// Load and verify

type Db = ReturnType<typeof connect>["db"];
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const TABLES = {
  events: schema.events,
  team_members: schema.teamMembers,
  gallery_images: schema.galleryImages,
  resources: schema.resources,
  event_certificates: schema.eventCertificates,
  certificate_attendees: schema.certificateAttendees,
  campaigns: schema.campaigns,
  campaign_recipients: schema.campaignRecipients,
};

async function rowCount(db: Db | Tx, table: (typeof TABLES)[keyof typeof TABLES]) {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(table);
  return row?.n ?? 0;
}

function* chunks<T>(rows: T[], size = 500) {
  for (let i = 0; i < rows.length; i += size) yield rows.slice(i, i + size);
}

async function load(tx: Tx, plan: Plan, reset: boolean) {
  if (reset) {
    // Every table that references these is in the list, so no CASCADE is needed (and none can spread further).
    await tx.execute(sql`TRUNCATE ${sql.join(Object.values(TABLES), sql`, `)}`);
  }
  for (const rows of chunks(plan.events)) await tx.insert(schema.events).values(rows);
  for (const rows of chunks(plan.members)) await tx.insert(schema.teamMembers).values(rows);
  for (const rows of chunks(plan.photos)) await tx.insert(schema.galleryImages).values(rows);
  for (const rows of chunks(plan.resources)) await tx.insert(schema.resources).values(rows);
  for (const rows of chunks(plan.certificates))
    await tx.insert(schema.eventCertificates).values(rows);
  for (const rows of chunks(plan.attendees, 1000))
    await tx.insert(schema.certificateAttendees).values(rows);
  for (const rows of chunks(plan.campaigns)) await tx.insert(schema.campaigns).values(rows);
  for (const rows of chunks(plan.recipients, 1000))
    await tx.insert(schema.campaignRecipients).values(rows);
}

interface Check {
  check: string;
  expected: number;
  actual: number;
}

function countBy<T>(rows: T[], key: (row: T) => string) {
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
  return counts;
}

async function verify(tx: Tx, plan: Plan): Promise<Check[]> {
  const expected: Record<keyof typeof TABLES, number> = {
    events: plan.events.length,
    team_members: plan.members.length,
    gallery_images: plan.photos.length,
    resources: plan.resources.length,
    event_certificates: plan.certificates.length,
    certificate_attendees: plan.attendees.length,
    campaigns: plan.campaigns.length,
    campaign_recipients: plan.recipients.length,
  };
  const checks: Check[] = [];
  for (const [name, table] of Object.entries(TABLES) as [
    keyof typeof TABLES,
    (typeof TABLES)[keyof typeof TABLES],
  ][]) {
    checks.push({
      check: `${name} rows`,
      expected: expected[name],
      actual: await rowCount(tx, table),
    });
  }

  const attendees = await tx
    .select({ id: schema.certificateAttendees.certificateId, n: sql<number>`count(*)::int` })
    .from(schema.certificateAttendees)
    .groupBy(schema.certificateAttendees.certificateId);
  const attendeeCounts = new Map(attendees.map((a) => [a.id, a.n]));
  for (const [id, n] of countBy(plan.attendees, (a) => a.certificateId)) {
    checks.push({
      check: `attendees of certificate ${id}`,
      expected: n,
      actual: attendeeCounts.get(id) ?? 0,
    });
  }

  const recipients = await tx
    .select({ id: schema.campaignRecipients.campaignId, n: sql<number>`count(*)::int` })
    .from(schema.campaignRecipients)
    .groupBy(schema.campaignRecipients.campaignId);
  const recipientCounts = new Map(recipients.map((r) => [r.id, r.n]));
  for (const [id, n] of countBy(plan.recipients, (r) => r.campaignId)) {
    checks.push({
      check: `recipients of campaign ${id}`,
      expected: n,
      actual: recipientCounts.get(id) ?? 0,
    });
  }

  const [{ n: attaching }] = (
    await tx.execute<{ n: number }>(
      sql`SELECT count(*)::int AS n FROM campaigns WHERE certificate_id IS NOT NULL`,
    )
  ).rows as [{ n: number }];
  checks.push({
    check: "campaigns attaching a certificate",
    expected: plan.campaigns.filter((c) => c.certificateId).length,
    actual: attaching,
  });

  const { rows: oldHosts } = await tx.execute<{ n: number }>(sql`
    SELECT count(*)::int AS n FROM (
      SELECT image_url AS url FROM events
      UNION ALL SELECT image_url FROM team_members
      UNION ALL SELECT image_url FROM gallery_images
      UNION ALL SELECT template_url FROM event_certificates
    ) images
    WHERE url ~* ${OLD_IMAGE_HOST_SQL}`);
  checks.push({
    check: "images still on Cloudinary or Firebase Storage",
    expected: 0,
    actual: oldHosts[0]?.n ?? 0,
  });

  const [lead] = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.teamMembers)
    .where(sql`${schema.teamMembers.isLead}`);
  checks.push({ check: "team lead rows", expected: 1, actual: lead?.n ?? 0 });
  return checks;
}

class Rollback extends Error {}

// ---------------------------------------------------------------------------

function parseArgs(argv: string[]) {
  const options = { dryRun: false, reset: false, snapshot: undefined as string | undefined };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--reset") options.reset = true;
    else if (arg === "--from-snapshot" && argv[i + 1]) options.snapshot = path.resolve(argv[++i]!);
    else throw new Error(`Unknown or incomplete option ${JSON.stringify(arg)}.\n\n${USAGE}`);
  }
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const { db, pool, url } = connect();
  const target = new URL(url).host;

  try {
    const nonEmpty: string[] = [];
    for (const [name, table] of Object.entries(TABLES))
      if ((await rowCount(db, table)) > 0) nonEmpty.push(name);
    if (nonEmpty.length > 0 && !options.reset) {
      throw new Error(
        `${target} already has rows in ${nonEmpty.join(", ")}. Run with --reset to replace them.`,
      );
    }

    let snapshot: Snapshot;
    if (options.snapshot) {
      snapshot = await readSnapshot(options.snapshot);
      console.log(`Read ${options.snapshot} (exported ${snapshot.exportedAt}).`);
    } else {
      snapshot = await exportFirestore();
      await writeFile(SNAPSHOT_FILE, JSON.stringify(snapshot, null, 2), { mode: 0o600 });
      console.log(
        `Exported Firestore to ${SNAPSHOT_FILE}. It holds personal data; keep it private.`,
      );
    }

    const images = new ImageStore(options.dryRun);
    const plan = await transform(snapshot, images);

    let checks: Check[] = [];
    try {
      await db.transaction(async (tx) => {
        await load(tx, plan, options.reset);
        checks = await verify(tx, plan);
        if (options.dryRun || checks.some((c) => c.expected !== c.actual)) throw new Rollback();
      });
    } catch (error) {
      if (!(error instanceof Rollback)) throw error;
    }

    const failed = checks.filter((c) => c.expected !== c.actual);
    const committed = !options.dryRun && failed.length === 0;
    const c = snapshot.collections;
    const skipped = (collection: string) =>
      issues.filter(
        (i) => i.collection === collection && i.action === "skipped" && !i.id.includes("#"),
      ).length;
    const summary = {
      events: { source: c.events.length, skipped: skipped("events"), imported: plan.events.length },
      team_members: {
        source: c.team_members.length,
        skipped: skipped("team_members"),
        imported: plan.members.length,
        note: "includes the lead row",
      },
      gallery_images: {
        source: c.gallery_images.length,
        skipped: skipped("gallery_images"),
        imported: plan.photos.length,
      },
      resources: {
        source: c.resources.length,
        skipped: skipped("resources"),
        imported: plan.resources.length,
      },
      event_certificates: {
        source: c.event_certificates.length,
        skipped: skipped("event_certificates"),
        imported: plan.certificates.length,
      },
      certificate_attendees: { imported: plan.attendees.length },
      campaigns: {
        source: c.campaigns.length,
        skipped: skipped("campaigns"),
        imported: plan.campaigns.length,
      },
      campaign_recipients: {
        source: c.campaigns.reduce((n, d) => n + d.recipients.length, 0),
        imported: plan.recipients.length,
      },
    };

    await writeFile(
      REPORT_FILE,
      JSON.stringify(
        {
          mode: options.dryRun ? "dry run" : "import",
          committed,
          target,
          snapshotExportedAt: snapshot.exportedAt,
          finishedAt: new Date().toISOString(),
          images: options.dryRun ? { checked: images.stored } : { stored: images.stored },
          summary,
          failedChecks: failed,
          checks,
          issues,
        },
        null,
        2,
      ),
    );

    console.table(summary);
    const counted = (action: Issue["action"]) => issues.filter((i) => i.action === action).length;
    console.log(
      `${counted("skipped")} skipped, ${counted("cleared")} cleared, ${counted("changed")} changed, ${counted("note")} notes. ` +
        `${images.stored} image(s) ${options.dryRun ? "checked" : "stored"}.`,
    );
    for (const check of failed)
      console.error(
        `Check failed: ${check.check}: expected ${check.expected}, found ${check.actual}`,
      );
    console.log(
      committed
        ? `Imported into ${target}.`
        : options.dryRun && failed.length === 0
          ? `Dry run passed against ${target}; nothing was written.`
          : `Nothing was written to ${target}.`,
    );
    console.log(`Report: ${REPORT_FILE}`);
    if (failed.length > 0) process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(describeError(error));
  process.exitCode = 1;
});
