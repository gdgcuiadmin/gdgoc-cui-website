"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import ColorDot from "@/components/admin/ColorDot";
import Field from "@/components/admin/Field";
import FormFooter from "@/components/admin/FormFooter";
import FormSection from "@/components/admin/FormSection";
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
import {
  GOOGLE_COLORS,
  RESOURCE_ICONS,
  resourceFormSchema,
  type ResourceFormInput,
} from "@/lib/admin/content-schemas";
import { saveResource } from "@/server/actions/content";
import type { ResourceRow } from "@/server/queries/content";

const asIcon = (v: string | undefined) =>
  (RESOURCE_ICONS as readonly string[]).includes(v ?? "")
    ? (v as ResourceFormInput["icon"])
    : "BookOpen";
const asColor = (v: string | undefined) =>
  (GOOGLE_COLORS as readonly string[]).includes(v ?? "")
    ? (v as ResourceFormInput["color"])
    : "blue";

const toInput = (r: ResourceRow | null): ResourceFormInput => ({
  name: r?.name ?? "",
  description: r?.description ?? "",
  url: r?.url ?? "",
  category: r?.category ?? "",
  icon: asIcon(r?.icon),
  color: asColor(r?.color),
  orderIndex: r?.orderIndex ?? 0,
});

export default function ResourceForm({
  resource,
  categories,
}: {
  resource: ResourceRow | null;
  categories: string[];
}) {
  const form = useForm({
    resolver: zodResolver(resourceFormSchema),
    defaultValues: toInput(resource),
  });
  const { register, control, formState } = form;
  const { errors } = formState;
  const onSubmit = useActionSubmit(form, (values) => saveResource(resource?.id ?? null, values), {
    success: resource ? "Resource saved." : "Resource added.",
    redirectTo: "/admin/resources",
  });

  return (
    <form className="mt-10" noValidate onSubmit={(e) => void onSubmit(e)}>
      <FormSection title="Link">
        <Field label="Name" htmlFor="name" error={errors.name?.message}>
          <Input id="name" aria-invalid={Boolean(errors.name)} {...register("name")} />
        </Field>
        <Field label="Link" htmlFor="url" error={errors.url?.message}>
          <Input
            id="url"
            type="url"
            inputMode="url"
            placeholder="https://"
            aria-invalid={Boolean(errors.url)}
            {...register("url")}
          />
        </Field>
        <Field label="Description" htmlFor="description" error={errors.description?.message}>
          <Textarea id="description" rows={3} {...register("description")} />
        </Field>
      </FormSection>

      <FormSection
        title="Grouping"
        description="Resources are grouped by category on the site, then sorted by order."
      >
        <Field
          label="Category"
          htmlFor="category"
          hint="Pick an existing one or type a new one."
          error={errors.category?.message}
        >
          <Input
            id="category"
            list="resource-categories"
            aria-invalid={Boolean(errors.category)}
            {...register("category")}
          />
          <datalist id="resource-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <div className="grid gap-5 sm:grid-cols-3">
          <Controller
            control={control}
            name="icon"
            render={({ field }) => (
              <Field label="Icon" htmlFor="icon">
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="icon" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RESOURCE_ICONS.map((icon) => (
                      <SelectItem key={icon} value={icon}>
                        {icon}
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
              <Field label="Colour" htmlFor="color">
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
          <Field label="Order" htmlFor="orderIndex" error={errors.orderIndex?.message}>
            <Input
              id="orderIndex"
              type="number"
              min={0}
              step={1}
              {...register("orderIndex", { valueAsNumber: true })}
            />
          </Field>
        </div>
      </FormSection>

      <FormFooter
        cancelHref="/admin/resources"
        submitting={formState.isSubmitting}
        submitLabel={resource ? "Save resource" : "Add resource"}
      />
    </form>
  );
}
