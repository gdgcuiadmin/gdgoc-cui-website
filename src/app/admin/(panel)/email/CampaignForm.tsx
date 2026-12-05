"use client";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { FlaskConical, Paperclip } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import Field from "@/components/admin/Field";
import FormFooter from "@/components/admin/FormFooter";
import FormSection from "@/components/admin/FormSection";
import PeopleImport from "@/components/admin/PeopleImport";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";
import { Textarea } from "@/components/admin/ui/textarea";
import { useActionSubmit } from "@/components/admin/use-action-form";
import { cn } from "@/components/admin/utils";
import { campaignFormSchema, type CampaignFormInput } from "@/lib/admin/campaign-schemas";
import { DEFAULT_SENDER, MAX_RECIPIENTS, PLACEHOLDERS, renderContent } from "@/lib/mail";
import { createCampaign, sendTestEmail } from "@/server/actions/campaigns";
import type { CertificateWithAttendees } from "@/server/queries/certificates";

const DEFAULTS: CampaignFormInput = {
  name: "",
  sender: { name: DEFAULT_SENDER.name, email: DEFAULT_SENDER.email, replyTo: "" },
  content: { subject: "", text: "" },
  certificateId: "",
  recipients: [],
};

const SOURCES = { list: "A list of people", certificate: "Certificate attendees" } as const;
type Source = keyof typeof SOURCES;

