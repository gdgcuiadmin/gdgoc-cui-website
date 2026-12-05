// Send a plain-text email to every row of a CSV (name,email) from the terminal.
//
//   pnpm mail:send recipients.csv --subject "Hi {{name}}" --body body.txt
//   pnpm mail:send recipients.csv --subject "Hi {{name}}" --body body.txt --send
//
// Without --send it only validates and prints. Credentials come from .env (see .env.example).

import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";

import * as v from "valibot";

import {
  ContentSchema,
  DEFAULT_SENDER,
  MAX_RECIPIENTS,
  SenderSchema,
  formatIssues,
  parseCsv,
  parseRecipientRows,
} from "../src/lib/mail";
import { createMailer, credentialsFromEnv } from "../src/server/smtp";

const DELAY_MS = 1000;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    subject: { type: "string" },
    body: { type: "string" },
    "from-name": { type: "string", default: DEFAULT_SENDER.name },
    "from-email": { type: "string" },
    "reply-to": { type: "string" },
    send: { type: "boolean", default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  const [csvPath] = positionals;
  if (!csvPath || !values.subject || !values.body) {
    fail(
      "Usage: pnpm mail:send <recipients.csv> --subject <text> --body <file> [--from-name] [--from-email] [--reply-to] [--send]",
    );
  }

  const content = v.safeParse(ContentSchema, {
    subject: values.subject,
    text: await readFile(values.body, "utf8"),
  });
  if (!content.success) fail(formatIssues(content.issues).join("\n"));

  const { recipients, rejected } = parseRecipientRows(parseCsv(await readFile(csvPath, "utf8")));
  console.log(`${recipients.length} valid recipients, ${rejected.length} rejected.`);
  rejected.forEach((r) => console.log(`  row ${r.row} (${r.value}): ${r.reason}`));
  if (recipients.length > MAX_RECIPIENTS) fail(`More than ${MAX_RECIPIENTS} recipients.`);

  if (!values.send) {
    recipients.forEach((r) => console.log(`  would send to ${r.name} <${r.email}>`));
    console.log("Dry run. Pass --send to send.");
    process.exit(0);
  }

  const credentials = credentialsFromEnv();
  const sender = v.safeParse(SenderSchema, {
    name: values["from-name"],
    email: values["from-email"] ?? credentials.user,
    replyTo: values["reply-to"],
  });
  if (!sender.success) fail(formatIssues(sender.issues).join("\n"));

  const mailer = createMailer(credentials);
  await mailer.verify();

  let failed = 0;
  for (const [i, recipient] of recipients.entries()) {
    const tag = `[${i + 1}/${recipients.length}]`;
    try {
      await mailer.send({ sender: sender.output, content: content.output, recipient });
      console.log(`${tag} sent ${recipient.email}`);
    } catch (err) {
      failed++;
      console.error(`${tag} FAILED ${recipient.email}: ${(err as Error).message}`);
    }
    if (i < recipients.length - 1) await sleep(DELAY_MS);
  }
  mailer.close();

  console.log(`Done. sent=${recipients.length - failed} failed=${failed}`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => fail((err as Error).message));
