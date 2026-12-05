// Database connection for one-off scripts. The app uses src/server/db/client.ts, which is server-only.
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { relations } from "../src/server/db/relations";
import { postgresUrl } from "../src/server/db/url";

export function connect() {
  const name = process.env.DATABASE_URL_UNPOOLED ? "DATABASE_URL_UNPOOLED" : "DATABASE_URL";
  const url = process.env[name];
  if (!url) throw new Error("Set DATABASE_URL first (.env or the shell).");
  if (!URL.canParse(url) || !/^postgres(ql)?:$/.test(new URL(url).protocol)) {
    // Only the start is shown: enough to spot quotes or a `psql '...'` wrapper, too short to reach the password.
    throw new Error(
      `${name} isn't a postgres:// URL. It starts with ${JSON.stringify(url.slice(0, 12))}.`,
    );
  }
  const pool = new Pool({ connectionString: postgresUrl(url) });
  return { db: drizzle({ client: pool, relations }), pool, url };
}

export const isLocalUrl = (url: string) =>
  ["localhost", "127.0.0.1", "::1", "[::1]"].includes(new URL(url).hostname);

// Drizzle wraps driver errors ("Failed query: …") and keeps the reason in `cause`; print the whole chain.
// Connection failures arrive as an AggregateError with an empty message, so fall back to its code and inner errors.
export function describeError(error: unknown): string {
  const lines: string[] = [];
  for (let e: unknown = error; e; e = e instanceof Error ? e.cause : undefined) {
    if (!(e instanceof Error)) {
      lines.push(String(e));
      break;
    }
    const code = (e as { code?: unknown }).code;
    const inner =
      e instanceof AggregateError
        ? e.errors.map((x: unknown) => (x instanceof Error ? x.message : String(x)))
        : [];
    lines.push(
      [e.message, typeof code === "string" ? `(${code})` : "", ...inner]
        .filter(Boolean)
        .join(" ") || e.name,
    );
  }
  return lines.join("\n  caused by: ");
}
