"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { lookupCertificate } from "@/app/(site)/certificates/actions";
import { ArrowIcon } from "@/components/ui/Icons";
import type { CertificateEvent, CertificateMatch } from "@/lib/certificates";
import { LINKS } from "@/lib/links";

const lookupSchema = z.object({
  certificateId: z.string().min(1, "Pick the event you attended."),
  email: z.email("Enter the email you registered with."),
});

type LookupValues = z.infer<typeof lookupSchema>;
type Result =
  | { kind: "none" }
  | { kind: "found"; match: CertificateMatch }
  | { kind: "missing" }
  | { kind: "error" };

async function fetchBytes(url: string, what: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to load ${what} (${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}

function EmailUs() {
  return (
    <a className="link-underline" href={`mailto:${LINKS.email}`}>
      {LINKS.email}
    </a>
  );
}

export default function CertificateFinder({ events }: { events: CertificateEvent[] }) {
  const [result, setResult] = useState<Result>({ kind: "none" });
  const [building, setBuilding] = useState(false);
  const [buildFailed, setBuildFailed] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LookupValues>({
    resolver: zodResolver(lookupSchema),
    defaultValues: { certificateId: "", email: "" },
  });

  const lookup = async (values: LookupValues) => {
    setBuildFailed(false);
    try {
      const response = await lookupCertificate(values);
      setResult(
        response.kind === "found"
          ? { kind: "found", match: response.match }
          : response.kind === "missing"
            ? { kind: "missing" }
            : { kind: "error" },
      );
    } catch {
      setResult({ kind: "error" });
    }
  };

  const download = async () => {
    if (result.kind !== "found") return;
    setBuilding(true);
    setBuildFailed(false);
    try {
      // The PDF library is large, so it loads only when someone actually downloads.
      const { BUILD_CITY_FONT_PATH, buildCertificatePdf, certificateFileName } =
        await import("@/lib/certificate-pdf");
      const bytes = await buildCertificatePdf({
        template: await fetchBytes(result.match.templateUrl, "certificate template"),
        name: result.match.name,
        eventTitle: result.match.eventTitle,
        loadFont: () => fetchBytes(BUILD_CITY_FONT_PATH, "certificate font"),
      });
      const url = URL.createObjectURL(
        new Blob([bytes.slice().buffer], { type: "application/pdf" }),
      );
      const link = document.createElement("a");
      link.href = url;
      link.download = certificateFileName(result.match.name);
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error(JSON.stringify({ msg: "certificate build failed", error: String(error) }));
      setBuildFailed(true);
    } finally {
      setBuilding(false);
    }
  };

  if (events.length === 0) {
    return (
      <p className="max-w-[44ch] text-lead">
        No certificates have been published yet. If you attended an event and expected one, email{" "}
        <EmailUs />.
      </p>
    );
  }

  return (
    <div className="certificate-finder">
      <form
        className="certificate-form"
        noValidate
        onSubmit={(event) => void handleSubmit(lookup)(event)}
      >
        <div className="field">
          <label htmlFor="certificate-event">Event</label>
          <select
            id="certificate-event"
            aria-invalid={errors.certificateId ? true : undefined}
            aria-describedby={errors.certificateId ? "certificate-event-error" : undefined}
            {...register("certificateId")}
          >
            <option value="">Choose an event</option>
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.eventTitle}
              </option>
            ))}
          </select>
          {errors.certificateId && (
            <p id="certificate-event-error" className="field-error">
              {errors.certificateId.message}
            </p>
          )}
        </div>
        <div className="field">
          <label htmlFor="certificate-email">Email you registered with</label>
          <input
            id="certificate-email"
            type="email"
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? "certificate-email-error" : undefined}
            {...register("email")}
          />
          {errors.email && (
            <p id="certificate-email-error" className="field-error">
              {errors.email.message}
            </p>
          )}
        </div>
        <button className="btn" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Looking…" : "Find my certificate"} <ArrowIcon className="btn-arrow" />
        </button>
      </form>

      <div className="certificate-result" role="status">
        {result.kind === "found" && (
          <div className="certificate-card" data-state="found">
            <p className="label">{result.match.eventTitle}</p>
            <p className="certificate-name">{result.match.name}</p>
            <p className="mt-2">Your certificate is ready.</p>
            <button
              className="btn mt-6"
              type="button"
              onClick={() => void download()}
              disabled={building}
            >
              {building ? "Preparing PDF…" : "Download PDF"} <ArrowIcon className="btn-arrow" />
            </button>
            {buildFailed && (
              <p className="field-error mt-4">
                The PDF didn&rsquo;t build. Try again, or email <EmailUs /> and we&rsquo;ll send it.
              </p>
            )}
          </div>
        )}
        {result.kind === "missing" && (
          <div className="certificate-card" data-state="missing">
            <p className="text-h3">We couldn&rsquo;t find that email for this event.</p>
            <p className="mt-3">
              Check for typos and use the email you registered with. Still stuck? Email <EmailUs />{" "}
              with the event name.
            </p>
          </div>
        )}
        {result.kind === "error" && (
          <div className="certificate-card" data-state="missing">
            <p className="text-h3">Something went wrong on our side.</p>
            <p className="mt-3">
              Try again in a minute. If it keeps happening, email <EmailUs />.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
