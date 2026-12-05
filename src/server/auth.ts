import "server-only";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, oAuthProxy } from "better-auth/plugins";
import { eq } from "drizzle-orm";

import { db } from "./db/client";
import * as schema from "./db/schema";
import { ac, isStaffRole, roles } from "./permissions";

// APP_ENV picks how staff sign in to /admin.
// dev: email and password, with the accounts `pnpm db:seed` creates filled in on the login page.
// prod (the default): Google only, for emails on the allowlist.
export type AppEnv = "dev" | "prod";

function readAppEnv(value = process.env.APP_ENV): AppEnv {
  if (!value || value === "prod") return "prod";
  if (value !== "dev") throw new Error(`APP_ENV must be "dev" or "prod", not "${value}".`);
  if (process.env.VERCEL_ENV === "production")
    throw new Error("APP_ENV=dev is for local development; production signs in with Google.");
  return "dev";
}

export const appEnv = readAppEnv();

const google =
  appEnv === "prod" && process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        prompt: "select_account" as const,
      }
    : undefined;

export const googleSignInEnabled = Boolean(google);

// On Vercel every deployment answers on several URLs: its own, its branch's and the production domain.
// Sign-in works on all of them; locally BETTER_AUTH_URL (http://localhost:3000) is the only origin.
const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter((host): host is string => Boolean(host))
  .map((host) => `https://${host}`);
const productionURL =
  process.env.VERCEL_PROJECT_PRODUCTION_URL &&
  `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
const baseURL =
  process.env.BETTER_AUTH_URL ??
  (process.env.VERCEL_ENV === "production" && productionURL ? productionURL : vercelOrigins[0]);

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
  baseURL,
  trustedOrigins: vercelOrigins,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  socialProviders: google ? { google } : {},
  // Only with APP_ENV=dev. Nobody can sign up from the login page; accounts come from `pnpm db:seed` or `pnpm user:add`.
  emailAndPassword: { enabled: appEnv === "dev", disableSignUp: true },
  session: { cookieCache: { enabled: false } },
  advanced: { database: { generateId: "uuid", joins: true } },
  databaseHooks: {
    user: {
      create: {
        // Only allowlisted emails get an account, and they start with the allowlisted role.
        before: async (user) => {
          const role = await allowlistRole(user.email);
          if (!role)
            throw new APIError("FORBIDDEN", { message: NOT_ALLOWED, code: "NOT_ALLOWLISTED" });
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
          if (!user || !role)
            throw new APIError("FORBIDDEN", { message: NOT_ALLOWED, code: "NOT_ALLOWLISTED" });
          if (user.role !== role)
            await db.update(schema.user).set({ role }).where(eq(schema.user.id, session.userId));
          return { data: session };
        },
      },
    },
  },
  plugins: [
    admin({ ac, roles, defaultRole: "editor", adminRoles: ["admin"] }),
    // Google only redirects back to the production URL. A preview deployment's sign-in goes through
    // production, which hands the Google profile back to the preview encrypted with BETTER_AUTH_SECRET,
    // so every environment needs the same secret. The preview then signs the person in on its own database.
    ...(google && productionURL ? [oAuthProxy({ productionURL })] : []),
    // Must stay last: lets server actions that call auth.api set cookies.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;

export { isStaffRole };
