import { sql, type SQL } from "drizzle-orm";
import { check, timestamp, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";

export const id = () => uuid("id").primaryKey().defaultRandom();

export const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// Rejects anything that isn't an http(s) link; NULL passes.
export const httpUrlCheck = (name: string, column: AnyPgColumn): ReturnType<typeof check> =>
  check(name, sql`${column} ~ '^https?://'` as SQL);

// Images may also be a local upload path (development without a Blob store); NULL passes.
export const imageSrcCheck = (name: string, column: AnyPgColumn): ReturnType<typeof check> =>
  check(name, sql`${column} ~ '^(https?://|/uploads/)'` as SQL);
