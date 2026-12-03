import "server-only";
import { createMailer, credentialsFromEnv, type Mailer } from "@gdgoc/mail/server";

let mailer: Mailer | undefined;

// One SMTP connection per server instance, opened on first send.
export function getMailer(): Mailer {
  mailer ??= createMailer(credentialsFromEnv());
  return mailer;
}
