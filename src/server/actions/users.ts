"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { uuid } from "@/lib/admin/fields";
import { allowlistEntrySchema, staffRoleSchema } from "@/lib/admin/user-schemas";

import { ActionError, parse, runAction } from "../action-utils";
import { db, type Db } from "../db/client";
import { allowlist, session, user } from "../db/schema";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const email = z.string().trim().toLowerCase().pipe(z.email());

// Locks the admin rows so two admins can't demote each other at the same moment and leave none.
async function assertAnotherAdmin(tx: Tx, except: string) {
  const others = await tx.execute<{ email: string }>(
    sql`select ${allowlist.email} from ${allowlist} where ${allowlist.role} = 'admin' and ${allowlist.email} <> ${except} for update`,
  );
  if (others.rows.length === 0)
    throw new ActionError("There has to be at least one admin. Make someone else an admin first.");
}

const done = () => revalidatePath("/admin/users");

export async function addToAllowlist(input: unknown) {
  return runAction("admin", async (me) => {
    const values = parse(allowlistEntrySchema, input);
    const [row] = await db
      .insert(allowlist)
      .values({ ...values, addedBy: me.user.id })
      .onConflictDoNothing()
      .returning({ email: allowlist.email });
    if (!row) throw new ActionError(`${values.email} is already on the allowlist.`);
    // Someone removed earlier gets their access back with the new role.
    await db.update(user).set({ role: values.role }).where(eq(user.email, values.email));
    done();
    return undefined;
  });
}

export async function setStaffRole(target: string, role: unknown) {
  return runAction("admin", async (me) => {
    const address = parse(email, target);
    const next = parse(staffRoleSchema, role);
    if (address === me.user.email.toLowerCase())
      throw new ActionError("You can't change your own role.");
    await db.transaction(async (tx) => {
      if (next !== "admin") await assertAnotherAdmin(tx, address);
      const [row] = await tx
        .update(allowlist)
        .set({ role: next })
        .where(eq(allowlist.email, address))
        .returning({ email: allowlist.email });
      if (!row) throw new ActionError("That person isn't on the allowlist any more.");
      await tx.update(user).set({ role: next }).where(eq(user.email, address));
    });
    done();
    return undefined;
  });
}

/** Removes access and signs them out everywhere. Their account row stays for history. */
export async function removeFromAllowlist(target: string) {
  return runAction("admin", async (me) => {
    const address = parse(email, target);
    if (address === me.user.email.toLowerCase())
      throw new ActionError("You can't remove yourself.");
    await db.transaction(async (tx) => {
      await assertAnotherAdmin(tx, address);
      await tx.delete(allowlist).where(eq(allowlist.email, address));
      const [account] = await tx
        .select({ id: user.id })
        .from(user)
        .where(eq(user.email, address))
        .limit(1);
      if (account) await tx.delete(session).where(eq(session.userId, account.id));
    });
    done();
    return undefined;
  });
}

/** Signs someone out on every device. They can sign in again if they're still on the allowlist. */
export async function revokeSessions(userId: string) {
  return runAction("admin", async (me) => {
    const id = parse(uuid, userId);
    // Your own current session stays, so you don't lock yourself out mid-click.
    await db
      .delete(session)
      .where(
        id === me.user.id
          ? and(eq(session.userId, id), ne(session.id, me.session.id))
          : eq(session.userId, id),
      );
    done();
    return undefined;
  });
}