export default function CampaignForm({
  certificates,
}: {
  certificates: CertificateWithAttendees[];
}) {
  const form = useForm({ resolver: valibotResolver(campaignFormSchema), defaultValues: DEFAULTS });
  const { register, control, formState, watch, getValues, setValue, trigger } = form;
  const { errors } = formState;
  const [testing, setTesting] = useState(false);
  const [source, setSource] = useState<Source>("list");
  const [previewEmail, setPreviewEmail] = useState("");
  const certificate = certificates.find((c) => c.id === watch("certificateId"));

  const changeSource = (next: Source) => {
    setSource(next);
    setValue("certificateId", "");
    setValue("recipients", []);
  };

  // A certificate campaign goes to everyone on that certificate, each with their own copy attached.
  const pickCertificate = (id: string) => {
    const picked = certificates.find((c) => c.id === id);
    setValue("certificateId", id);
    setValue("recipients", picked?.attendees ?? [], { shouldValidate: formState.isSubmitted });
  };
  const onSubmit = useActionSubmit(form, createCampaign, {
    success: "Campaign saved as a draft. Start sending when you're ready.",
    redirectTo: ({ id }) => `/admin/email/${id}`,
  });

  const content = watch("content");
  const recipients = watch("recipients");
  // The previewed recipient; falls back to the first when the pick is no longer in the list.
  const sample = recipients.find((r) => r.email === previewEmail) ?? recipients[0];
  const preview =
    sample && (content.subject || content.text) ? renderContent(content, sample) : null;

  const sendTest = async () => {
    if (!(await trigger(["sender", "content"]))) return;
    setTesting(true);
    const values = getValues();
    const result = await sendTestEmail({
      sender: values.sender,
      content: values.content,
      certificateId: values.certificateId,
      sampleName: sample?.name,
    });
    setTesting(false);
    if (result.ok)
      toast.success(
        sample
          ? `Test sent to ${result.data.to}, written as if to ${sample.name}.`
          : `Test sent to ${result.data.to}.`,
      );
    else toast.error(result.error);
  };

  return (
    <form className="mt-10" noValidate onSubmit={(e) => void onSubmit(e)}>
      <FormSection title="Campaign">
        <Field
          label="Name"
          htmlFor="name"
          hint="Only shown here in the admin."
          error={errors.name?.message}
        >
          <Input id="name" aria-invalid={Boolean(errors.name)} {...register("name")} />
        </Field>
      </FormSection>

      <FormSection
        title="Sender"
        description="Gmail sends from the account the server signs in with. Another sender email only works if it's a verified “Send mail as” alias of that account."
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Sender name" htmlFor="senderName" error={errors.sender?.name?.message}>
            <Input id="senderName" {...register("sender.name")} />
          </Field>
          <Field label="Sender email" htmlFor="senderEmail" error={errors.sender?.email?.message}>
            <Input id="senderEmail" type="email" {...register("sender.email")} />
          </Field>
        </div>
        <Field
          label="Reply-to"
          htmlFor="replyTo"
          hint="Optional. Where replies go if not the sender."
          error={errors.sender?.replyTo?.message}
        >
          <Input id="replyTo" type="email" {...register("sender.replyTo")} />
        </Field>
      </FormSection>

      <FormSection
        title="Recipients"
        description={
          source === "certificate"
            ? "Everyone on an event's certificate list, each with their certificate attached as a PDF: the same file the public certificates page downloads."
            : `Up to ${MAX_RECIPIENTS}. Upload a sheet with name and email columns, or paste one person per line.`
        }
      >
        {certificates.length > 0 && (
          <div
            className="inline-flex rounded-md border p-0.5 text-sm"
            role="group"
            aria-label="Who to send to"
          >
            {(Object.keys(SOURCES) as Source[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={source === s}
                onClick={() => changeSource(s)}
                className={cn(
                  "rounded-[5px] px-3 py-1 text-muted-foreground",
                  source === s && "bg-secondary font-medium text-foreground",
                )}
              >
                {SOURCES[s]}
              </button>
            ))}
          </div>
        )}
        {source === "certificate" ? (
          <Field
            label="Certificate"
            htmlFor="certificateId"
            error={
              errors.certificateId?.message ??
              errors.recipients?.message ??
              errors.recipients?.root?.message
            }
          >
            <Select value={certificate?.id ?? ""} onValueChange={pickCertificate}>
              <SelectTrigger
                id="certificateId"
                className="w-full"
                aria-invalid={Boolean(errors.recipients)}
              >
                <SelectValue placeholder="Choose an event" />
              </SelectTrigger>
              <SelectContent>
                {certificates.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.eventTitle} ({c.attendees.length}{" "}
                    {c.attendees.length === 1 ? "attendee" : "attendees"})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {certificate && certificate.attendees.length > MAX_RECIPIENTS && (
              <p className="text-sm text-destructive">
                That&rsquo;s over the limit of {MAX_RECIPIENTS} people per campaign.
              </p>
            )}
          </Field>
        ) : (
          <Field
            label="Recipient list"
            error={errors.recipients?.message ?? errors.recipients?.root?.message}
          >
            <Controller
              control={control}
              name="recipients"
              render={({ field }) => (
                <PeopleImport
                  allowPaste
                  max={MAX_RECIPIENTS}
                  onChange={field.onChange}
                  invalid={Boolean(errors.recipients)}
                />
              )}
            />
          </Field>
        )}
      </FormSection>

      <FormSection
        title="Message"
        description={`Plain text. ${PLACEHOLDERS.map((p) => `{{${p}}}`).join(" and ")} are replaced for each person.`}
      >
        <Field label="Subject" htmlFor="subject" error={errors.content?.subject?.message}>
          <Input
            id="subject"
            aria-invalid={Boolean(errors.content?.subject)}
            {...register("content.subject")}
          />
        </Field>
        <Field label="Body" htmlFor="body" error={errors.content?.text?.message}>
          <Textarea
            id="body"
            rows={14}
            className="font-mono text-sm"
            placeholder={"Hi {{name}},\n\n…"}
            aria-invalid={Boolean(errors.content?.text)}
            {...register("content.text")}
          />
        </Field>
        {preview && sample && (
          <div className="rounded-lg border bg-muted/40 p-4 text-sm">
            {recipients.length > 1 ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <label htmlFor="previewRecipient">As this person will see it</label>
                <Select value={sample.email} onValueChange={setPreviewEmail}>
                  <SelectTrigger
                    id="previewRecipient"
                    size="sm"
                    className="max-w-full bg-background"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {recipients.map((r) => (
                      <SelectItem key={r.email} value={r.email}>
                        {r.name} &lt;{r.email}&gt;
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">As {sample.email} will see it</p>
            )}
            <p className="mt-2 font-medium">{preview.subject || "(no subject)"}</p>
            <pre className="mt-2 font-sans whitespace-pre-wrap text-muted-foreground">
              {preview.text}
            </pre>
            {certificate && (
              <p className="mt-3 flex items-center gap-1.5 border-t pt-3 text-xs text-muted-foreground">
                <Paperclip className="size-3.5" aria-hidden="true" /> Attached:{" "}
                {certificate.eventTitle} certificate for {sample.name} (PDF)
              </p>
            )}
          </div>
        )}
        <div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void sendTest()}
            disabled={testing}
          >
            <FlaskConical /> {testing ? "Sending test…" : "Send a test to me"}
          </Button>
        </div>
      </FormSection>

      <FormFooter
        cancelHref="/admin/email"
        submitting={formState.isSubmitting}
        submitLabel="Save campaign"
      />
    </form>
  );
}
