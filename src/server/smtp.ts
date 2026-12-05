// The Gmail SMTP sender. Not marked server-only so scripts/send-mail.ts can use it;
// the app goes through src/server/mailer.ts, which is.
import nodemailer from "nodemailer";

import { renderContent } from "../lib/mail/render";
import type { SendRequest } from "../lib/mail/schemas";

export interface GmailCredentials {
  user: string;
  pass: string;
}

export function credentialsFromEnv(
  env: Record<string, string | undefined> = process.env,
): GmailCredentials {
  const user = env.GMAIL_USER;
  const pass = env.GMAIL_APP_PASSWORD;
  if (!user || !pass) {
    throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be set");
  }
  return { user, pass };
}

/**
 * Gmail SMTP over implicit TLS (port 465). Gmail sends from the authenticated
 * account: a sender email that isn't that account or one of its verified
 * "Send mail as" aliases is rewritten to the account address.
 */
export function createMailer(credentials: GmailCredentials) {
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: credentials,
  });

  return {
    verify: () => transport.verify(),

    async send({ sender, content, recipient, attachment }: SendRequest): Promise<string> {
      const rendered = renderContent(content, recipient);
      const info = await transport.sendMail({
        from: { name: sender.name, address: sender.email },
        replyTo: sender.replyTo,
        to: { name: recipient.name, address: recipient.email },
        subject: rendered.subject,
        text: rendered.text,
        attachments: attachment && [
          {
            filename: attachment.filename,
            contentType: attachment.contentType,
            content: attachment.contentBase64,
            encoding: "base64",
          },
        ],
      });
      return info.messageId;
    },

    close: () => transport.close(),
  };
}

export type Mailer = ReturnType<typeof createMailer>;
