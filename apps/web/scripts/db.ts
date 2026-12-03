// Database connection for one-off scripts. The app uses src/server/db/client.ts, which is server-only.
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { relations } from "../src/server/db/relations";
import { postgresUrl } from "../src/server/db/url";

export function connect() {
  const name = process.env.DATABASE_URL_UNPOOLED ? "DATABASE_URL_UNPOOLED" : "DATABASE_URL";
  const url = process.env[name];
  if (!url) throw new Error("Set DATABASE_URL first (apps/web/.env or the shell).");
  if (!URL.canParse(url) || !/^postgres(ql)?:$/.test(new URL(url).protocol)) {
    // Only the start is shown: enough to spot quotes or a `psql '...'` wrapper, too short to reach the password.
    throw new Error(`${name} isn't a postgres:// URL. It starts with ${JSON.stringify(url.slice(0, 12))}.`);
  }
  const pool = new Pool({ connectionString: postgresUrl(url) });
  return { db: drizzle({ client: pool, relations }), pool, url };
}

export const isLocalUrl = (url: string) => ["localhost", "127.0.0.1", "::1", "[::1]"].includes(new URL(url).hostname);
