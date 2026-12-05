"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import Field from "@/components/admin/Field";
import FormFooter from "@/components/admin/FormFooter";
import FormSection from "@/components/admin/FormSection";
import ImageField from "@/components/admin/ImageField";
import { Input } from "@/components/admin/ui/input";
import { Label } from "@/components/admin/ui/label";
import { Switch } from "@/components/admin/ui/switch";
import { Textarea } from "@/components/admin/ui/textarea";
import { useActionSubmit } from "@/components/admin/use-action-form";
import { memberFormSchema, type MemberFormInput } from "@/lib/admin/content-schemas";
import { saveMember } from "@/server/actions/content";
import type { MemberRow } from "@/server/queries/content";

const toInput = (m: MemberRow | null): MemberFormInput => ({
  name: m?.name ?? "",
  position: m?.position ?? "",
  department: m?.department ?? "",
  bio: m?.bio ?? "",
  imageUrl: m?.imageUrl ?? "",
  linkedinUrl: m?.linkedinUrl ?? "",
  githubUrl: m?.githubUrl ?? "",
  twitterUrl: m?.twitterUrl ?? "",
  email: m?.email ?? "",
  orderIndex: m?.orderIndex ?? 0,
  active: m?.active ?? true,
  isLead: m?.isLead ?? false,
});

function SwitchRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-6 rounded-lg border p-4">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

export default function MemberForm({
  member,
  currentLead,
}: {
  member: MemberRow | null;
  currentLead: string | null;
}) {
  const form = useForm({ resolver: zodResolver(memberFormSchema), defaultValues: toInput(member) });
  const { register, control, formState, watch } = form;
  const { errors } = formState;
  const isLead = watch("isLead");
  const onSubmit = useActionSubmit(form, (values) => saveMember(member?.id ?? null, values), {
    success: member ? "Saved." : "Member added.",
    redirectTo: "/admin/team",
  });
  const replacesLead = isLead && !member?.isLead && currentLead;

  return (
    <form className="mt-10" noValidate onSubmit={(e) => void onSubmit(e)}>
      <FormSection title="Profile">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" htmlFor="name" error={errors.name?.message}>
            <Input id="name" aria-invalid={Boolean(errors.name)} {...register("name")} />
          </Field>
          <Field
            label="Position"
            htmlFor="position"
            hint="e.g. Tech Lead, Organizer (Lead)"
            error={errors.position?.message}
          >
            <Input id="position" {...register("position")} />
          </Field>
        </div>
        <Field label="Department" htmlFor="department" error={errors.department?.message}>
          <Input id="department" {...register("department")} />
        </Field>
        <Field
          label="Bio"
          htmlFor="bio"
          hint={
            isLead
              ? "Shown in the lead section. Leave a blank line between paragraphs; the first one is set larger."
              : "Only the lead's bio is shown on the site."
          }
          error={errors.bio?.message}
        >
          <Textarea id="bio" rows={isLead ? 10 : 4} {...register("bio")} />
        </Field>
        <Field
          label="Photo"
          htmlFor="imageUrl"
          hint={
            isLead ? "A portrait, at least 1200 px tall." : "A square or portrait crop works best."
          }
          error={errors.imageUrl?.message}
        >
          <Controller
            control={control}
            name="imageUrl"
            render={({ field }) => (
              <ImageField
                id="imageUrl"
                target="team"
                aspect="aspect-[4/5]"
                value={field.value}
                onChange={field.onChange}
                invalid={Boolean(errors.imageUrl)}
              />
            )}
          />
        </Field>
      </FormSection>

      <FormSection title="Links" description="Each one shows as a link under their name.">
        <Field label="LinkedIn" htmlFor="linkedinUrl" error={errors.linkedinUrl?.message}>
          <Input
            id="linkedinUrl"
            type="url"
            inputMode="url"
            placeholder="https://www.linkedin.com/in/…"
            {...register("linkedinUrl")}
          />
        </Field>
        <Field label="GitHub" htmlFor="githubUrl" error={errors.githubUrl?.message}>
          <Input
            id="githubUrl"
            type="url"
            inputMode="url"
            placeholder="https://github.com/…"
            {...register("githubUrl")}
          />
        </Field>
        <Field label="X (Twitter)" htmlFor="twitterUrl" error={errors.twitterUrl?.message}>
          <Input
            id="twitterUrl"
            type="url"
            inputMode="url"
            placeholder="https://x.com/…"
            {...register("twitterUrl")}
          />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" {...register("email")} />
        </Field>
      </FormSection>

      <FormSection title="On the site">
        <Controller
          control={control}
          name="isLead"
          render={({ field }) => (
            <SwitchRow
              id="isLead"
              label="Team lead"
              hint="Gets the large section at the top of /team instead of a card."
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
        {replacesLead && (
          <p className="-mt-2 rounded-md bg-warning/15 px-3 py-2 text-sm">
            {currentLead} is the lead now. Saving makes this person the lead instead, and{" "}
            {currentLead} becomes a regular member.
          </p>
        )}
        <Controller
          control={control}
          name="active"
          render={({ field }) => (
            <SwitchRow
              id="active"
              label="Show on the site"
              hint="Turn off for alumni or people on a break."
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <Field
          label="Order"
          htmlFor="orderIndex"
          hint="Lower numbers come first in the core team grid."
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
        cancelHref="/admin/team"
        submitting={formState.isSubmitting}
        submitLabel={member ? "Save member" : "Add member"}
      />
    </form>
  );
}
