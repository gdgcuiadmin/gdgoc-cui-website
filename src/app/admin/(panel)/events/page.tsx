import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/admin/ui/button";
import { listEvents } from "@/server/queries/content";
import { requirePageRole } from "@/server/session";

import EventsTable from "./EventsTable";

export const metadata: Metadata = { title: "Events" };

export default async function EventsPage() {
  await requirePageRole("editor");
  const events = await listEvents();
  return (
    <>
      <PageHeader
        title="Events"
        description="Upcoming events show on the home page until their date passes. Completed ones move to past events."
        actions={
          <Button asChild>
            <Link href="/admin/events/new">
              <Plus /> New event
            </Link>
          </Button>
        }
      />
      <EventsTable events={events} />
    </>
  );
}
