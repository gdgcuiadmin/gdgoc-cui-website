import "server-only";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

import type { ActionResult } from "@/lib/admin/action-result";

import type { StaffRole } from "./permissions";
import { AuthError, requireRole, type StaffSession } from "./session";

export class ActionError extends Error {
  constructor(
    message: string,
    readonly fieldErrors?: Partial<Record<string, string[]>>,
  ) {
    super(message);
    this.name = "ActionError";
  }
}

export function parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "form";
      (fieldErrors[key] ??= []).push(issue.message);
    }
    throw new ActionError("Some fields need fixing.", fieldErrors);
  }
  return result.data;
}

// Postgres error codes we can explain to a person.
function describeDatabaseError(error: unknown): string | null {
  const cause = (error as { cause?: unknown })?.cause ?? error;
  const code = (cause as { code?: string })?.code;
  if (code === "23505") return "That already exists.";
  if (code === "23514") return "One of the links isn't a valid http(s) link.";
  if (code === "23503") return "Something this refers to no longer exists. Reload and try again.";
  if (code === "22P02") return "That item doesn't exist.";
  return null;
}

/**
 * Runs an admin mutation: checks the caller's role first (the real security boundary),
 * then turns any failure into a message the form can show.
 */
export async function runAction<T>(
  role: StaffRole,
  fn: (session: StaffSession) => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    const session = await requireRole(role);
    return { ok: true, data: await fn(session) };
  } catch (error) {
    if (error instanceof ActionError)
      return { ok: false, error: error.message, fieldErrors: error.fieldErrors };
    if (error instanceof AuthError) return { ok: false, error: error.message };
    const known = describeDatabaseError(error);
    if (known) return { ok: false, error: known };
    console.error(
      JSON.stringify({
        msg: "admin action failed",
        error: String(error),
        cause: String((error as { cause?: unknown })?.cause ?? ""),
      }),
    );
    return { ok: false, error: "Something went wrong. Try again." };
  }
}

/** Refreshes the public pages that show this content, so edits appear right away. */
export function revalidatePublic(...paths: ("/" | "/team" | "/certificates")[]) {
  for (const path of new Set(paths)) revalidatePath(path);
  revalidatePath("/admin", "layout");
}
