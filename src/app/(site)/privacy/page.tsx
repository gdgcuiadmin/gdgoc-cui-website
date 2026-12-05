import type { Metadata } from "next";

import PageHero from "@/components/site/PageHero";
import { LINKS } from "@/lib/links";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "What the GDG on Campus COMSATS Lahore website collects about you, why, who handles it and how to ask us to change or delete it.",
  alternates: { canonical: "/privacy" },
};

const EFFECTIVE = "4 December 2026";

interface Section {
  id: string;
  title: string;
  body: React.ReactNode;
}

const mail = (
  <a className="link-underline" href={`mailto:${LINKS.email}`}>
    {LINKS.email}
  </a>
);

const SECTIONS: Section[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          This website is run by the Google Developer Groups on Campus chapter at COMSATS University
          Islamabad, Lahore Campus (&ldquo;we&rdquo;, &ldquo;us&rdquo;). We are a student-led
          community, and we decide what is collected through this site and why. We are not Google or
          COMSATS.
        </p>
        <p>
          This policy explains what we collect about you, what we do with it and what you can ask us
          to do. It sits alongside our terms of service.
        </p>
      </>
    ),
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    body: (
      <>
        <p>Most of the site needs nothing from you. We collect information in these cases only:</p>
        <ul>
          <li>
            <strong>Contact form.</strong> Your name, email address, subject and message.
          </li>
          <li>
            <strong>Certificates.</strong> If you attended an event that issued certificates, the
            organisers hold your name and the email address you registered with. When you look up a
            certificate, you give us its ID and that email address so we can match them.
          </li>
          <li>
            <strong>Event emails.</strong> When organisers email attendees, for example to send a
            certificate, we use your name and email address and keep a record of whether the message
            was delivered.
          </li>
          <li>
            <strong>Visits.</strong> Basic, anonymous page-view statistics, described below.
          </li>
          <li>
            <strong>Team and gallery.</strong> The names, roles and photos of chapter members, and
            photos from events. Members agree to be listed. Event photos are covered in our terms.
          </li>
          <li>
            <strong>Organiser sign-in.</strong> Chapter organisers who sign in to the admin area
            with Google give us their name, email address and profile picture, and we keep session
            details such as the IP address and browser. Visitors never sign in.
          </li>
        </ul>
        <p>
          We do not ask for passwords, payment details or government ID from visitors, and we do not
          knowingly collect information from children.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use-it",
    title: "How we use it",
    body: (
      <>
        <ul>
          <li>To read and reply to your message.</li>
          <li>To confirm that a certificate belongs to you and let you download it.</li>
          <li>To send you the certificates and event emails you were expecting.</li>
          <li>To see which pages are used so we can improve the site.</li>
          <li>To keep the site and admin area secure.</li>
        </ul>
        <p>
          We do not sell your personal information, we do not use it for advertising and we do not
          build profiles of visitors.
        </p>
      </>
    ),
  },
  {
    id: "analytics",
    title: "Analytics and cookies",
    body: (
      <>
        <p>
          We use Vercel Web Analytics to count page views on the public site. It does not use
          cookies and does not follow you from one site to another. It records the page visited, the
          referring site, and general details such as country, browser and device type.
        </p>
        <p>
          We do not run advertising or tracking cookies. The site keeps one small flag in your
          browser&rsquo;s session storage so that the opening animation plays once per visit. It
          holds no personal information and goes away when you close the tab. Organisers who sign in
          receive a session cookie so they stay signed in.
        </p>
      </>
    ),
  },
  {
    id: "who-handles-it",
    title: "Who handles it",
    body: (
      <>
        <p>
          We share information only with the services that help us run the site, and only as far as
          they need it to do that job:
        </p>
        <ul>
          <li>
            <strong>Vercel</strong> hosts the site, provides analytics and stores uploaded images.
          </li>
          <li>
            <strong>Our database provider</strong> stores certificate and event records.
          </li>
          <li>
            <strong>Our email provider</strong> delivers contact form messages to our inbox, sends
            you an automatic confirmation, and sends event and certificate emails.
          </li>
          <li>
            <strong>Google</strong> signs organisers in to the admin area.
          </li>
        </ul>
        <p>
          These providers may process data on servers outside Pakistan. We may also disclose
          information if the law requires it. Links to WhatsApp, Instagram, LinkedIn and the GDG
          community platform lead to services with their own privacy practices.
        </p>
      </>
    ),
  },
  {
    id: "keeping-it",
    title: "How long we keep it",
    body: (
      <>
        <p>
          Contact messages stay in our inbox only as long as we need them to deal with your message
          and keep our records. Certificate and attendee records are kept so that certificates can
          be verified later, which can mean years. Analytics data is kept in aggregate by Vercel.
        </p>
        <p>If you want any of it removed sooner, ask us, as set out below.</p>
      </>
    ),
  },
  {
    id: "security",
    title: "Keeping it safe",
    body: (
      <p>
        The site is served over HTTPS, access to the admin area is limited to organisers on an
        approved list, and certificate lookups need both the ID and the email address it was issued
        to. We are student volunteers and no system is perfectly secure, so we cannot promise
        absolute protection. If we learn of a breach that affects you, we will tell you.
      </p>
    ),
  },
  {
    id: "your-choices",
    title: "Your choices",
    body: (
      <>
        <p>You can ask us to:</p>
        <ul>
          <li>tell you what we hold about you;</li>
          <li>correct it if it is wrong, for example a misspelt name on a certificate;</li>
          <li>delete it, or stop emailing you.</li>
        </ul>
        <p>
          Write to {mail} from the email address in question and we will answer within a reasonable
          time. We may need to keep a record where the law or a legitimate need, such as verifying a
          certificate already issued, requires it.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        We may update this policy as the site changes. The date at the top of the page shows when it
        last changed. We will not collect new kinds of personal information without updating it
        first.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: <p>Questions about this policy, or requests about your information, go to {mail}.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHero tone="blue" label="Legal" title="Privacy policy.">
        <p className="max-w-[40ch] text-lead">
          What we collect, why, who handles it and how to take it back.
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
