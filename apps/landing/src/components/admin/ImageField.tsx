"use client";

import { ImageUp, Link2, Loader2, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { cn } from "@/components/admin/utils";
import { sizedImage } from "@/lib/cloudinary";
import { signUpload } from "@/server/actions/uploads";
import type { UploadTarget } from "@/server/cloudinary";

const MAX_BYTES = 10 * 1024 * 1024; // Cloudinary's free-plan limit per image.

/** Uploads one file straight to Cloudinary with a server-signed request and returns its URL. */
export async function uploadToCloudinary(file: File, target: UploadTarget): Promise<string> {
  if (file.size > MAX_BYTES) throw new Error("That image is over 10 MB. Use a smaller one.");
  const signed = await signUpload(target);
  if (!signed.ok) throw new Error(signed.error);
  const body = new FormData();
  for (const [key, value] of Object.entries(signed.data.fields)) body.append(key, value);
  body.append("file", file);
  const response = await fetch(signed.data.url, { method: "POST", body });
  const json = (await response.json().catch(() => ({}))) as { secure_url?: string; error?: { message?: string } };
  if (!response.ok || !json.secure_url) throw new Error(json.error?.message ?? "The upload failed. Try again.");
  return json.secure_url;
}

// Image picker for a URL field: upload a file, or paste a link to an image that's already hosted.
export default function ImageField({
  id,
  value,
  onChange,
  target,
  accept = "image/png,image/jpeg,image/webp,image/avif",
  invalid,
  aspect = "aspect-[4/3]",
}: {
  id?: string;
  value: string;
  onChange: (url: string) => void;
  target: UploadTarget;
  accept?: string;
  invalid?: boolean;
  aspect?: string;
}) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [pasting, setPasting] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      onChange(await uploadToCloudinary(file, target));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "The upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-3">
      <div
        className={cn(
          "relative grid w-full max-w-md place-items-center overflow-hidden rounded-lg border bg-muted/50",
          aspect,
          invalid && "border-destructive",
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          void upload(e.dataTransfer.files[0]);
        }}
      >
        {value ? (
          <img src={sizedImage(value, 800)} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-muted-foreground">
            <ImageUp className="size-6" aria-hidden="true" />
            Drop an image here or choose a file
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 grid place-items-center bg-background/70">
            <Loader2 className="size-6 animate-spin" aria-label="Uploading" />
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <input ref={fileRef} type="file" accept={accept} className="sr-only" tabIndex={-1} onChange={(e) => void upload(e.target.files?.[0])} />
        <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
          <ImageUp /> {value ? "Replace" : "Upload"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setPasting((v) => !v)} aria-expanded={pasting} aria-controls={inputId}>
          <Link2 /> Paste a link
        </Button>
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
            <X /> Remove
          </Button>
        )}
      </div>

      {pasting && (
        <Input
          id={inputId}
          type="url"
          inputMode="url"
          placeholder="https://res.cloudinary.com/…"
          value={value}
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
