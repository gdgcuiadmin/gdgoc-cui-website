import "server-only";
import { asc, desc, eq, max, sql } from "drizzle-orm";

import { db } from "../db/client";
import { allowlist, session, user } from "../db/schema";

/** Everyone who can sign in, plus anyone who signed in before and has since been removed. */
export async function listStaff() {
  const lastSeen = db
    .select({
      userId: session.userId,
      lastSeen: max(session.updatedAt).as("last_seen"),
      active: sql<number>`count(*) filter (where ${session.expiresAt} > now())::int`.as("active"),
    })
    .from(session)
    .groupBy(session.userId)
    .as("last_seen");

  const rows = await db
    .select({
      email: sql<string>`coalesce(${allowlist.email}, ${user.email})`,
      role: allowlist.role,
      addedAt: allowlist.createdAt,
      userId: user.id,
      name: user.name,
      image: user.image,
      lastSeen: lastSeen.lastSeen,
      activeSessions: lastSeen.active,
    })
    .from(allowlist)
    .fullJoin(user, eq(user.email, allowlist.email))
    .leftJoin(lastSeen, eq(lastSeen.userId, user.id))
    .orderBy(asc(allowlist.role), desc(allowlist.createdAt), asc(user.email));

  return rows.map((r) => ({ ...r, activeSessions: r.activeSessions ?? 0 }));
}

export type StaffRow = Awaited<ReturnType<typeof listStaff>>[number];
