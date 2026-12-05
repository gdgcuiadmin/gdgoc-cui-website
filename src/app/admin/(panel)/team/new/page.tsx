import type { Metadata } from "next";

import PageHeader from "@/components/admin/PageHeader";
import { listMembers } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import MemberForm from "../MemberForm";

export const metadata: Metadata = { title: "New member" };

export default async function NewMemberPage() {
  await requirePageRole("editor");
  const lead = (await listMembers()).find((m) => m.isLead);
  return (
    <>
      <PageHeader title="New member" />
      <MemberForm member={null} currentLead={lead?.name ?? null} />
    </>
  );
}
