"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import ColorDot from "@/components/admin/ColorDot";
import Field from "@/components/admin/Field";
import FormFooter from "@/components/admin/FormFooter";
import FormSection from "@/components/admin/FormSection";
import ImageField from "@/components/admin/ImageField";
import TagsField from "@/components/admin/TagsField";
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
import { eventFormSchema, GOOGLE_COLORS, type EventFormInput } from "@/lib/admin/content-schemas";
import { saveEvent } from "@/server/actions/content";
import type { EventRow } from "@/server/queries/content";

const STATUSES = [
  {
    value: "upcoming",
    label: "Upcoming",
    hint: "Shown under upcoming events until the date passes.",
  },
  { value: "completed", label: "Completed", hint: "Shown under past events." },
  { value: "cancelled", label: "Cancelled", hint: "Hidden from the site." },
] as const;

const toInput = (event: EventRow | null): EventFormInput => ({
  title: event?.title ?? "",
  description: event?.description ?? "",
  date: event?.date ?? "",
  time: event?.time ?? "",
  location: event?.location ?? "",
  status: event?.status ?? "upcoming",
  color: event?.color ?? "blue",
  tags: event?.tags ?? [],
  imageUrl: event?.imageUrl ?? "",
  registrationUrl: event?.registrationUrl ?? "",
});

export default function EventForm({ event }: { event: EventRow | null }) {
  const form = useForm({ resolver: zodResolver(eventFormSchema), defaultValues: toInput(event) });
  const { register, control, formState } = form;
  const { errors } = formState;
  const onSubmit = useActionSubmit(form, (values) => saveEvent(event?.id ?? null, values), {
    success: event ? "Event saved." : "Event created.",
    redirectTo: "/admin/events",
  });

  return (
    <form className="mt-10" noValidate onSubmit={(e) => void onSubmit(e)}>
      <FormSection title="Details" description="What people see on the event card.">
        <Field label="Title" htmlFor="title" error={errors.title?.message}>
          <Input id="title" aria-invalid={Boolean(errors.title)} {...register("title")} />
        </Field>
        <Field label="Description" htmlFor="description" error={errors.description?.message}>
          <Textarea id="description" rows={5} {...register("description")} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Date" htmlFor="date" error={errors.date?.message}>
            <Input
              id="date"
              type="date"
              aria-invalid={Boolean(errors.date)}
              {...register("date")}
            />
          </Field>
          <Field
            label="Time"
            htmlFor="time"
            hint="Free text, e.g. 2:00 PM – 5:00 PM"
            error={errors.time?.message}
          >
            <Input id="time" {...register("time")} />
          </Field>
        </div>
        <Field label="Location" htmlFor="location" error={errors.location?.message}>
          <Input id="location" {...register("location")} />
        </Field>
        <Field label="Tags" htmlFor="tags" error={errors.tags?.message}>
          <Controller
            control={control}
            name="tags"
            render={({ field }) => (
              <TagsField id="tags" value={field.value} onChange={field.onChange} />
            )}
          />
        </Field>
      </FormSection>

      <FormSection title="Status and look">
        <div className="grid gap-5 sm:grid-cols-2">
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Field
                label="Status"
                htmlFor="status"
                hint={STATUSES.find((s) => s.value === field.value)?.hint}
              >
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
          <Controller
            control={control}
            name="color"
            render={({ field }) => (
              <Field label="Colour" htmlFor="color" hint="The card's accent on the site.">
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="color" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GOOGLE_COLORS.map((c) => (
                      <SelectItem key={c} value={c} className="capitalize">
                        <ColorDot color={c} /> {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          />
        </div>
        <Field
          label="Image"
          htmlFor="imageUrl"
          hint="Optional. Landscape works best."
          error={errors.imageUrl?.message}
        >
          <Controller
            control={control}
            name="imageUrl"
            render={({ field }) => (
              <ImageField
                id="imageUrl"
                target="events"
                value={field.value}
                onChange={field.onChange}
                invalid={Boolean(errors.imageUrl)}
              />
            )}
          />
        </Field>
      </FormSection>

      <FormSection title="Registration" description="Leave empty if there's no sign-up link.">
        <Field
          label="Registration link"
          htmlFor="registrationUrl"
          error={errors.registrationUrl?.message}
        >
          <Input
            id="registrationUrl"
            type="url"
            inputMode="url"
            placeholder="https://"
            aria-invalid={Boolean(errors.registrationUrl)}
            {...register("registrationUrl")}
          />
        </Field>
      </FormSection>

      <FormFooter
        cancelHref="/admin/events"
        submitting={formState.isSubmitting}
        submitLabel={event ? "Save event" : "Create event"}
      />
    </form>
  );
}
