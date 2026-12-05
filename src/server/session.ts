import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth, type Session } from "./auth";
import { isStaffRole, type StaffRole } from "./permissions";

const RANK: Record<StaffRole, number> = { editor: 1, admin: 2 };

export type StaffSession = Session & { user: Session["user"] & { role: StaffRole } };

export class AuthError extends Error {
  constructor(message = "You don't have access to do that.") {
    super(message);
    this.name = "AuthError";
  }
}

// One lookup per request, shared by the layout and the page.
export const getSession = cache(async (): Promise<StaffSession | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.banned || !isStaffRole(session.user.role)) return null;
  return session as StaffSession;
});

const hasRole = (session: StaffSession, role: StaffRole) => RANK[session.user.role] >= RANK[role];

/** For server actions: the security boundary. Throws when the caller lacks the role. */
export async function requireRole(role: StaffRole): Promise<StaffSession> {
  const session = await getSession();
  if (!session) throw new AuthError("Your session has ended. Sign in again.");
  if (!hasRole(session, role)) throw new AuthError();
  return session;
}

/** For layouts and pages: sends people without the role to the login page or the dashboard. */
export async function requirePageRole(role: StaffRole): Promise<StaffSession> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  if (!hasRole(session, role)) redirect("/admin");
  return session;
}
