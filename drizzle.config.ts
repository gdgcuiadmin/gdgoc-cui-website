import { defineConfig } from "drizzle-kit";

import { postgresUrl } from "./src/server/db/url";

// Migrations need a direct connection; Neon's pooled URL can't run DDL reliably.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url)
  throw new Error(
    "Set DATABASE_URL (and DATABASE_URL_UNPOOLED on Neon) before running drizzle-kit.",
  );

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url: postgresUrl(url) },
});
