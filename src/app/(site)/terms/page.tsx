import type { Metadata } from "next";

import PageHero from "@/components/site/PageHero";
import { LINKS } from "@/lib/links";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms for using the GDG on Campus COMSATS Lahore website, events and certificates.",
  alternates: { canonical: "/terms" },
};

const EFFECTIVE = "4 December 2026";

interface Section {
  id: string;
  title: string;
  body: React.ReactNode;
}

const SECTIONS: Section[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          This website is run by the Google Developer Groups on Campus chapter at COMSATS University
          Islamabad, Lahore Campus (&ldquo;we&rdquo;, &ldquo;us&rdquo;). We are a student-led
          community. We are not a company, and we are not COMSATS, Google or Google Developer Groups
          themselves.
        </p>
        <p>
          Our chapter is part of the Google Developer Groups programme, and we are hosted by COMSATS
          Lahore. Our community page is at{" "}
          <a className="link-underline" href={LINKS.community} target="_blank" rel="noreferrer">
            gdg.community.dev
          </a>
          .
        </p>
      </>
    ),
  },
  {
    id: "agreement",
    title: "Agreeing to these terms",
    body: (
      <>
        <p>
          By using this website, joining our events or looking up a certificate, you agree to these
          terms. If you do not agree, please do not use the site.
        </p>
        <p>
          You must be able to form a binding agreement where you live. If you are under 18, ask a
          parent or guardian to read these terms with you.
        </p>
      </>
    ),
  },
  {
    id: "affiliation",
    title: "Google, GDG and COMSATS",
    body: (
      <>
        <p>
          Google, Google Developer Groups and the Google logo and colours are trademarks of Google
          LLC. COMSATS is the name of COMSATS University Islamabad. Their names and marks are used
          here to say who we are connected to, and they stay with their owners.
        </p>
        <p>
          Events and activities run under the GDG on Campus programme are also subject to
          Google&rsquo;s own rules for that programme, including its code of conduct, and to the
          rules of COMSATS Lahore when they take place on campus. If those rules are stricter than
          these terms, the stricter rule applies.
        </p>
        <p>
          We speak for our chapter only. Nothing on this site is an official statement from Google
          or from COMSATS.
        </p>
      </>
    ),
  },
  {
    id: "using-the-site",
    title: "Using the site",
    body: (
      <>
        <p>You may use the site for lawful, personal and community purposes. You agree not to:</p>
        <ul>
          <li>
            break, probe or overload the site, or try to get into the admin area or anyone
            else&rsquo;s data;
          </li>
          <li>
            use scripts or bots to guess certificate IDs, harvest email addresses or scrape the site
            at volume;
          </li>
          <li>send spam, abuse or anything unlawful through the contact form;</li>
          <li>
            pretend to be someone else, or misrepresent your connection to us, Google or COMSATS.
          </li>
        </ul>
        <p>We may block access or remove content if we think these rules are being broken.</p>
      </>
    ),
  },
  {
    id: "events",
    title: "Events and community conduct",
    body: (
      <>
        <p>
          Our events are open to students and the wider community unless an event page says
          otherwise. At any event, online or in person, we expect everyone to be respectful and to
          follow the{" "}
          <a
            className="link-underline"
            href="https://developers.google.com/community-guidelines"
            target="_blank"
            rel="noreferrer"
          >
            Google community guidelines
          </a>{" "}
          and COMSATS campus rules.
        </p>
        <p>
          Harassment, discrimination and unsafe behaviour are not tolerated. Organisers may ask a
          person to leave and may bar them from future events. Report any problem to us at{" "}
          <a className="link-underline" href={`mailto:${LINKS.email}`}>
            {LINKS.email}
          </a>
          .
        </p>
        <p>
          Dates, speakers, venues and formats can change or be cancelled. Events are free unless
          stated, and we are not liable for travel or other costs you incur to attend.
        </p>
        <p>
          Photos and video may be taken at events and shared on our channels. If you do not want to
          appear, tell an organiser on the day and we will do our best to respect that.
        </p>
      </>
    ),
  },
  {
    id: "certificates",
    title: "Certificates",
    body: (
      <>
        <p>
          The certificates page lets you find a certificate issued to you by entering its ID and the
          email address it was issued to. A certificate confirms participation in a specific event
          or programme. It is not a degree, a licence or a Google credential.
        </p>
        <p>
          Only use a certificate that was issued to you. Do not alter a certificate or present it as
          something it is not. We may correct or withdraw a certificate that was issued in error or
          obtained by misconduct.
        </p>
      </>
    ),
  },
  {
    id: "your-content",
    title: "What you send us",
    body: (
      <>
        <p>
          When you write to us through the contact form, we use your name, email address and message
          to read and answer it. We keep it only as long as we need it to deal with your message and
          for our records.
        </p>
        <p>
          We use basic analytics to see how the site is used, and we keep the details we hold to run
          events and issue certificates. We do not sell your personal information. You can ask us to
          see, correct or delete what we hold about you by writing to the email address at the end
          of these terms.
        </p>
      </>
    ),
  },
  {
    id: "ownership",
    title: "Ownership",
    body: (
      <>
        <p>
          The design, text, code and original images on this site belong to the chapter or to the
          people who made them. Event photos belong to their photographers. You may share links to
          the site and quote small parts of it with credit. Please ask us before copying more.
        </p>
        <p>
          Third-party names, logos and marks belong to their owners and are not licensed to you by
          these terms.
        </p>
      </>
    ),
  },
  {
    id: "links",
    title: "Other websites",
    body: (
      <p>
        The site links to services we do not run, such as WhatsApp, Instagram, LinkedIn and the GDG
        community platform. They have their own terms and privacy practices. We are not responsible
        for them.
      </p>
    ),
  },
  {
    id: "liability",
    title: "No warranty, limited liability",
    body: (
      <>
        <p>
          The site and our events are run by student volunteers and are provided &ldquo;as
          is&rdquo;. We try to keep the information accurate and the site available, but we do not
          promise that it will be error-free or always online.
        </p>
        <p>
          To the extent the law allows, we are not liable for any loss arising from your use of the
          site or from attending our events, other than loss that the law does not allow us to
          exclude. Nothing in these terms limits your rights under law that cannot be waived.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        We may update these terms from time to time. The date at the top of the page shows when they
        last changed. If you keep using the site after a change, you accept the updated terms.
      </p>
    ),
  },
  {
    id: "law",
    title: "Governing law",
    body: (
      <p>
        These terms are governed by the laws of Pakistan. Any dispute that we cannot settle by
        talking it through is subject to the courts of Lahore, Pakistan.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions about these terms, or requests about your information, go to{" "}
        <a className="link-underline" href={`mailto:${LINKS.email}`}>
          {LINKS.email}
        </a>
        .
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <>
      <PageHero tone="blue" label="Legal" title="Terms of service.">
        <p className="max-w-[40ch] text-lead">
          The ground rules for this website, our events and our certificates.
        </p>
      </PageHero>
      <section className="terms tone-paper">
        <div className="wrap terms-layout">
          <nav className="terms-toc" aria-label="On this page">
            <p className="label">On this page</p>
            <ol>
              {SECTIONS.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="terms-body">
            {SECTIONS.map((section, index) => (
              <section key={section.id} id={section.id} className="terms-section">
                <h2>
                  <span className="terms-num" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </h2>
                {section.body}
              </section>
            ))}
            <p className="terms-updated label">Last updated {EFFECTIVE}</p>
          </div>
        </div>
      </section>
    </>
  );
}
