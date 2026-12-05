import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import PageHeader from "@/components/admin/PageHeader";
import { getResource, listResourceCategories } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import ResourceForm from "../ResourceForm";

export const metadata: Metadata = { title: "Edit resource" };

export default async function EditResourcePage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole("editor");
  const id = z.uuid().safeParse((await params).id);
  const [resource, categories] = id.success
    ? await Promise.all([getResource(id.data), listResourceCategories()])
    : [null, []];
  if (!resource) notFound();
  return (
    <>
      <PageHeader title={resource.name} />
      <ResourceForm resource={resource} categories={categories} />
    </>
  );
}
