import {
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { user } from "./auth";
import { eventCertificates } from "./certificates";
import { createdAt, id, updatedAt } from "./columns";

export const campaignStatus = pgEnum("campaign_status", [
  "draft",
  "sending",
  "paused",
  "completed",
]);
export const recipientStatus = pgEnum("recipient_status", ["pending", "sending", "sent", "failed"]);

export const campaigns = pgTable("campaigns", {
  id: id(),
  name: text("name").notNull(),
  status: campaignStatus("status").notNull().default("draft"),
  senderName: text("sender_name").notNull(),
  senderEmail: text("sender_email").notNull(),
  replyTo: text("reply_to"),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  // Every email carries this certificate, built for the recipient's name. A certificate can't be
  // deleted while a campaign still points at it.
  certificateId: uuid("certificate_id").references(() => eventCertificates.id, {
    onDelete: "restrict",
  }),
  totalCount: integer("total_count").notNull().default(0),
  sentCount: integer("sent_count").notNull().default(0),
  failedCount: integer("failed_count").notNull().default(0),
  createdBy: uuid("created_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const campaignRecipients = pgTable(
  "campaign_recipients",
  {
    campaignId: uuid("campaign_id")
      .notNull()
      .references(() => campaigns.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    name: text("name").notNull(),
    status: recipientStatus("status").notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    error: text("error"),
    messageId: text("message_id"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    updatedAt: updatedAt(),
  },
  (t) => [
    primaryKey({ columns: [t.campaignId, t.email] }),
    index("campaign_recipients_status_idx").on(t.campaignId, t.status),
  ],
);
