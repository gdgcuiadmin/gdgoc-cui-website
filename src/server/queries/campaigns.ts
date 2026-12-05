import "server-only";
import { asc, desc, eq } from "drizzle-orm";

import { db } from "../db/client";
import { campaignRecipients, campaigns, eventCertificates, events } from "../db/schema";

export const listCampaigns = () =>
  db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      status: campaigns.status,
      subject: campaigns.subject,
      totalCount: campaigns.totalCount,
      sentCount: campaigns.sentCount,
      failedCount: campaigns.failedCount,
      createdAt: campaigns.createdAt,
    })
    .from(campaigns)
    .orderBy(desc(campaigns.createdAt));

export async function getCampaign(id: string) {
  const [row] = await db
    .select({ campaign: campaigns, certificateTitle: events.title })
    .from(campaigns)
    .leftJoin(eventCertificates, eq(eventCertificates.id, campaigns.certificateId))
    .leftJoin(events, eq(events.id, eventCertificates.eventId))
    .where(eq(campaigns.id, id))
    .limit(1);
  if (!row) return null;
  const { campaign, certificateTitle } = row;
  const recipients = await db
    .select({
      email: campaignRecipients.email,
      name: campaignRecipients.name,
      status: campaignRecipients.status,
      attempts: campaignRecipients.attempts,
      error: campaignRecipients.error,
      sentAt: campaignRecipients.sentAt,
    })
    .from(campaignRecipients)
    .where(eq(campaignRecipients.campaignId, id))
    .orderBy(asc(campaignRecipients.email));
  return { ...campaign, certificateTitle, recipients };
}

export type CampaignListRow = Awaited<ReturnType<typeof listCampaigns>>[number];
export type CampaignDetail = NonNullable<Awaited<ReturnType<typeof getCampaign>>>;
