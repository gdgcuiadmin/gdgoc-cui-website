"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import Field from "@/components/admin/Field";
import { formatDay } from "@/components/admin/format";
import FormFooter from "@/components/admin/FormFooter";
import FormSection from "@/components/admin/FormSection";
import ImageField from "@/components/admin/ImageField";
import PeopleImport from "@/components/admin/PeopleImport";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";
import { useActionSubmit } from "@/components/admin/use-action-form";
import { certificateFormSchema, type CertificateFormInput } from "@/lib/admin/certificate-schemas";
import { createCertificate } from "@/server/actions/certificates";
import type { CertificateCandidate } from "@/server/queries/certificates";

export default function CertificateForm({ events }: { events: CertificateCandidate[] }) {
  const form = useForm({
    resolver: zodResolver(certificateFormSchema),
    defaultValues: { eventId: "", templateUrl: "", attendees: [] } satisfies CertificateFormInput,
  });
  const { control, formState } = form;
  const { errors } = formState;
  const onSubmit = useActionSubmit(form, createCertificate, {
    success: "Certificate published.",
    redirectTo: "/admin/certificates",
  });

  return (
    <form className="mt-10" noValidate onSubmit={(e) => void onSubmit(e)}>
      <FormSection
        title="Event"
        description="Only completed events without a certificate are listed."
      >
        <Controller
          control={control}
          name="eventId"
          render={({ field }) => (
            <Field label="Event" htmlFor="eventId" error={errors.eventId?.message}>
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  id="eventId"
                  className="w-full"
                  aria-invalid={Boolean(errors.eventId)}
                >
                  <SelectValue placeholder="Choose a completed event" />
                </SelectTrigger>
                <SelectContent>
                  {events.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.title} <span className="text-muted-foreground">· {formatDay(e.date)}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}
        />
      </FormSection>

      <FormSection
        title="Template"
        description="A PNG or JPG of the certificate with an empty space across the middle. Each attendee's name is printed there."
      >
        <Field label="Template image" htmlFor="templateUrl" error={errors.templateUrl?.message}>
          <Controller
            control={control}
            name="templateUrl"
            render={({ field }) => (
              <ImageField
                id="templateUrl"
                target="certificates"
                accept="image/png,image/jpeg"
                aspect="aspect-[1.414/1]"
                value={field.value}
                onChange={field.onChange}
                invalid={Boolean(errors.templateUrl)}
              />
            )}
          />
        </Field>
      </FormSection>

      <FormSection
        title="Attendees"
        description="People look themselves up by email. Columns are matched by header: one containing “name”, one containing “mail”."
      >
        <Field
          label="Attendee list"
          error={errors.attendees?.message ?? errors.attendees?.root?.message}
        >
          <Controller
            control={control}
            name="attendees"
            render={({ field }) => (
              <PeopleImport onChange={field.onChange} invalid={Boolean(errors.attendees)} />
            )}
          />
        </Field>
      </FormSection>

      <FormFooter
        cancelHref="/admin/certificates"
        submitting={formState.isSubmitting}
        submitLabel="Publish certificate"
      />
    </form>
  );
}
