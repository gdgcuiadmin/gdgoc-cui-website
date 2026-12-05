import type { Metadata } from "next";

import PageHero from "@/components/site/PageHero";
import TransitionLink from "@/components/site/TransitionLink";
import { ArrowIcon, ArrowOutIcon } from "@/components/ui/Icons";
import { LINKS } from "@/lib/links";

export const metadata: Metadata = {
  title: "Hackathon 2026",
  description:
    "GDG on Campus COMSATS Lahore Hackathon 2026: five device-less challenges held on 13 February 2026 at CAFE, COMSATS Lahore.",
};

const FACTS = [
  { label: "Date", value: "13 Feb 2026" },
  { label: "Venue", value: "CAFE, COMSATS Lahore" },
  { label: "Format", value: "Device-less, open-air" },
  { label: "Challenges", value: "5" },
  { label: "Team size", value: "1 to 4" },
  { label: "Entry", value: "500 PKR per team" },
];

const CHALLENGES = [
  {
    title: "Find the Bugs",
    format: "Solo",
    description:
      "Spot logic flaws in printed code snippets in Python, C++ or Java. No syntax errors, just logic.",
    made: [
      "Wrong data structure for the problem",
      "Mistakes in algorithm steps",
      "Requirements misread in the code",
      "Missing edge cases",
    ],
    rules: ["Pick your language: Python, C++ or Java"],
  },
  {
    title: "Design a Game",
    format: "Team of 2 to 4",
    description:
      "Build a full game prototype on paper around a surprise theme, like “Cyberpunk Recycling” or “Ocean Rescue”.",
    made: [
      "Title and one-line concept",
      "Core mechanics",
      "Win and lose conditions",
      "Three main rules",
      "Sketch of the board or interface",
      "Player progression",
    ],
    rules: ["One GDGoC member per team", "Theme revealed on the day"],
  },
  {
    title: "Draw a Mobile App",
    format: "Team of 2 to 4",
    description:
      "Design 5 to 10 key screens on chart paper for a real problem, such as a mental wellness app for students.",
    made: [
      "Login or profile screen",
      "Main dashboard",
      "Core feature screen",
      "Settings screen",
      "One “wow” screen",
    ],
    rules: ["One GDGoC member per team", "Chart paper provided"],
  },
  {
    title: "See and Solve",
    format: "Solo",
    description: "Visual puzzles about computational thinking. No coding at all.",
    made: [
      "Flowcharts with missing steps",
      "Data flow diagrams with waste in them",
      "Pattern sequences: predict the next",
      "Physical layout puzzles",
    ],
    rules: ["Visual and logical thinking only"],
  },
  {
    title: "Real World Solution",
    format: "Team of 2 to 4",
    description: "Design a tech solution for one of the 17 UN Sustainable Development Goals.",
    made: [
      "Problem statement",
      "Proposed tech, software and hardware",
      "Architecture or user flow diagram",
      "3 to 5 key features",
      "3 or more implementation challenges",
      "How you'd measure impact",
    ],
    rules: ["Internet allowed for this one only", "One GDGoC member per team"],
  },
];

const RULES = [
  {
    title: "Team check",
    detail: "Every team needed at least one GDGoC member, checked on arrival.",
  },
  {
    title: "No internet",
    detail: "Internet and devices were off-limits in every challenge except Real World Solution.",
  },
  {
    title: "Everything provided",
    detail: "Paper, chart paper, markers and code printouts were all on the table.",
  },
  { title: "Be on time", detail: "Instructions came at check-in, so late arrivals lost time." },
];

const FAQ = [
  {
    q: "What did people bring?",
    a: "A student ID, a pen or pencil, and ideas. Everything else was provided on site. No devices needed.",
  },
  {
    q: "How were teams checked for GDGoC membership?",
    a: "At check-in, one team member showed proof of membership: a member ID, a confirmation email or their community profile.",
  },
  {
    q: "Could you enter more than one challenge?",
    a: "Yes, as long as the timings didn't overlap.",
  },
  {
    q: "How was judging done?",
    a: "Industry experts and GDG mentors judged each challenge on creativity, technical accuracy, problem-solving, presentation and originality.",
  },
  { q: "What did winners get?", a: "Certificates, GDG swag and a shout-out on our channels." },
];

export default function HackathonPage() {
  return (
    <>
      <PageHero tone="blue" label="Hackathon 2026 · held 13 Feb 2026" title="Think. Design. Solve.">
        <p className="max-w-[44ch] text-lead">
          Five challenges, no laptops: an open-air, pen-and-paper hackathon at CAFE, COMSATS Lahore.
          This one&rsquo;s over. Thank you to everyone who came.
        </p>
      </PageHero>

      <section className="hack-facts tone-ink" aria-label="At a glance">
        <dl className="wrap hack-facts-grid" data-reveal="stagger">
          {FACTS.map((fact) => (
            <div key={fact.label}>
              <dt className="label">{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="hack-challenges tone-paper" aria-labelledby="challenges-title">
        <div className="wrap">
          <h2 id="challenges-title" className="hack-title stretch-text" data-stretch>
            The five challenges
          </h2>
          <ol className="hack-list">
            {CHALLENGES.map((challenge) => (
              <li key={challenge.title} className="hack-item" data-reveal="up">
                <div className="hack-item-head">
                  <h3 className="text-h2">{challenge.title}</h3>
                  <p className="label">{challenge.format}</p>
                </div>
                <p className="hack-item-desc text-lead">{challenge.description}</p>
                <div className="hack-item-cols">
                  <div>
                    <p className="label">What you handed in</p>
                    <ul className="hack-bullets">
                      {challenge.made.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="label">Rules</p>
                    <ul className="hack-bullets">
                      {challenge.rules.map((rule) => (
                        <li key={rule}>{rule}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="hack-rules tone-yellow" aria-labelledby="rules-title">
        <div className="wrap">
          <h2 id="rules-title" className="text-h1" data-reveal="lines">
            House rules
          </h2>
          <ul className="hack-rules-grid" data-reveal="stagger">
            {RULES.map((rule) => (
              <li key={rule.title}>
                <p className="text-h3">{rule.title}</p>
                <p className="mt-3">{rule.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="hack-faq tone-paper" aria-labelledby="faq-title">
        <div className="wrap hack-faq-layout">
          <h2 id="faq-title" className="text-h1" data-reveal="lines">
            Questions people asked
          </h2>
          <div className="faq-list">
            {FAQ.map((item) => (
              <details key={item.q} className="faq-item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="hack-next tone-green">
        <div className="wrap hack-next-layout">
          <p className="max-w-[16ch] text-h1" data-reveal="lines">
            The next one is being planned.
          </p>
          <div className="flex flex-wrap gap-4" data-reveal="up">
            <a className="btn" href={LINKS.whatsapp} target="_blank" rel="noreferrer">
              Hear about it first on WhatsApp <ArrowOutIcon className="btn-arrow" />
            </a>
            <TransitionLink className="btn btn-ghost" href="/#events">
              See all events <ArrowIcon className="btn-arrow" />
            </TransitionLink>
          </div>
        </div>
      </section>
    </>
  );
}
