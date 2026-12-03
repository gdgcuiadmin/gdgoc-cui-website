import * as v from "valibot";

// Gmail allows ~500 recipients per rolling 24 hours on a regular account.
export const MAX_RECIPIENTS = 450;

export const DEFAULT_SENDER = {
  name: "GDG on Campus COMSATS Lahore",
  email: "gdsc.cuilahore@gmail.com",
} as const;

export const EmailSchema = v.pipe(
  v.string(),
  v.trim(),
  v.toLowerCase(),
  v.nonEmpty("Email is required"),
  v.email("Invalid email address"),
);

const requiredText = (label: string, max: number) =>
  v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(`${label} is required`),
    v.maxLength(max, `${label} must be at most ${max} characters`),
  );

export const SenderSchema = v.object({
  name: requiredText("Sender name", 100),
  email: EmailSchema,
  replyTo: v.optional(EmailSchema),
});

export const RecipientSchema = v.object({
  name: requiredText("Name", 200),
  email: EmailSchema,
});

export const ContentSchema = v.object({
  subject: requiredText("Subject", 200),
  text: requiredText("Message", 50_000),
});

export const CampaignInputSchema = v.object({
  name: requiredText("Campaign name", 200),
  sender: SenderSchema,
  content: ContentSchema,
  recipients: v.pipe(
    v.array(RecipientSchema),
    v.minLength(1, "Add at least one recipient"),
    v.maxLength(
      MAX_RECIPIENTS,
      `A campaign can have at most ${MAX_RECIPIENTS} recipients`,
    ),
  ),
});

// Keeps a send small enough for any request body limit (Vercel functions take 4.5 MB); base64 adds a third.
export const MAX_ATTACHMENT_BASE64_LENGTH = 4_000_000;

export const AttachmentSchema = v.object({
  filename: requiredText("Attachment filename", 200),
  contentType: requiredText("Attachment type", 100),
  contentBase64: v.pipe(
    v.string(),
    v.nonEmpty("Attachment is empty"),
    v.maxLength(MAX_ATTACHMENT_BASE64_LENGTH, "Attachment is too large to send"),
    v.base64("Attachment must be base64"),
  ),
});

// Body of a single send: one recipient per request.
export const SendRequestSchema = v.object({
  sender: SenderSchema,
  content: ContentSchema,
  recipient: RecipientSchema,
  attachment: v.optional(AttachmentSchema),
});

export type Sender = v.InferOutput<typeof SenderSchema>;
export type Recipient = v.InferOutput<typeof RecipientSchema>;
export type Content = v.InferOutput<typeof ContentSchema>;
export type Attachment = v.InferOutput<typeof AttachmentSchema>;
export type CampaignInput = v.InferOutput<typeof CampaignInputSchema>;
export type SendRequest = v.InferOutput<typeof SendRequestSchema>;

/** Flattens valibot issues into readable "path: message" strings. */
export function formatIssues(issues: readonly v.BaseIssue<unknown>[]): string[] {
  return issues.map((issue) => {
    const path = v.getDotPath(issue);
    return path ? `${path}: ${issue.message}` : issue.message;
  });
}
