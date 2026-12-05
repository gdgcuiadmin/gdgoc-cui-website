import type { Metadata } from "next";
import Link from "next/link";

import PageHeader from "@/components/admin/PageHeader";
import { listCertificateCandidates } from "@/server/queries/certificates";
import { requirePageRole } from "@/server/session";

import CertificateForm from "../CertificateForm";

export const metadata: Metadata = { title: "New certificate" };

export default async function NewCertificatePage() {
  await requirePageRole("editor");
  const events = await listCertificateCandidates();
  return (
    <>
      <PageHeader title="New certificate" />
      {events.length > 0 ? (
        <CertificateForm events={events} />
      ) : (
        <p className="mt-10 max-w-[60ch] rounded-xl border border-dashed px-6 py-10 text-muted-foreground">
          Every completed event already has a certificate. To add one for another event, set its
          status to completed on the{" "}
          <Link
            href="/admin/events"
            className="font-medium text-foreground underline underline-offset-4"
          >
            events page
          </Link>{" "}
          first.
        </p>
      )}
    </>
  );
}
