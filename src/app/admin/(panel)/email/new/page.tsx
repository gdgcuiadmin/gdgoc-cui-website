import type { Metadata } from "next";

import PageHeader from "@/components/admin/PageHeader";
import { listCertificatesWithAttendees } from "@/server/queries/certificates";
import { requirePageRole } from "@/server/session";

import CampaignForm from "../CampaignForm";

export const metadata: Metadata = { title: "New campaign" };

export default async function NewCampaignPage() {
  await requirePageRole("editor");
  const certificates = await listCertificatesWithAttendees();
  return (
    <>
      <PageHeader
        title="New campaign"
        description="Saving doesn't send anything. You start sending from the campaign's page."
      />
      <CampaignForm certificates={certificates} />
    </>
  );
}
