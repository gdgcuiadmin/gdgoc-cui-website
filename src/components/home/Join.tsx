import { ArrowOutIcon } from "@/components/ui/Icons";
import { LINKS } from "@/lib/links";

export default function Join() {
  return (
    <section id="join" className="join tone-red" aria-labelledby="join-title">
      <div className="wrap">
        <h2 id="join-title" className="join-title stretch-text" data-stretch>
          Walk in any time.
        </h2>
        <div className="join-body">
          <p className="max-w-[38ch] text-lead" data-reveal="up">
            Membership is free and open to every COMSATS Lahore student, from any department or
            semester. Join on the GDG community page to get event invites, and hop into the WhatsApp
            group for everything else.
          </p>
          <div className="join-actions" data-reveal="stagger">
            <a className="btn" href={LINKS.community} target="_blank" rel="noreferrer">
              Join on the GDG community page <ArrowOutIcon className="btn-arrow" />
            </a>
            <a className="btn btn-ghost" href={LINKS.whatsapp} target="_blank" rel="noreferrer">
              WhatsApp group
            </a>
            <p className="join-socials">
              Or follow along on{" "}
              <a className="link-underline" href={LINKS.instagram} target="_blank" rel="noreferrer">
                Instagram
              </a>{" "}
              and{" "}
              <a className="link-underline" href={LINKS.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
