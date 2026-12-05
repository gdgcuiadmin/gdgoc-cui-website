import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import PageHeader from "@/components/admin/PageHeader";
import { getEvent } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import EventForm from "../EventForm";

export const metadata: Metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole("editor");
  const id = z.uuid().safeParse((await params).id);
  const event = id.success ? await getEvent(id.data) : null;
  if (!event) notFound();
  return (
    <>
      <PageHeader title={event.title} description="Changes go live on the site when you save." />
      <EventForm event={event} />
    </>
  );
}
