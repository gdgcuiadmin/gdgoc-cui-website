"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { Label } from "@/components/admin/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";
import { useActionSubmit } from "@/components/admin/use-action-form";
import { allowlistEntrySchema, type AllowlistEntryInput } from "@/lib/admin/user-schemas";
import { addToAllowlist } from "@/server/actions/users";

export default function AddStaffForm() {
  const form = useForm({
    resolver: zodResolver(allowlistEntrySchema),
    defaultValues: { email: "", role: "editor" } satisfies AllowlistEntryInput,
  });
  const submit = useActionSubmit(form, addToAllowlist, {
    success: "Added. They can sign in with Google now.",
  });
  const { errors, isSubmitting, isSubmitSuccessful } = form.formState;
  useEffect(() => {
    if (isSubmitSuccessful) form.reset();
  }, [form, isSubmitSuccessful]);

  return (
    <form
      className="mt-8 rounded-xl border bg-card p-4 sm:p-5"
      noValidate
      onSubmit={(e) => void submit(e)}
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="new-email">Google account email</Label>
          <Input
            id="new-email"
            type="email"
            placeholder="someone@gmail.com"
            aria-invalid={Boolean(errors.email)}
            {...form.register("email")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-role">Role</Label>
          <Controller
            control={form.control}
            name="role"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="new-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="editor">Editor</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <Button type="submit" disabled={isSubmitting}>
          <UserPlus /> {isSubmitting ? "Adding…" : "Add"}
        </Button>
      </div>
      {errors.email && <p className="mt-2 text-sm text-destructive">{errors.email.message}</p>}
    </form>
  );
}
