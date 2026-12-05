import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { getCampaign } from "@/server/queries/campaigns";
import { requirePageRole } from "@/server/session";

import CampaignDetail from "./CampaignDetail";

export const metadata: Metadata = { title: "Campaign" };

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole("editor");
  const id = z.uuid().safeParse((await params).id);
  const campaign = id.success ? await getCampaign(id.data) : null;
  if (!campaign) notFound();
  return <CampaignDetail campaign={campaign} />;
}
