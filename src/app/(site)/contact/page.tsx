import type { Metadata } from "next";

import ContactForm from "@/components/contact/ContactForm";
import PageHero from "@/components/site/PageHero";
import { ArrowOutIcon } from "@/components/ui/Icons";
import { LINKS } from "@/lib/links";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with GDG on Campus COMSATS Lahore about events, speaking, or working together.",
};

const CHANNELS = [
  { label: "WhatsApp group", detail: "Fastest way to hear about events", href: LINKS.whatsapp },
  { label: "Instagram", detail: "@gdgoc.cuilhr", href: LINKS.instagram },
  { label: "LinkedIn", detail: "GDG on Campus COMSATS Lahore", href: LINKS.linkedin },
];

export default function ContactPage() {
  return (
    <>
      <PageHero tone="red" label="Contact" title="Say hello.">
        <p className="max-w-[40ch] text-lead">
          Questions about an event, want to speak at one, or thinking about working with us? Send a
          message. A real person on the team reads every one.
        </p>
      </PageHero>
      <section className="contact tone-paper">
        <div className="wrap contact-layout">
          <ContactForm />
          <aside className="contact-aside" aria-label="Other ways to reach us">
            <p className="label">Email</p>
            <a className="contact-email link-underline" href={`mailto:${LINKS.email}`}>
              {LINKS.email}
            </a>
            <p className="label mt-12">Elsewhere</p>
            <ul className="contact-channels">
              {CHANNELS.map((channel) => (
                <li key={channel.href}>
                  <a href={channel.href} target="_blank" rel="noreferrer">
                    <span className="contact-channel-name">
                      {channel.label} <ArrowOutIcon className="inline-block text-[0.75em]" />
                    </span>
                    <span className="text-small text-ink-soft">{channel.detail}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="label mt-12">Find us</p>
            <p className="mt-3 max-w-[28ch]">
              COMSATS University Islamabad, Lahore Campus, Raiwind Road, Lahore
            </p>
          </aside>
        </div>
      </section>
    </>
  );
}
