import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/admin/ui/button";
import { listCampaigns } from "@/server/queries/campaigns";
import { requirePageRole } from "@/server/session";

import CampaignsTable from "./CampaignsTable";

export const metadata: Metadata = { title: "Email" };

export default async function EmailPage() {
  await requirePageRole("editor");
  const campaigns = await listCampaigns();
  return (
    <>
      <PageHeader
        title="Email"
        description="Plain-text campaigns sent from the club's Gmail, one recipient a second. Gmail allows about 500 a day, so a campaign is capped at 450."
        actions={
          <Button asChild>
            <Link href="/admin/email/new">
              <Plus /> New campaign
            </Link>
          </Button>
        }
      />
      <CampaignsTable campaigns={campaigns} />
    </>
  );
}
