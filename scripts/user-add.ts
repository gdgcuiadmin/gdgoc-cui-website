// Creates an admin sign-in (email + password), or gives an existing one a new password.
// Passwords only work with APP_ENV=dev; production staff sign in with Google (`pnpm allowlist:add`).
// Usage: pnpm user:add <email> [admin|editor] [name]
// Prints a generated password once. Setting a new password also signs the person out everywhere.
import { randomBytes } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { account, allowlist, session, user } from "../src/server/db/schema";
import { connect, describeError } from "./db";

const args = z
  .tuple([
    z.email().transform((e) => e.trim().toLowerCase()),
    z.enum(["admin", "editor"]).default("editor"),
    z.string().trim().min(1).optional(),
  ])
  .safeParse(process.argv.slice(2).filter((a) => a !== "--"));

if (!args.success) {
  console.error('Usage: pnpm user:add <email> [admin|editor] ["Full Name"]');
  process.exit(1);
}

async function main([email, role, name]: [string, "admin" | "editor", string?]) {
  const { db, pool, url } = connect();
  // 18 random bytes as base64url: 24 characters, easy to paste, impossible to guess.
  const password = randomBytes(18).toString("base64url");
  const hash = await hashPassword(password);
  try {
    const created = await db.transaction(async (tx) => {
      await tx
        .insert(allowlist)
        .values({ email, role })
        .onConflictDoUpdate({ target: allowlist.email, set: { role } });

      const [existing] = await tx
        .select({ id: user.id })
        .from(user)
        .where(eq(user.email, email))
        .limit(1);
      const userId =
        existing?.id ??
        (
          await tx
            .insert(user)
            .values({ email, name: name ?? email.split("@")[0]!, role, emailVerified: true })
            .returning({ id: user.id })
        )[0]!.id;
      await tx
        .update(user)
        .set({ role, ...(name ? { name } : {}) })
        .where(eq(user.id, userId));

      const [credential] = await tx
        .select({ id: account.id })
        .from(account)
        .where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
        .limit(1);
      if (credential)
        await tx.update(account).set({ password: hash }).where(eq(account.id, credential.id));
      else
        await tx
          .insert(account)
          .values({ userId, accountId: userId, providerId: "credential", password: hash });

      await tx.delete(session).where(eq(session.userId, userId));
      return !existing;
    });

    console.log(`${created ? "Created" : "Updated"} ${email} (${role}) on ${new URL(url).host}.`);
    console.log(`Password: ${password}`);
    console.log("It isn't stored anywhere else; pass it on privately.");
  } finally {
    await pool.end();
  }
}

main(args.data).catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
