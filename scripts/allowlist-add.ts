// Adds an email to the admin allowlist, or changes its role.
// Usage: pnpm allowlist:add someone@gmail.com [admin|editor]
import { eq } from "drizzle-orm";
import { z } from "zod";

import { allowlist, user } from "../src/server/db/schema";
import { connect, describeError } from "./db";

const args = z
  .tuple([
    z.email().transform((e) => e.trim().toLowerCase()),
    z.enum(["admin", "editor"]).default("editor"),
  ])
  .safeParse(process.argv.slice(2).filter((a) => a !== "--"));

if (!args.success) {
  console.error("Usage: pnpm allowlist:add <email> [admin|editor]");
  process.exit(1);
}

async function main([email, role]: [string, "admin" | "editor"]) {
  const { db, pool } = connect();
  try {
    await db
      .insert(allowlist)
      .values({ email, role })
      .onConflictDoUpdate({ target: allowlist.email, set: { role } });
    // Someone who already signed in gets the new role on their user row too.
    await db.update(user).set({ role }).where(eq(user.email, email));
    console.log(`${email} can sign in to /admin as ${role}.`);
  } finally {
    await pool.end();
  }
}

main(args.data).catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
