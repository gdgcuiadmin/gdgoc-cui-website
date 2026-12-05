import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import PageHeader from "@/components/admin/PageHeader";
import { listMembers } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import MemberForm from "../MemberForm";

export const metadata: Metadata = { title: "Edit member" };

export default async function EditMemberPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole("editor");
  const id = z.uuid().safeParse((await params).id);
  const members = id.success ? await listMembers() : [];
  const member = members.find((m) => m.id === id.data);
  if (!member) notFound();
  const lead = members.find((m) => m.isLead);
  return (
    <>
      <PageHeader title={member.name} description="Changes go live on /team when you save." />
      <MemberForm member={member} currentLead={lead?.name ?? null} />
    </>
  );
}
