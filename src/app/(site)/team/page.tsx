import type { Metadata } from "next";
import Image from "next/image";

import PageHero from "@/components/site/PageHero";
import { ArrowOutIcon } from "@/components/ui/Icons";
import { getLead, getMembers, type Lead, type Member } from "@/lib/content";
import { blurPlaceholder } from "@/lib/image-blur";
import { sizedImage } from "@/lib/images";

// Every team edit calls revalidatePath("/team"). The timer only catches changes made straight in the database.
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Team",
  description: "The students who run GDG on Campus COMSATS Lahore.",
};

const MEMBER_TONES = [
  "var(--color-blue)",
  "var(--color-red)",
  "var(--color-yellow)",
  "var(--color-green)",
] as const;

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

function MemberCard({ member, index }: { member: Member; index: number }) {
  return (
    <li className="member">
      <div
        className="member-photo slab"
        style={{ background: MEMBER_TONES[index % MEMBER_TONES.length] }}
      >
        {member.imageUrl ? (
          <img
            src={sizedImage(member.imageUrl, 640)}
            alt={`Portrait of ${member.name}`}
            loading="lazy"
            decoding="async"
            data-reveal="slab"
          />
        ) : (
          <span className="member-initials" aria-hidden="true">
            {initials(member.name)}
          </span>
        )}
      </div>
      <h3 className="member-name">{member.name}</h3>
      <p className="member-role">{member.position}</p>
      {member.department && <p className="label mt-2 text-ink-soft">{member.department}</p>}
      {member.links.length > 0 && (
        <ul className="member-links">
          {member.links.map((link) => (
            <li key={link.href}>
              <a
                className="link-underline"
                href={link.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`${member.name} on ${link.label}`}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

async function LeadSection({ lead }: { lead: Lead }) {
  const [intro, ...rest] = lead.paragraphs;
  const firstName = lead.name.split(/\s+/)[0] ?? lead.name;
  const blurDataURL = lead.imageUrl ? await blurPlaceholder(lead.imageUrl) : undefined;
  return (
    <section className="lead tone-paper" aria-labelledby="lead-title">
      <div className="wrap lead-layout">
        <div className="lead-photo slab">
          {lead.imageUrl && (
            <Image
              src={lead.imageUrl}
              width={800}
              height={1000}
              alt={`Portrait of ${lead.name}`}
              sizes="(min-width: 56rem) 40vw, 100vw"
              placeholder={blurDataURL ? "blur" : "empty"}
              blurDataURL={blurDataURL}
              data-reveal="slab"
            />
          )}
        </div>
        <div className="lead-text">
          <p className="label">{lead.position}</p>
          <h2 id="lead-title" className="mt-3 text-h1" data-reveal="lines">
            {lead.name}
          </h2>
          {intro && (
            <div className="mt-8 space-y-5" data-reveal="up">
              <p className="text-lead">{intro}</p>
              {rest.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          )}
          {lead.linkedinUrl && (
            <a className="btn mt-10" href={lead.linkedinUrl} target="_blank" rel="noreferrer">
              {firstName} on LinkedIn <ArrowOutIcon className="btn-arrow" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

export default async function TeamPage() {
  const [lead, members] = await Promise.all([getLead(), getMembers()]);
  return (
    <>
      <PageHero tone="green" label="The team" title="The people who run it.">
        <p className="max-w-[42ch] text-lead">
          Every event, every certificate and this website are made by students who give up their
          evenings to do it.
        </p>
      </PageHero>

      {lead && <LeadSection lead={lead} />}

      <section className="members tone-paper" aria-labelledby="members-title">
        <div className="wrap">
          <h2 id="members-title" className="members-title stretch-text" data-stretch>
            Core team
          </h2>
          {members.length > 0 ? (
            <ul className="member-grid" data-reveal="stagger">
              {members.map((member, index) => (
                <MemberCard key={member.id} member={member} index={index} />
              ))}
            </ul>
          ) : (
            <p className="mt-10 max-w-[40ch] text-lead">
              The team list is being updated for this semester. Check back soon.
            </p>
          )}
        </div>
      </section>
    </>
  );
}
