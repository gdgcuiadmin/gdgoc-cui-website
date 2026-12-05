"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import Field from "@/components/admin/Field";
import { formatDay } from "@/components/admin/format";
import FormFooter from "@/components/admin/FormFooter";
import FormSection from "@/components/admin/FormSection";
import ImageField from "@/components/admin/ImageField";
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
import { photoFormSchema, type PhotoFormInput } from "@/lib/admin/content-schemas";
import { savePhoto } from "@/server/actions/content";
import type { EventOption, PhotoRow } from "@/server/queries/content";

const NO_EVENT = "none";

type Photo = Omit<PhotoRow, "eventTitle">;

const toInput = (p: Photo | null, nextOrder: number): PhotoFormInput => ({
  title: p?.title ?? "",
  description: p?.description ?? "",
  imageUrl: p?.imageUrl ?? "",
  altText: p?.altText ?? "",
  eventId: p?.eventId ?? "",
  orderIndex: p?.orderIndex ?? nextOrder,
});

export default function PhotoForm({
  photo,
  events,
  nextOrder,
}: {
  photo: Photo | null;
  events: EventOption[];
  nextOrder: number;
}) {
  const form = useForm({
    resolver: zodResolver(photoFormSchema),
    defaultValues: toInput(photo, nextOrder),
  });
  const { register, control, formState } = form;
  const { errors } = formState;
  const onSubmit = useActionSubmit(form, (values) => savePhoto(photo?.id ?? null, values), {
    success: photo ? "Photo saved." : "Photo added.",
    redirectTo: "/admin/gallery",
  });

  return (
    <form className="mt-10" noValidate onSubmit={(e) => void onSubmit(e)}>
      <FormSection title="Photo">
        <Field label="Image" htmlFor="imageUrl" error={errors.imageUrl?.message}>
          <Controller
            control={control}
            name="imageUrl"
            render={({ field }) => (
              <ImageField
                id="imageUrl"
                target="gallery"
                value={field.value}
                onChange={field.onChange}
                invalid={Boolean(errors.imageUrl)}
              />
            )}
          />
        </Field>
        <Field
          label="Alt text"
          htmlFor="altText"
          hint="Describe what's in the photo for screen readers, e.g. “Students presenting at the Build Night demo.”"
          error={errors.altText?.message}
        >
          <Input id="altText" {...register("altText")} />
        </Field>
      </FormSection>

      <FormSection title="Caption" description="Optional. Shown with the photo on the site.">
        <Field label="Title" htmlFor="title" error={errors.title?.message}>
          <Input id="title" {...register("title")} />
        </Field>
        <Field label="Description" htmlFor="description" error={errors.description?.message}>
          <Textarea id="description" rows={3} {...register("description")} />
        </Field>
        <Controller
          control={control}
          name="eventId"
          render={({ field }) => (
            <Field label="Event" htmlFor="eventId" hint="Labels the photo with the event's name.">
              <Select
                value={field.value || NO_EVENT}
                onValueChange={(v) => field.onChange(v === NO_EVENT ? "" : v)}
              >
                <SelectTrigger id="eventId" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_EVENT}>No event</SelectItem>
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
        <Field
          label="Order"
          htmlFor="orderIndex"
          hint="Lower numbers come first."
          error={errors.orderIndex?.message}
          className="max-w-40"
        >
          <Input
            id="orderIndex"
            type="number"
            min={0}
            step={1}
            {...register("orderIndex", { valueAsNumber: true })}
          />
        </Field>
      </FormSection>

      <FormFooter
        cancelHref="/admin/gallery"
        submitting={formState.isSubmitting}
        submitLabel={photo ? "Save photo" : "Add photo"}
      />
    </form>
  );
}
