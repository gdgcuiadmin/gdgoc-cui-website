import * as v from "valibot";

import {
  ContentSchema,
  EmailSchema,
  MAX_RECIPIENTS,
  RecipientSchema,
  SenderSchema,
} from "@/lib/mail";

// The campaign form. Built from the mail schemas in @/lib/mail, so the browser, the server action and the
// mail CLI agree on what a valid sender, message and recipient are. Reply-to may be left empty.

const FormSenderSchema = v.object({
  ...SenderSchema.entries,
  replyTo: v.union([v.literal(""), EmailSchema]),
});

// "" means the recipients come from a list; otherwise they're this certificate's attendees, and each
// email carries their certificate.
const CertificateIdSchema = v.optional(
  v.union([v.literal(""), v.pipe(v.string(), v.uuid("Pick a certificate."))]),
  "",
);

export const campaignFormSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.nonEmpty("Give the campaign a name."), v.maxLength(200)),
  sender: FormSenderSchema,
  content: ContentSchema,
  certificateId: CertificateIdSchema,
  recipients: v.pipe(
    v.array(RecipientSchema),
    v.minLength(1, "Add at least one recipient."),
    v.maxLength(MAX_RECIPIENTS, `A campaign can have at most ${MAX_RECIPIENTS} recipients.`),
  ),
});

export const testEmailSchema = v.object({
  sender: FormSenderSchema,
  content: ContentSchema,
  certificateId: CertificateIdSchema,
  sampleName: v.optional(v.string()),
});

export type CampaignFormInput = v.InferInput<typeof campaignFormSchema>;
export type CampaignFormOutput = v.InferOutput<typeof campaignFormSchema>;
