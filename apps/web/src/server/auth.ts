import "server-only";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "./db/client";
import * as schema from "./db/schema";
import { ac, isStaffRole, roles } from "./permissions";

const google =
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET, prompt: "select_account" as const }
    : undefined;

export const googleSignInEnabled = Boolean(google);

// Dev-only email/password sign-in for the seeded local admin. Never on in production.
export const passwordSignInEnabled = process.env.NODE_ENV !== "production";

const NOT_ALLOWED = "This account isn't on the admin allowlist. Ask an admin to add your email.";

async function allowlistRole(email: string) {
  const [entry] = await db
    .select({ role: schema.allowlist.role })
    .from(schema.allowlist)
    .where(eq(schema.allowlist.email, email.trim().toLowerCase()))
    .limit(1);
  return entry?.role ?? null;
}

export const auth = betterAuth({
  appName: "GDG on Campus COMSATS Lahore",
  database: drizzleAdapter(db, { provider: "pg", schema }),
  socialProviders: google ? { google } : {},
  emailAndPassword: { enabled: passwordSignInEnabled, disableSignUp: true },
  session: { cookieCache: { enabled: false } },
  advanced: { database: { generateId: "uuid", joins: true } },
  databaseHooks: {
    user: {
      create: {
        // Only allowlisted emails get an account, and they start with the allowlisted role.
        before: async (user) => {
          const role = await allowlistRole(user.email);
          if (!role) throw new APIError("FORBIDDEN", { message: NOT_ALLOWED, code: "NOT_ALLOWLISTED" });
          return { data: { ...user, email: user.email.toLowerCase(), role } };
        },
      },
    },
    session: {
      create: {
        // Re-checked on every sign-in, so removing someone from the allowlist locks them out.
        before: async (session) => {
          const [user] = await db
            .select({ email: schema.user.email, role: schema.user.role })
            .from(schema.user)
            .where(eq(schema.user.id, session.userId))
            .limit(1);
          const role = user ? await allowlistRole(user.email) : null;
          if (!user || !role) throw new APIError("FORBIDDEN", { message: NOT_ALLOWED, code: "NOT_ALLOWLISTED" });
          if (user.role !== role) await db.update(schema.user).set({ role }).where(eq(schema.user.id, session.userId));
          return { data: session };
        },
      },
    },
  },
  plugins: [
    admin({ ac, roles, defaultRole: "editor", adminRoles: ["admin"] }),
    // Must stay last: lets server actions that call auth.api set cookies.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;

export { isStaffRole };
