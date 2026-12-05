import { pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";

import { user } from "./auth";
import { createdAt } from "./columns";

export const staffRole = pgEnum("staff_role", ["admin", "editor"]);

// Only emails listed here can sign in to /admin; the role is copied onto the user at sign-up.
export const allowlist = pgTable("allowlist", {
  email: text("email").primaryKey(),
  role: staffRole("role").notNull().default("editor"),
  addedBy: uuid("added_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});
