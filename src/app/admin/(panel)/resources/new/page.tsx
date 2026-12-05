import type { Metadata } from "next";

import PageHeader from "@/components/admin/PageHeader";
import { listResourceCategories } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import ResourceForm from "../ResourceForm";

export const metadata: Metadata = { title: "New resource" };

export default async function NewResourcePage() {
  await requirePageRole("editor");
  return (
    <>
      <PageHeader title="New resource" />
      <ResourceForm resource={null} categories={await listResourceCategories()} />
    </>
  );
}
