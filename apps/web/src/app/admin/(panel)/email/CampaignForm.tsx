"use client";

import { valibotResolver } from "@hookform/resolvers/valibot";
import { DEFAULT_SENDER, MAX_RECIPIENTS, PLACEHOLDERS, renderContent } from "@gdgoc/mail";
import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import Field from "@/components/admin/Field";
import FormFooter from "@/components/admin/FormFooter";
import FormSection from "@/components/admin/FormSection";
import PeopleImport from "@/components/admin/PeopleImport";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { Textarea } from "@/components/admin/ui/textarea";
import { useActionSubmit } from "@/components/admin/use-action-form";
import { campaignFormSchema, type CampaignFormInput } from "@/lib/admin/campaign-schemas";
import { createCampaign, sendTestEmail } from "@/server/actions/campaigns";

const DEFAULTS: CampaignFormInput = {
  name: "",
  sender: { name: DEFAULT_SENDER.name, email: DEFAULT_SENDER.email, replyTo: "" },
  content: { subject: "", text: "" },
  recipients: [],
};

export default function CampaignForm() {
  const form = useForm({ resolver: valibotResolver(campaignFormSchema), defaultValues: DEFAULTS });
  const { register, control, formState, watch, getValues, trigger } = form;
  const { errors } = formState;
  const [testing, setTesting] = useState(false);
  const onSubmit = useActionSubmit(form, createCampaign, {
    success: "Campaign saved as a draft. Start sending when you're ready.",
    redirectTo: ({ id }) => `/admin/email/${id}`,
  });

  const content = watch("content");
  const first = watch("recipients")[0];
  const preview = first && (content.subject || content.text) ? renderContent(content, first) : null;

  const sendTest = async () => {
    if (!(await trigger(["sender", "content"]))) return;
    setTesting(true);
    const values = getValues();
    const result = await sendTestEmail({ sender: values.sender, content: values.content, sampleName: values.recipients[0]?.name });
    setTesting(false);
    if (result.ok) toast.success(`Test sent to ${result.data.to}.`);
    else toast.error(result.error);
  };

  return (
    <form className="mt-10" noValidate onSubmit={(e) => void onSubmit(e)}>
      <FormSection title="Campaign">
        <Field label="Name" htmlFor="name" hint="Only shown here in the admin." error={errors.name?.message}>
          <Input id="name" aria-invalid={Boolean(errors.name)} {...register("name")} />
        </Field>
      </FormSection>

      <FormSection title="Sender" description="Gmail sends from the account the server signs in with. Another sender email only works if it's a verified “Send mail as” alias of that account.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Sender name" htmlFor="senderName" error={errors.sender?.name?.message}>
            <Input id="senderName" {...register("sender.name")} />
          </Field>
          <Field label="Sender email" htmlFor="senderEmail" error={errors.sender?.email?.message}>
            <Input id="senderEmail" type="email" {...register("sender.email")} />
          </Field>
        </div>
        <Field label="Reply-to" htmlFor="replyTo" hint="Optional. Where replies go if not the sender." error={errors.sender?.replyTo?.message}>
          <Input id="replyTo" type="email" {...register("sender.replyTo")} />
        </Field>
      </FormSection>

      <FormSection title="Recipients" description={`Up to ${MAX_RECIPIENTS}. Upload a sheet with name and email columns, or paste one person per line.`}>
        <Field label="Recipient list" error={errors.recipients?.message ?? errors.recipients?.root?.message}>
          <Controller control={control} name="recipients" render={({ field }) => <PeopleImport allowPaste max={MAX_RECIPIENTS} onChange={field.onChange} invalid={Boolean(errors.recipients)} />} />
        </Field>
      </FormSection>

      <FormSection title="Message" description={`Plain text. ${PLACEHOLDERS.map((p) => `{{${p}}}`).join(" and ")} are replaced for each person.`}>
        <Field label="Subject" htmlFor="subject" error={errors.content?.subject?.message}>
          <Input id="subject" aria-invalid={Boolean(errors.content?.subject)} {...register("content.subject")} />
        </Field>
        <Field label="Body" htmlFor="body" error={errors.content?.text?.message}>
          <Textarea id="body" rows={14} className="font-mono text-sm" placeholder={"Hi {{name}},\n\n…"} aria-invalid={Boolean(errors.content?.text)} {...register("content.text")} />
        </Field>
        {preview && first && (
          <div className="rounded-lg border bg-muted/40 p-4 text-sm">
            <p className="text-xs text-muted-foreground">As {first.email} will see it</p>
            <p className="mt-2 font-medium">{preview.subject || "(no subject)"}</p>
            <pre className="mt-2 font-sans whitespace-pre-wrap text-muted-foreground">{preview.text}</pre>
          </div>
        )}
        <div>
          <Button type="button" variant="outline" onClick={() => void sendTest()} disabled={testing}>
            <FlaskConical /> {testing ? "Sending test…" : "Send a test to me"}
          </Button>
        </div>
      </FormSection>

      <FormFooter cancelHref="/admin/email" submitting={formState.isSubmitting} submitLabel="Save campaign" />
    </form>
  );
}
