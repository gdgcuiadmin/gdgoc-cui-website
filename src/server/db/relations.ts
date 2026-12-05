import { defineRelations } from "drizzle-orm";

import * as schema from "./schema";
import { authRelations } from "./schema/auth";

const appRelations = defineRelations(schema, (r) => ({
  events: {
    gallery: r.many.galleryImages(),
    certificate: r.one.eventCertificates({ from: r.events.id, to: r.eventCertificates.eventId }),
  },
  galleryImages: {
    event: r.one.events({ from: r.galleryImages.eventId, to: r.events.id }),
  },
  eventCertificates: {
    event: r.one.events({ from: r.eventCertificates.eventId, to: r.events.id, optional: false }),
    attendees: r.many.certificateAttendees(),
  },
  certificateAttendees: {
    certificate: r.one.eventCertificates({
      from: r.certificateAttendees.certificateId,
      to: r.eventCertificates.id,
      optional: false,
    }),
  },
  campaigns: {
    recipients: r.many.campaignRecipients(),
    creator: r.one.user({ from: r.campaigns.createdBy, to: r.user.id }),
    certificate: r.one.eventCertificates({
      from: r.campaigns.certificateId,
      to: r.eventCertificates.id,
    }),
  },
  allowlist: {
    adder: r.one.user({ from: r.allowlist.addedBy, to: r.user.id }),
  },
  campaignRecipients: {
    campaign: r.one.campaigns({
      from: r.campaignRecipients.campaignId,
      to: r.campaigns.id,
      optional: false,
    }),
  },
}));

export const relations = { ...appRelations, ...authRelations };
