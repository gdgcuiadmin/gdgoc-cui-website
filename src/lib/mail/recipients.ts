import * as v from "valibot";
import { RecipientSchema, type Recipient } from "./schemas";

export interface RejectedRow {
  row: number; // 1-based, header excluded
  value: string;
  reason: string;
}

export interface ParsedRecipients {
  recipients: Recipient[];
  rejected: RejectedRow[];
}

/**
 * Validates spreadsheet-style rows. Columns are matched case-insensitively:
 * the first header containing "mail" is the email, the first containing "name" is the name.
 * Duplicate emails are rejected after the first occurrence.
 */
export function parseRecipientRows(
  rows: readonly Record<string, unknown>[],
): ParsedRecipients {
  const recipients: Recipient[] = [];
  const rejected: RejectedRow[] = [];
  const [first] = rows;
  if (!first) return { recipients, rejected };

  const keys = Object.keys(first);
  const emailKey = keys.find((k) => k.toLowerCase().includes("mail"));
  const nameKey = keys.find(
    (k) => k !== emailKey && k.toLowerCase().includes("name"),
  );
  if (!emailKey || !nameKey) {
    throw new Error('Columns must include a "name" and an "email" header');
  }

  const seen = new Set<string>();
  rows.forEach((row, i) => {
    const raw = {
      name: String(row[nameKey] ?? ""),
      email: String(row[emailKey] ?? ""),
    };
    if (!raw.name.trim() && !raw.email.trim()) return; // blank line
    const result = v.safeParse(RecipientSchema, raw);
    if (!result.success) {
      rejected.push({
        row: i + 1,
        value: (raw.email.trim() || raw.name).trim(),
        reason: result.issues[0].message,
      });
    } else if (seen.has(result.output.email)) {
      rejected.push({ row: i + 1, value: result.output.email, reason: "Duplicate email" });
    } else {
      seen.add(result.output.email);
      recipients.push(result.output);
    }
  });

  return { recipients, rejected };
}

/** Minimal CSV parser: comma separated, double-quoted fields with "" escapes. */
export function parseCsv(text: string): Record<string, string>[] {
  const lines: string[][] = [];
  let field = "";
  let line: string[] = [];
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      line.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      line.push(field);
      lines.push(line);
      line = [];
      field = "";
    } else field += c;
  }
  if (field || line.length) {
    line.push(field);
    lines.push(line);
  }

  const [header, ...rows] = lines.filter((l) => l.some((cell) => cell.trim()));
  if (!header) return [];
  const cols = header.map((h) => h.trim());
  return rows.map((cells) =>
    Object.fromEntries(cols.map((c, i) => [c, (cells[i] ?? "").trim()])),
  );
}

/**
 * Parses pasted text. One recipient per line as "Name, email" or "Name <email>".
 * A header line is optional.
 */
export function parseRecipientText(text: string): ParsedRecipients {
  const rows = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => !/^name\s*,\s*e-?mail$/i.test(l))
    .map((l) => {
      const angle = l.match(/^(.*)<([^>]+)>\s*$/);
      if (angle) return { name: (angle[1] ?? "").replace(/,\s*$/, "").trim(), email: angle[2] ?? "" };
      const comma = l.lastIndexOf(",");
      return comma === -1
        ? { name: "", email: l }
        : { name: l.slice(0, comma), email: l.slice(comma + 1) };
    });
  return parseRecipientRows(rows.length ? rows : []);
}
