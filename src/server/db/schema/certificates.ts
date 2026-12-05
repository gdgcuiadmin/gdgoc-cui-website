import { pgTable, text, unique, uuid } from "drizzle-orm/pg-core";

import { createdAt, id, imageSrcCheck, updatedAt } from "./columns";
import { events } from "./content";

export const eventCertificates = pgTable(
  "event_certificates",
  {
    id: id(),
    eventId: uuid("event_id")
      .notNull()
      .unique()
      .references(() => events.id, { onDelete: "cascade" }),
    templateUrl: text("template_url").notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [imageSrcCheck("event_certificates_template_url_check", t.templateUrl)],
);

export const certificateAttendees = pgTable(
  "certificate_attendees",
  {
    id: id(),
    certificateId: uuid("certificate_id")
      .notNull()
      .references(() => eventCertificates.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    // Stored lowercased so lookups are a plain equality match.
    email: text("email").notNull(),
  },
  (t) => [unique("certificate_attendees_certificate_email_key").on(t.certificateId, t.email)],
);
