import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "../db/client";
import { campaignRecipients, campaigns } from "../db/schema";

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
  const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id)).limit(1);
  if (!campaign) return null;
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
  return { ...campaign, recipients };
}

export type CampaignListRow = Awaited<ReturnType<typeof listCampaigns>>[number];
export type CampaignDetail = NonNullable<Awaited<ReturnType<typeof getCampaign>>>;
