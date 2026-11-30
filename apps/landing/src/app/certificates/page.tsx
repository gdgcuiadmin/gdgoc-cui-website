import type { Metadata } from "next";
import CertificateFinder from "@/components/certificates/CertificateFinder";
import PageHero from "@/components/site/PageHero";
import { listCertificateEvents } from "@/lib/certificates";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Certificates",
  description: "Download your certificate for a GDG on Campus COMSATS Lahore event.",
};

export default async function CertificatesPage() {
  const events = await listCertificateEvents();
  return (
    <>
      <PageHero tone="yellow" label="Certificates" title="Get your certificate.">
        <p className="text-lead max-w-[40ch]">Pick the event, enter the email you registered with, and download a PDF with your name on it.</p>
      </PageHero>
      <section className="certificates tone-paper">
        <div className="wrap">
          <CertificateFinder events={events} />
        </div>
      </section>
    </>
  );
}
