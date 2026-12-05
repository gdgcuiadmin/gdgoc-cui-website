import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { createdAt, httpUrlCheck, id, imageSrcCheck, updatedAt } from "./columns";

export const eventStatus = pgEnum("event_status", ["upcoming", "completed", "cancelled"]);
export const eventColor = pgEnum("event_color", ["blue", "red", "yellow", "green"]);

export const events = pgTable(
  "events",
  {
    id: id(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    date: date("date").notNull(),
    time: text("time").notNull().default(""),
    location: text("location").notNull().default(""),
    status: eventStatus("status").notNull().default("upcoming"),
    color: eventColor("color").notNull().default("blue"),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    imageUrl: text("image_url"),
    registrationUrl: text("registration_url"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("events_status_date_idx").on(t.status, t.date),
    imageSrcCheck("events_image_url_check", t.imageUrl),
    httpUrlCheck("events_registration_url_check", t.registrationUrl),
  ],
);

export const teamMembers = pgTable(
  "team_members",
  {
    id: id(),
    name: text("name").notNull(),
    position: text("position").notNull().default(""),
    department: text("department").notNull().default(""),
    bio: text("bio").notNull().default(""),
    imageUrl: text("image_url"),
    linkedinUrl: text("linkedin_url"),
    githubUrl: text("github_url"),
    twitterUrl: text("twitter_url"),
    email: text("email"),
    orderIndex: integer("order_index").notNull().default(0),
    active: boolean("active").notNull().default(true),
    isLead: boolean("is_lead").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    // At most one row can be the lead.
    uniqueIndex("team_members_one_lead_idx")
      .on(t.isLead)
      .where(sql`${t.isLead}`),
    index("team_members_active_order_idx").on(t.active, t.orderIndex),
    imageSrcCheck("team_members_image_url_check", t.imageUrl),
    httpUrlCheck("team_members_linkedin_url_check", t.linkedinUrl),
    httpUrlCheck("team_members_github_url_check", t.githubUrl),
    httpUrlCheck("team_members_twitter_url_check", t.twitterUrl),
  ],
);

export const galleryImages = pgTable(
  "gallery_images",
  {
    id: id(),
    title: text("title").notNull().default(""),
    description: text("description"),
    imageUrl: text("image_url").notNull(),
    altText: text("alt_text").notNull().default(""),
    eventId: uuid("event_id").references(() => events.id, { onDelete: "set null" }),
    orderIndex: integer("order_index").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("gallery_images_order_idx").on(t.orderIndex),
    imageSrcCheck("gallery_images_image_url_check", t.imageUrl),
  ],
);

export const resources = pgTable(
  "resources",
  {
    id: id(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    url: text("url").notNull(),
    category: text("category").notNull().default("Other"),
    icon: text("icon").notNull().default(""),
    color: text("color").notNull().default(""),
    orderIndex: integer("order_index").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("resources_category_order_idx").on(t.category, t.orderIndex),
    httpUrlCheck("resources_url_check", t.url),
  ],
);
