"use server";

import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as v from "valibot";

import { campaignFormSchema, testEmailSchema } from "@/lib/admin/campaign-schemas";
import { uuid } from "@/lib/admin/fields";
import { MAX_RECIPIENTS, type Attachment } from "@/lib/mail";

import { ActionError, parse, runAction } from "../action-utils";
import { certificateAttachment, type CertificateSource } from "../certificate-pdf";
import { db } from "../db/client";
import {
  campaignRecipients,
  campaigns,
  certificateAttendees,
  eventCertificates,
  events,
} from "../db/schema";
import { getMailer } from "../mailer";

function parseValibot<S extends v.GenericSchema>(schema: S, input: unknown): v.InferOutput<S> {
  const result = v.safeParse(schema, input);
  if (result.success) return result.output;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of result.issues)
    (fieldErrors[v.getDotPath(issue) ?? "form"] ??= []).push(issue.message);
  throw new ActionError("Some fields need fixing.", fieldErrors);
}

const errorMessage = (error: unknown) =>
  (error instanceof Error ? error.message : String(error)).slice(0, 500);

// The recipients of a certificate campaign are read here rather than taken from the browser, so they're
// exactly the people the certificate lists.
async function attendeesOf(certificateId: string) {
  const attendees = await db
    .select({ name: certificateAttendees.name, email: certificateAttendees.email })
    .from(certificateAttendees)
    .where(eq(certificateAttendees.certificateId, certificateId))
    .orderBy(asc(certificateAttendees.name));
  if (attendees.length === 0)
    throw new ActionError("That certificate has no attendees, or it no longer exists.");
  if (attendees.length > MAX_RECIPIENTS) {
    throw new ActionError(
      `That certificate has ${attendees.length} attendees. A campaign can have at most ${MAX_RECIPIENTS}, so send it as more than one.`,
    );
  }
  return attendees;
}

async function certificateSource(certificateId: string): Promise<CertificateSource> {
  const [source] = await db
    .select({ templateUrl: eventCertificates.templateUrl, eventTitle: events.title })
    .from(eventCertificates)
    .innerJoin(events, eq(events.id, eventCertificates.eventId))
    .where(eq(eventCertificates.id, certificateId))
    .limit(1);
  if (!source) throw new ActionError("That certificate no longer exists.");
  return source;
}

async function buildAttachment(source: CertificateSource, name: string): Promise<Attachment> {
  try {
    return await certificateAttachment(source, name);
  } catch (error) {
    throw new ActionError(`The certificate couldn't be built: ${errorMessage(error)}`);
  }
}

/** Saves the campaign and all its recipients in one transaction, as a draft. */
export async function createCampaign(input: unknown) {
  return runAction("editor", async (session) => {
    const values = parseValibot(campaignFormSchema, input);
    const certificateId = values.certificateId || null;
    const recipients = certificateId ? await attendeesOf(certificateId) : values.recipients;
    const id = await db.transaction(async (tx) => {
      const [campaign] = await tx
        .insert(campaigns)
        .values({
          name: values.name,
          senderName: values.sender.name,
          senderEmail: values.sender.email,
          replyTo: values.sender.replyTo || null,
          subject: values.content.subject,
          body: values.content.text,
          certificateId,
          totalCount: recipients.length,
          createdBy: session.user.id,
        })
        .returning({ id: campaigns.id });
      await tx
        .insert(campaignRecipients)
        .values(
          recipients.map((r) => ({ campaignId: campaign!.id, email: r.email, name: r.name })),
        );
      return campaign!.id;
    });
    revalidatePath("/admin/email");
    return { id };
  });
}

/**
 * Sends the draft message to the signed-in person, with "[Test]" in the subject. It's written as if to
 * the previewed recipient, and carries their certificate when the campaign attaches one.
 */
export async function sendTestEmail(input: unknown) {
  return runAction("editor", async (session) => {
    const { sender, content, certificateId, sampleName } = parseValibot(testEmailSchema, input);
    const recipient = { name: sampleName?.trim() || session.user.name, email: session.user.email };
    const attachment = certificateId
      ? await buildAttachment(await certificateSource(certificateId), recipient.name)
      : undefined;
    try {
      await getMailer().send({
        sender: { name: sender.name, email: sender.email, replyTo: sender.replyTo || undefined },
        content: { subject: `[Test] ${content.subject}`, text: content.text },
        recipient,
        attachment,
      });
    } catch (error) {
      throw new ActionError(`The test didn't send: ${errorMessage(error)}`);
    }
    return { to: recipient.email };
  });
}

async function setStatus(
  id: string,
  status: "sending" | "paused",
  from: ("draft" | "sending" | "paused" | "completed")[],
) {
  const [row] = await db
    .update(campaigns)
    .set({ status })
    .where(and(eq(campaigns.id, parse(uuid, id)), inArray(campaigns.status, from)))
    .returning({ id: campaigns.id });
  if (!row) throw new ActionError("This campaign can't do that right now. Reload the page.");
}

export async function startCampaign(id: string) {
  return runAction("editor", async () => {
    await setStatus(id, "sending", ["draft", "paused", "sending"]);
    return undefined;
  });
}

export async function pauseCampaign(id: string) {
  return runAction("editor", async () => {
    await setStatus(id, "paused", ["sending"]);
    return undefined;
  });
}

