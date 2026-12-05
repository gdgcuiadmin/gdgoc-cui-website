import "server-only";
import { sql } from "drizzle-orm";

import { db } from "../db/client";
import {
  campaigns,
  eventCertificates,
  events,
  galleryImages,
  resources,
  teamMembers,
} from "../db/schema";

export interface DashboardCounts {
  upcomingEvents: number;
  events: number;
  activeMembers: number;
  photos: number;
  resources: number;
  certificates: number;
  campaigns: number;
}

export async function getDashboardCounts(): Promise<DashboardCounts> {
  const { rows } = await db.execute<{ [K in keyof DashboardCounts]: number }>(sql`
    select
      (select count(*)::int from ${events} where ${events.status} = 'upcoming') as "upcomingEvents",
      (select count(*)::int from ${events}) as "events",
      (select count(*)::int from ${teamMembers} where ${teamMembers.active}) as "activeMembers",
      (select count(*)::int from ${galleryImages}) as "photos",
      (select count(*)::int from ${resources}) as "resources",
      (select count(*)::int from ${eventCertificates}) as "certificates",
      (select count(*)::int from ${campaigns}) as "campaigns"
  `);
  return rows[0]!;
}
