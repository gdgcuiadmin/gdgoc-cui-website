import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";
import type { IncomingMessage, ServerResponse } from "node:http";

// In production, Vercel serves api/*.ts as functions. This mirrors that under
// `vite dev`: /api/<name> runs the exported method handler from api/<name>.ts.
function devApi(): Plugin {
  const toRequest = async (req: IncomingMessage) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
    }
    return new Request(new URL(req.url ?? "/", `http://${req.headers.host}`), {
      method: req.method,
      headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
  };

  const handle = async (server: ViteDevServer, req: IncomingMessage, res: ServerResponse) => {
    const name = new URL(req.url ?? "/", "http://localhost").pathname.match(/^\/api\/([\w-]+)$/)?.[1];
    if (!name) return false;
    const mod = await server.ssrLoadModule(`/api/${name}.ts`);
    const handler = mod[req.method ?? "GET"];
    if (typeof handler !== "function") {
      res.statusCode = 405;
      res.end();
      return true;
    }
    const response: Response = await handler(await toRequest(req));
    res.statusCode = response.status;
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(Buffer.from(await response.arrayBuffer()));
    return true;
  };

  return {
    name: "dev-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        handle(server, req, res).then((handled) => handled || next(), next);
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Server-only variables (GMAIL_*) for the dev API; Vercel provides them in production.
  if (mode === "development") {
    for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), ""))) {
      process.env[key] ??= value;
    }
  }

  return {
    plugins: [react(), devApi()],
  };
});
