// POST /api/send: sends one email to one recipient.
// The admin panel calls this once per recipient, so each call stays well inside
// the function time limit. Requires a Firebase ID token from a signed-in admin.

import { createRemoteJWKSet, jwtVerify } from "jose";
import * as v from "valibot";
import {
  SendRequestSchema,
  createMailer,
  credentialsFromEnv,
  formatIssues,
  type Mailer,
} from "@gdgoc/mail/server";

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

let mailer: Mailer | undefined;

const json = (status: number, body: unknown) =>
  Response.json(body, { status });

async function verifyFirebaseToken(request: Request) {
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error("VITE_FIREBASE_PROJECT_ID is not set");

  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
    });
    return payload;
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  const user = await verifyFirebaseToken(request);
  if (!user) return json(401, { error: "Not signed in" });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: "Body must be JSON" });
  }

  const parsed = v.safeParse(SendRequestSchema, body);
  if (!parsed.success) {
    return json(400, { error: formatIssues(parsed.issues).join("; ") });
  }

  try {
    mailer ??= createMailer(credentialsFromEnv());
    const messageId = await mailer.send(parsed.output);
    return json(200, { messageId });
  } catch (err) {
    console.error("send failed", err);
    return json(502, { error: (err as Error).message });
  }
}
