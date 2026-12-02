import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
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
    certificate: r.one.eventCertificates({ from: r.certificateAttendees.certificateId, to: r.eventCertificates.id, optional: false }),
  },
  campaigns: {
    recipients: r.many.campaignRecipients(),
  },
  campaignRecipients: {
    campaign: r.one.campaigns({ from: r.campaignRecipients.campaignId, to: r.campaigns.id, optional: false }),
  },
}));
