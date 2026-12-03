// Database connection for one-off scripts. The app uses src/server/db/client.ts, which is server-only.
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { relations } from "../src/server/db/relations";
import { postgresUrl } from "../src/server/db/url";

export function connect() {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL first (apps/web/.env or the shell).");
  const pool = new Pool({ connectionString: postgresUrl(url) });
  return { db: drizzle({ client: pool, relations }), pool, url };
}

export const isLocalUrl = (url: string) => ["localhost", "127.0.0.1", "::1", "[::1]"].includes(new URL(url).hostname);
