import type { Metadata, Viewport } from "next";

import SiteDocument, { siteMetadata, siteViewport } from "./document";

export const metadata: Metadata = siteMetadata;

export const viewport: Viewport = siteViewport;

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteDocument>{children}</SiteDocument>;
}
