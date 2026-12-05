import type { Metadata, Viewport } from "next";

import SiteDocument, { siteMetadata, siteViewport } from "./(site)/document";
import NotFound from "./(site)/not-found";

// With two root layouts ((site) and admin) there is no app-wide layout, so unmatched URLs render here.
export const metadata: Metadata = siteMetadata;

export const viewport: Viewport = siteViewport;

export default function GlobalNotFound() {
  return (
    <SiteDocument>
      <NotFound />
    </SiteDocument>
  );
}