export type SendNextResult =
  | { done: true; reason: "finished" | "paused" }
  | { done: false; email: string; sent: boolean; error?: string };

/**
 * Sends to the next pending recipient. The browser calls this about once a second while a campaign
 * is sending. Claiming uses SKIP LOCKED, so two tabs (or two admins) never send to the same person.
 */
export async function sendNext(id: string) {
  return runAction<SendNextResult>("editor", async () => {
    const campaignId = parse(uuid, id);
    const [campaign] = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, campaignId))
      .limit(1);
    if (!campaign) throw new ActionError("This campaign no longer exists.");
    if (campaign.status !== "sending") return { done: true, reason: "paused" };

    const claimed = await db.execute<{ email: string; name: string }>(sql`
      update ${campaignRecipients}
      set status = 'sending', attempts = ${campaignRecipients.attempts} + 1, updated_at = now()
      where ${campaignRecipients.campaignId} = ${campaignId}
        and ${campaignRecipients.email} = (
          select ${campaignRecipients.email} from ${campaignRecipients}
          where ${campaignRecipients.campaignId} = ${campaignId} and ${campaignRecipients.status} = 'pending'
          order by ${campaignRecipients.email}
          limit 1
          for update skip locked
        )
      returning ${campaignRecipients.email}, ${campaignRecipients.name}
    `);
    const recipient = claimed.rows[0];

    if (!recipient) {
      // Nothing left to claim. Finish only when no other tab is mid-send.
      await db
        .update(campaigns)
        .set({ status: "completed" })
        .where(
          and(
            eq(campaigns.id, campaignId),
            eq(campaigns.status, "sending"),
            sql`not exists (select 1 from ${campaignRecipients} where ${campaignRecipients.campaignId} = ${campaignId} and ${campaignRecipients.status} in ('pending', 'sending'))`,
          ),
        );
      return { done: true, reason: "finished" };
    }

    // The mailer fills in {{name}} and {{email}} for this recipient; a certificate campaign attaches
    // their certificate. Either failing marks this recipient failed, to retry later.
    let messageId: string | null = null;
    let failure: string | null = null;
    try {
      const attachment = campaign.certificateId
        ? await buildAttachment(await certificateSource(campaign.certificateId), recipient.name)
        : undefined;
      messageId = await getMailer().send({
        sender: {
          name: campaign.senderName,
          email: campaign.senderEmail,
          replyTo: campaign.replyTo ?? undefined,
        },
        content: { subject: campaign.subject, text: campaign.body },
        recipient,
        attachment,
      });
    } catch (error) {
      failure = errorMessage(error);
    }

    const sent = messageId !== null;
    await db.transaction(async (tx) => {
      await tx
        .update(campaignRecipients)
        .set({
          status: sent ? "sent" : "failed",
          messageId,
          error: failure,
          sentAt: sent ? new Date() : null,
        })
        .where(
          and(
            eq(campaignRecipients.campaignId, campaignId),
            eq(campaignRecipients.email, recipient.email),
          ),
        );
      await tx
        .update(campaigns)
        .set(
          sent
            ? { sentCount: sql`${campaigns.sentCount} + 1` }
            : { failedCount: sql`${campaigns.failedCount} + 1` },
        )
        .where(eq(campaigns.id, campaignId));
    });
    return { done: false, email: recipient.email, sent, error: failure ?? undefined };
  });
}

/** Puts failed recipients, and any left mid-send by a closed tab, back in the queue. Only while paused. */
export async function retryCampaign(id: string) {
  return runAction("editor", async () => {
    const campaignId = parse(uuid, id);
    return db.transaction(async (tx) => {
      const [campaign] = await tx
        .select({ status: campaigns.status })
        .from(campaigns)
        .where(eq(campaigns.id, campaignId))
        .for("update");
      if (!campaign) throw new ActionError("This campaign no longer exists.");
      if (campaign.status === "sending")
        throw new ActionError("Pause the campaign before retrying.");
      const reset = await tx
        .update(campaignRecipients)
        .set({ status: "pending", error: null })
        .where(
          and(
            eq(campaignRecipients.campaignId, campaignId),
            inArray(campaignRecipients.status, ["failed", "sending"]),
          ),
        )
        .returning({ email: campaignRecipients.email });
      const [{ failed }] = (
        await tx.execute<{ failed: number }>(
          sql`select count(*)::int as failed from ${campaignRecipients} where ${campaignRecipients.campaignId} = ${campaignId} and ${campaignRecipients.status} = 'failed'`,
        )
      ).rows as [{ failed: number }];
      await tx
        .update(campaigns)
        .set({ failedCount: failed, status: reset.length > 0 ? "paused" : campaign.status })
        .where(eq(campaigns.id, campaignId));
      return { queued: reset.length };
    });
  });
}

export async function deleteCampaign(id: string) {
  return runAction("editor", async () => {
    const [row] = await db
      .delete(campaigns)
      .where(
        and(
          eq(campaigns.id, parse(uuid, id)),
          inArray(campaigns.status, ["draft", "paused", "completed"]),
        ),
      )
      .returning({ id: campaigns.id });
    if (!row) throw new ActionError("Pause the campaign before deleting it.");
    revalidatePath("/admin/email");
    return undefined;
  });
}
