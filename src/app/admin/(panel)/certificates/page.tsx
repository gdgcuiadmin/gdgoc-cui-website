import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import PageHeader from "@/components/admin/PageHeader";
import { Button } from "@/components/admin/ui/button";
import { listCertificates } from "@/server/queries/certificates";
import { requirePageRole } from "@/server/session";

import CertificatesTable from "./CertificatesTable";

export const metadata: Metadata = { title: "Certificates" };

export default async function CertificatesPage() {
  await requirePageRole("editor");
  const certificates = await listCertificates();
  return (
    <>
      <PageHeader
        title="Certificates"
        description="Attendees pick the event on /certificates, enter their email, and download a PDF with their name on your template."
        actions={
          <Button asChild>
            <Link href="/admin/certificates/new">
              <Plus /> New certificate
            </Link>
          </Button>
        }
      />
      <CertificatesTable certificates={certificates} />
    </>
  );
}
