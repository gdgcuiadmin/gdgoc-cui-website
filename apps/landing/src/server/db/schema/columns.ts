import { sql, type SQL } from "drizzle-orm";
import { check, timestamp, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";

export const id = () => uuid("id").primaryKey().defaultRandom();

export const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

// Rejects anything that isn't an http(s) link; NULL passes.
export const httpUrlCheck = (name: string, column: AnyPgColumn): ReturnType<typeof check> =>
  check(name, sql`${column} ~ '^https?://'` as SQL);
