"use client";

import { useRouter } from "next/navigation";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/admin/action-result";

/**
 * Wires a react-hook-form form to a server action: shows server-side field errors on the fields,
 * toasts the outcome and goes back to the list on success.
 */
export function useActionSubmit<TInput extends FieldValues, TOutput, TResult>(
  form: UseFormReturn<TInput, unknown, TOutput>,
  action: (values: TOutput) => Promise<ActionResult<TResult>>,
  { success, redirectTo }: { success: string; redirectTo?: string | ((data: TResult) => string) },
) {
  const router = useRouter();
  return form.handleSubmit(async (values) => {
    const result = await action(values);
    if (!result.ok) {
      for (const [name, messages] of Object.entries(result.fieldErrors ?? {})) {
        if (messages?.[0]) form.setError(name as Path<TInput>, { message: messages[0] });
      }
      toast.error(result.error);
      return;
    }
    toast.success(success);
    if (redirectTo)
      router.push(typeof redirectTo === "function" ? redirectTo(result.data) : redirectTo);
    router.refresh();
  });
}
