import { pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt } from "./columns";

export const staffRole = pgEnum("staff_role", ["admin", "editor"]);

// Only emails listed here can sign in to /admin; the role is copied onto the user at sign-up.
export const allowlist = pgTable("allowlist", {
  email: text("email").primaryKey(),
  role: staffRole("role").notNull().default("editor"),
  addedBy: text("added_by"),
  createdAt: createdAt(),
});
