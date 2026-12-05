import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/admin/ui/button";
import { listMembers } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import TeamTable from "./TeamTable";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  await requirePageRole("editor");
  const members = await listMembers();
  return (
    <>
      <PageHeader
        title="Team"
        description="The lead gets the big section at the top of /team. Active members appear below it, in order."
        actions={
          <Button asChild>
            <Link href="/admin/team/new">
              <Plus /> New member
            </Link>
          </Button>
        }
      />
      <TeamTable members={members} />
    </>
  );
}
