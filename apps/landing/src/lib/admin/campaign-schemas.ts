import { ContentSchema, EmailSchema, MAX_RECIPIENTS, RecipientSchema, SenderSchema } from "@gdgoc/mail";
import * as v from "valibot";

// The campaign form. Built from @gdgoc/mail's schemas, so the browser, the server action and the
// mail CLI agree on what a valid sender, message and recipient are. Reply-to may be left empty.

const FormSenderSchema = v.object({
  ...SenderSchema.entries,
  replyTo: v.union([v.literal(""), EmailSchema]),
});

export const campaignFormSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.nonEmpty("Give the campaign a name."), v.maxLength(200)),
  sender: FormSenderSchema,
  content: ContentSchema,
  recipients: v.pipe(
    v.array(RecipientSchema),
    v.minLength(1, "Add at least one recipient."),
    v.maxLength(MAX_RECIPIENTS, `A campaign can have at most ${MAX_RECIPIENTS} recipients.`),
  ),
});

export const testEmailSchema = v.object({ sender: FormSenderSchema, content: ContentSchema, sampleName: v.optional(v.string()) });

export type CampaignFormInput = v.InferInput<typeof campaignFormSchema>;
export type CampaignFormOutput = v.InferOutput<typeof campaignFormSchema>;
