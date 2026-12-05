"use client";

import { FileSpreadsheet } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/admin/ui/button";
import { Textarea } from "@/components/admin/ui/textarea";
import { cn } from "@/components/admin/utils";
import {
  parseCsv,
  parseRecipientRows,
  parseRecipientText,
  type ParsedRecipients,
} from "@/lib/mail";

export type Person = { name: string; email: string };

async function readRows(file: File): Promise<Record<string, unknown>[]> {
  if (/\.csv$/i.test(file.name) || file.type === "text/csv") return parseCsv(await file.text());
  // SheetJS is large, so it loads only when someone imports a spreadsheet.
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0] ?? ""];
  return sheet
    ? XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: false })
    : [];
}

// Reads a list of people in the browser, from an .xlsx/.csv file or (optionally) pasted text: finds the
// name and email columns, trims, lowercases and de-duplicates emails, and previews the result before anything is saved.
export default function PeopleImport({
  onChange,
  invalid,
  allowPaste = false,
  max,
}: {
  onChange: (people: Person[]) => void;
  invalid?: boolean;
  allowPaste?: boolean;
  max?: number;
}) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [fileName, setFileName] = useState<string | null>(null);
  const [pasted, setPasted] = useState("");
  const [parsed, setParsed] = useState<ParsedRecipients | null>(null);
  const [error, setError] = useState<string | null>(null);

  const paste = (text: string) => {
    setPasted(text);
    setError(null);
    try {
      const result = parseRecipientText(text);
      setParsed(text.trim() ? result : null);
      onChange(result.recipients);
    } catch (e) {
      setParsed(null);
      onChange([]);
      setError(e instanceof Error ? e.message : "That list couldn't be read.");
    }
  };

  const load = async (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    setError(null);
    try {
      const result = parseRecipientRows(await readRows(file));
      setParsed(result);
      onChange(result.recipients);
      if (result.recipients.length === 0) setError("No valid rows found in that file.");
    } catch (e) {
      setParsed(null);
      onChange([]);
      setError(e instanceof Error ? e.message : "That file couldn't be read.");
    }
  };

  return (
    <div className="space-y-4">
      {allowPaste && (
        <div
          className="inline-flex rounded-md border p-0.5 text-sm"
          role="group"
          aria-label="How to add people"
        >
          {(["file", "paste"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                setMode(m);
                setParsed(null);
                setError(null);
                setFileName(null);
                setPasted("");
                onChange([]);
              }}
              className={cn(
                "rounded-[5px] px-3 py-1 text-muted-foreground",
                mode === m && "bg-secondary font-medium text-foreground",
              )}
            >
              {m === "file" ? "Upload a file" : "Paste a list"}
            </button>
          ))}
        </div>
      )}

      {mode === "paste" ? (
        <Textarea
          rows={6}
          aria-label="People, one per line"
          aria-invalid={invalid || undefined}
          className="font-mono text-sm"
          placeholder={"Jane Doe, jane@example.com\nJohn Doe <john@example.com>"}
          value={pasted}
          onChange={(e) => paste(e.target.value)}
        />
      ) : (
        <div
          className={cn(
            "flex flex-wrap items-center gap-3 rounded-lg border border-dashed p-4",
            invalid && "border-destructive",
          )}
        >
          <FileSpreadsheet className="size-5 text-muted-foreground" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-sm">
            {fileName ?? "An .xlsx or .csv file with name and email columns"}
          </span>
          <input
            ref={fileRef}
            id={inputId}
            type="file"
            accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            className="sr-only"
            onChange={(e) => {
              void load(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
          >
            {fileName ? "Choose another file" : "Choose file"}
          </Button>
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {parsed && parsed.recipients.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm">
            <span className="font-medium">{parsed.recipients.length} people</span> ready to import
            {parsed.rejected.length > 0 && (
              <span className="text-muted-foreground">, {parsed.rejected.length} rows skipped</span>
            )}
            .
            {max !== undefined && parsed.recipients.length > max && (
              <span className="text-destructive"> That&rsquo;s over the limit of {max}.</span>
            )}
          </p>
          <div className="max-h-64 overflow-auto rounded-lg border text-sm">
            <table className="w-full">
              <thead className="sticky top-0 bg-muted text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Email</th>
                </tr>
              </thead>
              <tbody>
                {parsed.recipients.slice(0, 200).map((a) => (
                  <tr key={a.email} className="border-t">
                    <td className="px-3 py-1.5">{a.name}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{a.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {parsed.recipients.length > 200 && (
              <p className="border-t px-3 py-2 text-xs text-muted-foreground">
                and {parsed.recipients.length - 200} more
              </p>
            )}
          </div>
          {parsed.rejected.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground">Skipped rows</summary>
              <ul className="mt-2 space-y-1">
                {parsed.rejected.map((r) => (
                  <li key={`${r.row}-${r.value}`}>
                    Row {r.row}: {r.value || "(empty)"}{" "}
                    <span className="text-muted-foreground">({r.reason})</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  );
}
