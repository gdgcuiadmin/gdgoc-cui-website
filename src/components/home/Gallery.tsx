"use client";

import { useRef, useState } from "react";

import { CloseIcon } from "@/components/ui/Icons";
import type { Photo } from "@/lib/content";
import { imageSrcSet, sizedImage } from "@/lib/images";

const FIRST_BATCH = 9;
const TILE_WIDTHS = [480, 800, 1200] as const;

export default function Gallery({ photos }: { photos: Photo[] }) {
  const [showAll, setShowAll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const visible = showAll ? photos : photos.slice(0, FIRST_BATCH);
  const open = photos.find((photo) => photo.id === openId);

  const show = (id: string) => {
    setOpenId(id);
    dialogRef.current?.showModal();
  };

  return (
    <section id="gallery" className="gallery tone-ink" aria-labelledby="gallery-title">
      <div className="wrap">
        <div className="gallery-head">
          <h2 id="gallery-title" className="text-h1" data-reveal="lines">
            What it looks like from the inside
          </h2>
          <p className="label">{photos.length} photos</p>
        </div>
        <ul className="gallery-grid">
          {visible.map((photo, index) => (
            <li key={photo.id} className="gallery-tile" data-shape={index % 5}>
              <button
                type="button"
                className="gallery-button slab"
                onClick={() => show(photo.id)}
                aria-haspopup="dialog"
              >
                <img
                  src={sizedImage(photo.imageUrl, 800)}
                  srcSet={imageSrcSet(photo.imageUrl, TILE_WIDTHS)}
                  sizes="(min-width: 56rem) 33vw, 100vw"
                  alt={photo.alt}
                  data-reveal="slab"
                  loading="lazy"
                  decoding="async"
                />
              </button>
              {(photo.title || photo.eventTitle) && (
                <p className="gallery-caption label">{photo.eventTitle ?? photo.title}</p>
              )}
            </li>
          ))}
        </ul>
        {photos.length > FIRST_BATCH && !showAll && (
          <button type="button" className="btn btn-ghost mt-12" onClick={() => setShowAll(true)}>
            Show all {photos.length} photos
          </button>
        )}
      </div>

      <dialog
        ref={dialogRef}
        className="photo-dialog"
        aria-label={open?.alt ?? "Photo"}
        onClose={() => setOpenId(null)}
      >
        {open && (
          <figure>
            <img src={sizedImage(open.imageUrl, 1800)} alt={open.alt} />
            {(open.title || open.description) && (
              <figcaption>
                {open.title && <strong>{open.title}</strong>} {open.description}
              </figcaption>
            )}
          </figure>
        )}
        <button
          type="button"
          className="event-dialog-close"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close photo"
        >
          <CloseIcon />
        </button>
      </dialog>
    </section>
  );
}
