import { ArrowOutIcon } from "@/components/ui/Icons";
import type { SiteEvent } from "@/lib/content";
import { formatEventDate } from "@/lib/dates";
import { sizedImage } from "@/lib/images";
import { LINKS } from "@/lib/links";

import PastEvents from "./PastEvents";

function NextEvent({ event }: { event: SiteEvent }) {
  const date = formatEventDate(event.date);
  return (
    <article className="next-event" aria-labelledby="next-event-title">
      <p
        className="next-event-date"
        aria-label={`${date.weekday} ${date.day} ${date.month} ${date.year}`}
        data-reveal="up"
      >
        <span className="next-event-day">{date.day}</span>
        <span className="next-event-month">
          {date.month}
          <span className="label">{date.weekday}</span>
        </span>
      </p>
      <div className="next-event-body" data-reveal="up" data-reveal-delay="0.1">
        <p className="label">Next up</p>
        <h3 id="next-event-title" className="mt-3 text-h2">
          {event.title}
        </h3>
        <p className="mt-4 font-mono text-small">
          {[event.time, event.location].filter(Boolean).join(" · ")}
        </p>
        {event.description && <p className="mt-5 max-w-[52ch]">{event.description}</p>}
        <div className="mt-8 flex flex-wrap items-center gap-4">
          {event.registrationUrl && (
            <a className="btn" href={event.registrationUrl} target="_blank" rel="noreferrer">
              Register <ArrowOutIcon className="btn-arrow" />
            </a>
          )}
          <a className="btn btn-ghost" href={LINKS.whatsapp} target="_blank" rel="noreferrer">
            Get updates on WhatsApp
          </a>
        </div>
      </div>
      {event.imageUrl && (
        <div className="next-event-poster slab">
          <img
            src={sizedImage(event.imageUrl, 900)}
            alt={`Poster for ${event.title}`}
            loading="lazy"
            decoding="async"
            data-reveal="slab"
          />
        </div>
      )}
    </article>
  );
}

function NothingPlanned() {
  return (
    <div className="nothing-planned" data-reveal="up">
      <p className="nothing-planned-title">
        Nothing on the calendar yet. Something&rsquo;s being planned.
      </p>
      <p className="mt-5 max-w-[46ch]">
        New events go to the WhatsApp group first, usually a week or two before the day.
      </p>
      <a className="btn mt-8" href={LINKS.whatsapp} target="_blank" rel="noreferrer">
        Join the WhatsApp group <ArrowOutIcon className="btn-arrow" />
      </a>
    </div>
  );
}

export default function Events({ upcoming, past }: { upcoming: SiteEvent[]; past: SiteEvent[] }) {
  const [next, ...later] = upcoming;
  return (
    <section id="events" className="events tone-yellow" aria-labelledby="events-title">
      <div className="wrap">
        <h2 id="events-title" className="events-title stretch-text" data-stretch>
          Events
        </h2>
        {next ? <NextEvent event={next} /> : <NothingPlanned />}
        {later.length > 0 && <PastEvents events={later} heading="Also coming up" />}
        {past.length > 0 && <PastEvents events={past} heading="Already happened" />}
      </div>
    </section>
  );
}
