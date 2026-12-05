"use client";

import { X } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/admin/ui/badge";
import { Input } from "@/components/admin/ui/input";

// Type a tag and press Enter or comma to add it; Backspace on an empty input removes the last one.
export default function TagsField({
  id,
  value,
  onChange,
  max = 12,
}: {
  id?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  max?: number;
}) {
  const [draft, setDraft] = useState("");

  const add = (raw: string) => {
    const tag = raw.trim().replace(/,$/, "").trim();
    if (!tag || value.some((t) => t.toLowerCase() === tag.toLowerCase()) || value.length >= max)
      return;
    onChange([...value, tag]);
  };

  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
          {value.map((tag) => (
            <li key={tag}>
              <Badge variant="secondary" className="gap-1 pr-1">
                {tag}
                <button
                  type="button"
                  className="rounded-sm p-0.5 hover:bg-foreground/10"
                  onClick={() => onChange(value.filter((t) => t !== tag))}
                  aria-label={`Remove ${tag}`}
                >
                  <X className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        value={draft}
        placeholder={value.length >= max ? `Up to ${max} tags` : "Add a tag and press Enter"}
        disabled={value.length >= max}
        onChange={(e) => {
          const next = e.target.value;
          if (next.endsWith(",")) {
            add(next);
            setDraft("");
          } else setDraft(next);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(draft);
            setDraft("");
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => {
          add(draft);
          setDraft("");
        }}
      />
    </div>
  );
}
