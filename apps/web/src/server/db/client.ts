import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { relations } from "./relations";
import { postgresUrl } from "./url";

function createPool() {
  const connectionString = postgresUrl(process.env.DATABASE_URL);
  // Not thrown here: `next build` imports this module even for routes that never query.
  if (!connectionString) {
    console.error("DATABASE_URL is not set. Copy apps/web/.env.example to apps/web/.env and start Postgres with `docker compose up -d --wait`.");
  }
  const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 5_000 });
  // On Vercel Fluid compute, lets idle clients close before the function suspends.
  attachDatabasePool(pool);
  return pool;
}

// One pool per server process; dev hot reloads reuse it instead of opening new connections.
const globalForDb = globalThis as unknown as { pool?: Pool };
const pool = globalForDb.pool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle({ client: pool, relations });
export type Db = typeof db;
