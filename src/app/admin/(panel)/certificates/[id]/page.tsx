import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { formatDay } from "@/components/admin/format";
import PageHeader from "@/components/admin/PageHeader";
import { getCertificate } from "@/server/queries/certificates";
import { requirePageRole } from "@/server/session";

import CertificateDetail from "./CertificateDetail";

export const metadata: Metadata = { title: "Certificate" };

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  await requirePageRole("editor");
  const id = z.uuid().safeParse((await params).id);
  const certificate = id.success ? await getCertificate(id.data) : null;
  if (!certificate) notFound();
  return (
    <>
      <PageHeader
        title={certificate.eventTitle}
        description={`Certificate for the event on ${formatDay(certificate.eventDate)}.`}
      />
      <CertificateDetail certificate={certificate} />
    </>
  );
}
