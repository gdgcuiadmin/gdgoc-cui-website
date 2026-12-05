"use client";

import { useMemo, useState } from "react";

import RowActions from "@/components/admin/RowActions";
import { Input } from "@/components/admin/ui/input";
import { sizedImage } from "@/lib/images";
import { deletePhoto } from "@/server/actions/content";
import type { PhotoRow } from "@/server/queries/content";

// Photos read better as a grid than as table rows.
export default function GalleryGrid({ photos }: { photos: PhotoRow[] }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? photos.filter((p) =>
          [p.title, p.altText, p.eventTitle ?? ""].some((s) => s.toLowerCase().includes(q)),
        )
      : photos;
  }, [photos, query]);

  if (photos.length === 0) {
    return (
      <div className="mt-8 rounded-xl border border-dashed px-6 py-16 text-center text-muted-foreground">
        No photos yet. Add the first one.
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-4">
      <Input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search photos"
        aria-label="Search photos"
        className="sm:max-w-xs"
      />
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {shown.map((photo) => (
          <li key={photo.id} className="group overflow-hidden rounded-xl border bg-card">
            <div className="aspect-[4/3] overflow-hidden bg-muted">
              <img
                src={sizedImage(photo.imageUrl, 480)}
                alt={photo.altText || photo.title}
                loading="lazy"
                decoding="async"
                className="size-full object-cover"
              />
            </div>
            <div className="flex items-start gap-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{photo.title || "Untitled"}</p>
                <p className="truncate text-xs text-muted-foreground">
                  #{photo.orderIndex}
                  {photo.eventTitle && ` · ${photo.eventTitle}`}
                </p>
              </div>
              <RowActions
                label={photo.title || "photo"}
                editHref={`/admin/gallery/${photo.id}`}
                deleteTitle="Delete this photo?"
                deleteDescription={
                  <p>It&rsquo;s removed from the site. The image file itself is kept.</p>
                }
                onDelete={() => deletePhoto(photo.id)}
              />
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">
        {shown.length === photos.length
          ? `${photos.length} photos`
          : `${shown.length} of ${photos.length}`}
      </p>
    </div>
  );
}
