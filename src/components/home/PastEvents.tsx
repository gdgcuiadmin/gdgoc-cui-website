"use client";

import gsap from "gsap";
import { useEffect, useRef, useState, type CSSProperties } from "react";

import { GOOGLE_HEX } from "@/components/gate/gate-shape";
import { ArrowOutIcon, CloseIcon } from "@/components/ui/Icons";
import type { SiteEvent } from "@/lib/content";
import { formatEventDate } from "@/lib/dates";
import { sizedImage } from "@/lib/images";

const PREVIEW_WIDTH_PX = 320;

export default function PastEvents({ events, heading }: { events: SiteEvent[]; heading: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const open = events.find((event) => event.id === openId);
  const openDate = open ? formatEventDate(open.date) : null;
  const preview = events.find((event) => event.id === previewId);

  const show = (id: string) => {
    setOpenId(id);
    dialogRef.current?.showModal();
  };

  useEffect(() => {
    const box = previewRef.current;
    if (!box || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const moveX = gsap.quickTo(box, "x", { duration: 0.5, ease: "power3.out" });
    const moveY = gsap.quickTo(box, "y", { duration: 0.5, ease: "power3.out" });
    const onMove = (event: PointerEvent) => {
      moveX(event.clientX + 24);
      moveY(event.clientY - 120);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <div className="past-events">
      <h3 className="label past-events-heading">{heading}</h3>
      <ul onPointerLeave={() => setPreviewId(null)}>
        {events.map((event) => {
          const date = formatEventDate(event.date);
          return (
            <li key={event.id}>
              <button
                type="button"
                className="past-event"
                style={{ "--event-color": GOOGLE_HEX[event.color] } as CSSProperties}
                onClick={() => show(event.id)}
                onPointerEnter={() => setPreviewId(event.imageUrl ? event.id : null)}
                aria-haspopup="dialog"
              >
                <span className="past-event-date font-mono">
                  {date.day} {date.month} {date.year}
                </span>
                <span className="past-event-title">{event.title}</span>
                <span className="past-event-place">{event.location}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div
        ref={previewRef}
        className="past-event-preview slab"
        data-visible={preview ? "" : undefined}
        aria-hidden="true"
      >
        {preview?.imageUrl && (
          <img src={sizedImage(preview.imageUrl, PREVIEW_WIDTH_PX * 2)} alt="" />
        )}
      </div>

      <dialog
        ref={dialogRef}
        className="event-dialog tone-paper"
        aria-labelledby="event-dialog-title"
        onClose={() => setOpenId(null)}
      >
        {open && (
          <div className="event-dialog-body">
            <button
              type="button"
              className="event-dialog-close"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close"
            >
              <CloseIcon />
            </button>
            {open.imageUrl && (
              <div className="event-dialog-poster slab">
                <img src={sizedImage(open.imageUrl, 900)} alt={`Poster for ${open.title}`} />
              </div>
            )}
            <div className="event-dialog-text">
              {openDate && (
                <p className="label">{`${openDate.weekday} ${openDate.day} ${openDate.month} ${openDate.year}`}</p>
              )}
              <h4 id="event-dialog-title" className="mt-3 text-h2">
                {open.title}
              </h4>
              <p className="mt-3 font-mono text-small">
                {[open.time, open.location].filter(Boolean).join(" · ")}
              </p>
              {open.description && <p className="mt-6 whitespace-pre-line">{open.description}</p>}
              {open.tags.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Topics">
                  {open.tags.map((tag) => (
                    <li key={tag} className="event-tag label">
                      {tag}
                    </li>
                  ))}
                </ul>
              )}
              {open.registrationUrl && (
                <a
                  className="btn mt-8"
                  href={open.registrationUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Event page <ArrowOutIcon className="btn-arrow" />
                </a>
              )}
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
