import type { Metadata } from "next";
import Image from "next/image";
import PageHero from "@/components/site/PageHero";
import { ArrowOutIcon } from "@/components/ui/Icons";
import { sizedImage } from "@/lib/cloudinary";
import { getMembers, type Member } from "@/lib/content";
import leadPhoto from "../../../../public/assets/lead.jpg";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Team",
  description: "The students who run GDG on Campus COMSATS Lahore.",
};

const LEAD = {
  name: "Waqar Ahmad",
  role: "Organizer (Lead)",
  linkedin: "https://www.linkedin.com/in/waqar-ahmad321/",
};

const MEMBER_TONES = ["var(--color-blue)", "var(--color-red)", "var(--color-yellow)", "var(--color-green)"] as const;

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
      <div className="member-photo slab" style={{ background: MEMBER_TONES[index % MEMBER_TONES.length] }}>
        {member.imageUrl ? (
          <img src={sizedImage(member.imageUrl, 640)} alt={`Portrait of ${member.name}`} loading="lazy" decoding="async" data-reveal="slab" />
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
              <a className="link-underline" href={link.href} target="_blank" rel="noreferrer" aria-label={`${member.name} on ${link.label}`}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default async function TeamPage() {
  const members = await getMembers();
  return (
    <>
      <PageHero tone="green" label="The team" title="The people who run it.">
        <p className="text-lead max-w-[42ch]">Every event, every certificate and this website are made by students who give up their evenings to do it.</p>
      </PageHero>

      <section className="lead tone-paper" aria-labelledby="lead-title">
        <div className="wrap lead-layout">
          <div className="lead-photo slab">
            <Image src={leadPhoto} alt={`Portrait of ${LEAD.name}`} sizes="(min-width: 56rem) 40vw, 100vw" placeholder="blur" data-reveal="slab" />
          </div>
          <div className="lead-text">
            <p className="label">{LEAD.role}</p>
            <h2 id="lead-title" className="text-h1 mt-3" data-reveal="lines">
              {LEAD.name}
            </h2>
            <div className="mt-8 space-y-5" data-reveal="up">
              <p className="text-lead">
                Waqar leads GDG on Campus at COMSATS Lahore. He&rsquo;s a software engineer, hackathon enthusiast and someone who loves turning crazy ideas into things people can actually use. He&rsquo;s passionate about technology, building products and creating opportunities for students to explore what they can do beyond the classroom.
              </p>
              <p>
                With a community of 3,500+ members, the chapter is all about learning, building and making things happen. From hands-on tech sessions and Google-powered learning experiences to hackathons, startup events, company visits and industry collaborations, there&rsquo;s always something happening. Waqar wants to make sure students don&rsquo;t just attend events, but leave with new skills, connections, ideas and things they&rsquo;ve actually built.
              </p>
            </div>
            <a className="btn mt-10" href={LEAD.linkedin} target="_blank" rel="noreferrer">
              Waqar on LinkedIn <ArrowOutIcon className="btn-arrow" />
            </a>
          </div>
        </div>
      </section>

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
            <p className="text-lead mt-10 max-w-[40ch]">The team list is being updated for this semester. Check back soon.</p>
          )}
        </div>
      </section>
    </>
  );
}
