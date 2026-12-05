import FooterGate from "@/components/gate/FooterGate";
import { ArrowOutIcon } from "@/components/ui/Icons";
import { LINKS, NAV_ITEMS } from "@/lib/links";

import TransitionLink from "./TransitionLink";

const SOCIALS = [
  { label: "WhatsApp group", href: LINKS.whatsapp },
  { label: "Instagram", href: LINKS.instagram },
  { label: "LinkedIn", href: LINKS.linkedin },
  { label: "GDG community page", href: LINKS.community },
];

export default function Footer() {
  return (
    <footer className="site-footer tone-ink">
      <div className="wrap site-footer-top">
        <p className="site-footer-say" data-reveal="lines">
          See you at the next one.
        </p>
        <FooterGate />
      </div>

      <div className="wrap site-footer-grid">
        <div>
          <p className="label site-footer-heading">Write to us</p>
          <a className="site-footer-email link-underline" href={`mailto:${LINKS.email}`}>
            {LINKS.email}
          </a>
          <p className="mt-4 max-w-[30ch] text-small opacity-80">
            COMSATS University Islamabad, Lahore Campus, Raiwind Road, Lahore
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="label site-footer-heading">Pages</p>
          <ul className="site-footer-list">
            <li>
              <TransitionLink href="/">Home</TransitionLink>
            </li>
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <TransitionLink href={item.href}>{item.label}</TransitionLink>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="label site-footer-heading">Elsewhere</p>
          <ul className="site-footer-list">
            {SOCIALS.map((social) => (
              <li key={social.href}>
                <a href={social.href} target="_blank" rel="noreferrer">
                  {social.label} <ArrowOutIcon className="inline-block text-[0.8em]" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="wrap site-footer-base">
        <p>© {new Date().getFullYear()} Google Developer Groups on Campus, COMSATS Lahore</p>
        <p>
          <TransitionLink href="/terms" className="link-underline">
            Terms
          </TransitionLink>
          {" · "}
          <TransitionLink href="/privacy" className="link-underline">
            Privacy
          </TransitionLink>
          {" · "}
          Site by{" "}
          <a className="link-underline" href={LINKS.credit} target="_blank" rel="noreferrer">
            Waqar Ahmad
          </a>
        </p>
      </div>
    </footer>
  );
}
