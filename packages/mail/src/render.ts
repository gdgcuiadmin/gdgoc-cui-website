import type { Content, Recipient } from "./schemas.js";

export const PLACEHOLDERS = ["name", "email"] as const;

/** Replaces {{name}} and {{email}} (whitespace inside braces allowed). Unknown placeholders are left as-is. */
export function renderTemplate(template: string, recipient: Recipient): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) =>
    (PLACEHOLDERS as readonly string[]).includes(key)
      ? recipient[key as keyof Recipient]
      : match,
  );
}

export function renderContent(content: Content, recipient: Recipient): Content {
  return {
    subject: renderTemplate(content.subject, recipient),
    text: renderTemplate(content.text, recipient),
  };
}
