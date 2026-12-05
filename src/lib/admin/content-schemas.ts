import { createInsertSchema } from "drizzle-orm/zod";
import { z } from "zod";

import { events, galleryImages, resources, teamMembers } from "@/server/db/schema/content";

import {
  ISO_DATE,
  optionalEmail,
  optionalImage,
  optionalUrl,
  orderIndex,
  requiredImage,
  requiredUrl,
} from "./fields";

// Form and server-action schemas for content, derived from the Drizzle tables.
// The same schema validates in the browser (react-hook-form) and again in the server action.

const omitMeta = { id: true, createdAt: true, updatedAt: true } as const;

export const RESOURCE_ICONS = [
  "BookOpen",
  "Code",
  "Database",
  "Smartphone",
  "Cloud",
  "Brain",
  "Palette",
  "Globe",
  "ExternalLink",
] as const;
export const GOOGLE_COLORS = ["blue", "red", "yellow", "green"] as const;

export const eventFormSchema = createInsertSchema(events, {
  title: (s) => s.trim().min(1, "Give the event a title.").max(200),
  description: (s) => s.trim().max(5000),
  date: (s) => s.regex(ISO_DATE, "Pick a date."),
  time: (s) => s.trim().max(100),
  location: (s) => s.trim().max(200),
  tags: z.array(z.string().trim().min(1).max(40)).max(12, "Use at most 12 tags."),
  imageUrl: optionalImage,
  registrationUrl: optionalUrl,
})
  .omit(omitMeta)
  .required();

export const memberFormSchema = createInsertSchema(teamMembers, {
  name: (s) => s.trim().min(1, "Add a name.").max(120),
  position: (s) => s.trim().max(120),
  department: (s) => s.trim().max(120),
  bio: (s) => s.trim().max(5000),
  imageUrl: optionalImage,
  linkedinUrl: optionalUrl,
  githubUrl: optionalUrl,
  twitterUrl: optionalUrl,
  email: optionalEmail,
  orderIndex,
})
  .omit(omitMeta)
  .required();

export const photoFormSchema = createInsertSchema(galleryImages, {
  title: (s) => s.trim().max(200),
  description: z
    .string()
    .trim()
    .max(2000)
    .transform((v) => v || null),
  imageUrl: requiredImage,
  altText: (s) => s.trim().max(300),
  eventId: z
    .string()
    .transform((v) => v || null)
    .pipe(z.uuid().nullable()),
  orderIndex,
})
  .omit(omitMeta)
  .required();

export const resourceFormSchema = createInsertSchema(resources, {
  name: (s) => s.trim().min(1, "Add a name.").max(200),
  description: (s) => s.trim().max(2000),
  url: requiredUrl,
  category: (s) => s.trim().min(1, "Pick or type a category.").max(80),
  icon: z.enum(RESOURCE_ICONS),
  color: z.enum(GOOGLE_COLORS),
  orderIndex,
})
  .omit(omitMeta)
  .required();

export type EventFormInput = z.input<typeof eventFormSchema>;
export type MemberFormInput = z.input<typeof memberFormSchema>;
export type PhotoFormInput = z.input<typeof photoFormSchema>;
export type ResourceFormInput = z.input<typeof resourceFormSchema>;
