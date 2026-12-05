"use client";

import { upload as uploadToBlob } from "@vercel/blob/client";
import { ImageUp, Link2, Loader2, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { cn } from "@/components/admin/utils";
import { sizedImage } from "@/lib/images";
import { UPLOAD_TARGETS, uploadProblem, type UploadTarget } from "@/lib/uploads";
import { uploadMode } from "@/server/actions/uploads";

/** Uploads one image (to Vercel Blob, or to local disk in development) and returns the URL to save. */
export async function uploadImage(file: File, target: UploadTarget): Promise<string> {
  const problem = uploadProblem(target, file.type, file.size);
  if (problem) throw new Error(problem);
  const mode = await uploadMode();
  if (!mode.ok) throw new Error(mode.error);

  if (mode.data === "blob") {
    const name = file.name.replace(/[^\w.-]+/g, "-").slice(-80) || "image";
    const blob = await uploadToBlob(`${UPLOAD_TARGETS[target].folder}/${name}`, file, {
      access: "public",
      handleUploadUrl: "/api/uploads",
      clientPayload: target,
      contentType: file.type,
    });
    return blob.url;
  }

  const body = new FormData();
  body.append("target", target);
  body.append("file", file);
  const response = await fetch("/api/uploads", { method: "POST", body });
  const json = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !json.url) throw new Error(json.error ?? "The upload failed. Try again.");
  return json.url;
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
      onChange(await uploadImage(file, target));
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
        <input
          ref={fileRef}
          type="file"
          accept={accept}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => void upload(e.target.files?.[0])}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
        >
          <ImageUp /> {value ? "Replace" : "Upload"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setPasting((v) => !v)}
          aria-expanded={pasting}
          aria-controls={inputId}
        >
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
          placeholder="https://…"
          value={value}
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
