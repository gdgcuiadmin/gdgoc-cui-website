import TransitionLink from "@/components/site/TransitionLink";
import { ArrowIcon } from "@/components/ui/Icons";
import { STATS } from "@/lib/links";

const FORMATS = [
  {
    name: "Workshops",
    detail: "Hands-on sessions. Bring a laptop and leave with something that runs.",
    marker: "var(--color-red)",
  },
  {
    name: "Tech talks",
    detail: "People from industry, and our own seniors, on the work they actually do.",
    marker: "var(--color-yellow)",
  },
  {
    name: "Study jams",
    detail: "Learn one Google technology together over a few weeks.",
    marker: "var(--color-green)",
  },
  {
    name: "Hackathons",
    detail: "A day to build something real with a team, judged by people who build for a living.",
    marker: "var(--color-paper)",
  },
];

export default function WhoWeAre() {
  return (
    <section id="about" className="who tone-blue" aria-labelledby="who-title">
      <div className="wrap">
        <p className="label" data-reveal="fade">
          Who we are
        </p>
        <h2 id="who-title" className="who-statement" data-reveal="lines">
          We&rsquo;re students at COMSATS Lahore who like building things. This is where we teach
          each other how.
        </h2>

        <p className="who-numbers" data-reveal="up">
          {STATS.map((stat, index) => (
            <span key={stat.label}>
              <strong>{stat.value}</strong> {stat.label}
              {index < STATS.length - 2 ? ", " : index === STATS.length - 2 ? " and " : "."}
            </span>
          ))}{" "}
          <span className="who-numbers-tail">All of it run by students.</span>
        </p>

        <ul className="who-formats" data-reveal="stagger">
          {FORMATS.map((format) => (
            <li key={format.name} className="who-format">
              <span
                className="who-format-marker slab"
                style={{ background: format.marker }}
                aria-hidden="true"
              />
              <span className="who-format-name">{format.name}</span>
              <span className="who-format-detail">{format.detail}</span>
            </li>
          ))}
        </ul>

        <TransitionLink href="/team" className="btn who-team-link">
          Meet the people who run it <ArrowIcon className="btn-arrow" />
        </TransitionLink>
      </div>
    </section>
  );
}
