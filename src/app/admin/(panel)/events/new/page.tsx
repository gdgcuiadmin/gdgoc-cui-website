import type { Metadata } from "next";

import PageHeader from "@/components/admin/PageHeader";
import { requirePageRole } from "@/server/session";

import EventForm from "../EventForm";

export const metadata: Metadata = { title: "New event" };

export default async function NewEventPage() {
  await requirePageRole("editor");
  return (
    <>
      <PageHeader title="New event" />
      <EventForm event={null} />
    </>
  );
}
