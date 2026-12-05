import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import "./globals.css";
import Footer from "@/components/site/Footer";
import Nav from "@/components/site/Nav";
import SiteMotion from "@/components/site/SiteMotion";
import { SITE_URL } from "@/lib/links";

// The public site's <html> shell, shared by the (site) root layout and app/global-not-found.tsx.

const flex = localFont({
  src: "./fonts/google-sans-flex.woff2",
  variable: "--font-flex",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "25% 151%" }],
});

const code = localFont({
  src: "./fonts/google-sans-code.woff2",
  variable: "--font-code",
  weight: "400 600",
  display: "swap",
});

const DESCRIPTION =
  "Google Developer Groups on Campus at COMSATS University Islamabad, Lahore. Free workshops, tech talks, study jams and hackathons, run by students and open to every department.";

export const siteMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "GDG on Campus COMSATS Lahore", template: "%s · GDG on Campus COMSATS Lahore" },
  description: DESCRIPTION,
  keywords: [
    "GDG on Campus",
    "Google Developer Groups",
    "COMSATS Lahore",
    "COMSATS University",
    "student developer community",
    "hackathon Lahore",
    "tech workshops",
    "Flutter",
    "Firebase",
    "Android",
    "Google Cloud",
  ],
  authors: [{ name: "GDG on Campus COMSATS Lahore", url: SITE_URL }],
  openGraph: {
    title: "GDG on Campus COMSATS Lahore",
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "GDG on Campus COMSATS Lahore",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GDG on Campus COMSATS Lahore",
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
  alternates: { canonical: SITE_URL },
  category: "technology",
};

export const siteViewport: Viewport = {
  themeColor: "#f3efe6",
};

// Runs before first paint: turns on motion styles (unless the visitor asked for reduced motion)
// and plays the gate intro once per visit. A fallback reveals content if the app never starts.
const BOOT_SCRIPT = `(function(){var d=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('motion');setTimeout(function(){if(!d.classList.contains('motion-ready'))d.classList.remove('motion')},4000);if(location.pathname!=='/')return;try{if(sessionStorage.getItem('gdg-intro'))return;sessionStorage.setItem('gdg-intro','1')}catch(e){return}d.classList.add('intro');setTimeout(function(){d.classList.remove('intro')},2400)})();`;

export default function SiteDocument({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${flex.variable} ${code.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Nav />
        <main id="main">{children}</main>
        <Footer />
        <SiteMotion />
        {/* Vercel Web Analytics: page views for the public site only; the admin has its own layout without it. */}
        <Analytics />
      </body>
    </html>
  );
}
