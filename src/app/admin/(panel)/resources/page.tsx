import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/admin/ui/button";
import { listResources } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import ResourcesTable from "./ResourcesTable";

export const metadata: Metadata = { title: "Resources" };

export default async function ResourcesPage() {
  await requirePageRole("editor");
  const resources = await listResources();
  return (
    <>
      <PageHeader
        title="Resources"
        description="Learning links on the home page, grouped by category. The section stays hidden until there's at least one."
        actions={
          <Button asChild>
            <Link href="/admin/resources/new">
              <Plus /> New resource
            </Link>
          </Button>
        }
      />
      <ResourcesTable resources={resources} />
    </>
  );
}
