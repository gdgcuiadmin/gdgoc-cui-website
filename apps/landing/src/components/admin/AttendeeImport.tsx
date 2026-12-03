"use client";

import { parseCsv, parseRecipientRows, type ParsedRecipients } from "@gdgoc/mail";
import { FileSpreadsheet } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/admin/ui/button";
import { cn } from "@/components/admin/utils";

export type Attendee = { name: string; email: string };

async function readRows(file: File): Promise<Record<string, unknown>[]> {
  if (/\.csv$/i.test(file.name) || file.type === "text/csv") return parseCsv(await file.text());
  // SheetJS is large, so it loads only when someone imports a spreadsheet.
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const sheet = workbook.Sheets[workbook.SheetNames[0] ?? ""];
  return sheet ? XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: false }) : [];
}

// Reads an .xlsx/.csv attendee list in the browser: finds the name and email columns, trims,
// lowercases and de-duplicates emails, and shows what will be imported before anything is saved.
export default function AttendeeImport({ onChange, invalid }: { onChange: (attendees: Attendee[]) => void; invalid?: boolean }) {
  const inputId = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedRecipients | null>(null);
  const [error, setError] = useState<string | null>(null);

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
      <div className={cn("flex flex-wrap items-center gap-3 rounded-lg border border-dashed p-4", invalid && "border-destructive")}>
        <FileSpreadsheet className="size-5 text-muted-foreground" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-sm">{fileName ?? "An .xlsx or .csv file with name and email columns"}</span>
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
        <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
          {fileName ? "Choose another file" : "Choose file"}
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {parsed && parsed.recipients.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm">
            <span className="font-medium">{parsed.recipients.length} attendees</span> ready to import
            {parsed.rejected.length > 0 && <span className="text-muted-foreground">, {parsed.rejected.length} rows skipped</span>}.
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
            {parsed.recipients.length > 200 && <p className="border-t px-3 py-2 text-xs text-muted-foreground">and {parsed.recipients.length - 200} more</p>}
          </div>
          {parsed.rejected.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer text-muted-foreground">Skipped rows</summary>
              <ul className="mt-2 space-y-1">
                {parsed.rejected.map((r) => (
                  <li key={`${r.row}-${r.value}`}>
                    Row {r.row}: {r.value || "(empty)"} <span className="text-muted-foreground">({r.reason})</span>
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
