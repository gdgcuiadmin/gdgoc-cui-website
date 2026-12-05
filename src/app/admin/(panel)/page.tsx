import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import PageHeader from "@/components/admin/PageHeader";
import { getDashboardCounts } from "@/server/queries/dashboard";
import { requirePageRole } from "@/server/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const { user } = await requirePageRole("editor");
  const counts = await getDashboardCounts();
  const firstName = user.name.split(/\s+/)[0] ?? user.name;

  const tiles = [
    {
      href: "/admin/events",
      label: "Events",
      value: counts.events,
      note: `${counts.upcomingEvents} upcoming`,
      tone: "bg-brand-blue",
    },
    {
      href: "/admin/team",
      label: "Team",
      value: counts.activeMembers,
      note: "active members",
      tone: "bg-brand-red",
    },
    {
      href: "/admin/gallery",
      label: "Gallery",
      value: counts.photos,
      note: "photos",
      tone: "bg-brand-yellow",
    },
    {
      href: "/admin/resources",
      label: "Resources",
      value: counts.resources,
      note: "links",
      tone: "bg-brand-green",
    },
    {
      href: "/admin/certificates",
      label: "Certificates",
      value: counts.certificates,
      note: "events with certificates",
      tone: "bg-brand-blue",
    },
    {
      href: "/admin/email",
      label: "Email",
      value: counts.campaigns,
      note: "campaigns",
      tone: "bg-brand-red",
    },
  ];

  return (
    <>
      <PageHeader
        title={`Hi, ${firstName}.`}
        description="Everything you change here shows up on the public site straight away."
      />
      <ul className="mt-10 grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((tile) => (
          <li key={tile.href} className="bg-card">
            <Link
              href={tile.href}
              className="group relative flex h-full flex-col p-6 transition-colors hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:outline-none"
            >
              <span
                className={`absolute top-0 left-6 h-1 w-8 rounded-b-full ${tile.tone}`}
                aria-hidden="true"
              />
              <span className="flex items-center justify-between text-sm font-medium text-muted-foreground">
                {tile.label}
                <ArrowUpRight
                  className="size-4 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  aria-hidden="true"
                />
              </span>
              <span className="mt-3 text-4xl font-semibold tracking-tight tabular-nums">
                {tile.value}
              </span>
              <span className="mt-1 text-sm text-muted-foreground">{tile.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
