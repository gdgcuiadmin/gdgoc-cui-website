"use server";

import { contactSchema } from "@/lib/contact";
import { DEFAULT_SENDER } from "@/lib/mail";
import { LINKS } from "@/lib/links";
import { getMailer } from "../mailer";

export type ContactResult = { ok: true } | { ok: false };

/** Public: emails a contact-form message to the club inbox, then sends the visitor a confirmation. */
export async function sendContactMessage(input: unknown): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const { name, email, subject, message } = parsed.data;

  const mailer = getMailer();
  const team = { name: DEFAULT_SENDER.name, email: LINKS.email };

  try {
    await mailer.send({
      sender: { name: `${name} (website)`, email: DEFAULT_SENDER.email, replyTo: email.toLowerCase() },
      recipient: team,
      content: { subject: `[Contact form] ${subject}`, text: `From: ${name} <${email}>\n\n${message}` },
    });
  } catch (error) {
    console.error(JSON.stringify({ msg: "contact message failed", error: String(error) }));
    return { ok: false };
  }

  // The message is already delivered; a failed confirmation shouldn't turn that into an error.
  try {
    await mailer.send({
      sender: { name: DEFAULT_SENDER.name, email: DEFAULT_SENDER.email },
      recipient: { name, email: email.toLowerCase() },
      content: {
        subject: "We got your message",
        text: `Hi ${name},\n\nThanks for writing to GDG on Campus COMSATS Lahore. We got your message and will reply to this email address.\n\nGDG on Campus COMSATS Lahore`,
      },
    });
  } catch (error) {
    console.error(JSON.stringify({ msg: "contact confirmation failed", error: String(error) }));
  }

  return { ok: true };
}
