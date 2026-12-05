import Events from "@/components/home/Events";
import Gallery from "@/components/home/Gallery";
import Hero from "@/components/home/Hero";
import Join from "@/components/home/Join";
import Resources from "@/components/home/Resources";
import WhoWeAre from "@/components/home/WhoWeAre";
import { getEvents, getPhotos, getResources } from "@/lib/content";
import { formatEventDate } from "@/lib/dates";

// Admin edits revalidate this page. The timer moves events from upcoming to past when their day ends.
export const revalidate = 300;

export default async function HomePage() {
  const [events, photos, resources] = await Promise.all([getEvents(), getPhotos(), getResources()]);
  const next = events.upcoming[0];
  const nextDate = next ? formatEventDate(next.date) : null;

  return (
    <>
      <Hero
        nextEvent={
          next && nextDate
            ? { title: next.title, when: `${nextDate.weekday} ${nextDate.day} ${nextDate.month}` }
            : undefined
        }
      />
      <WhoWeAre />
      <Events upcoming={events.upcoming} past={events.past} />
      {photos.length > 0 && <Gallery photos={photos} />}
      {resources.length > 0 && <Resources resources={resources} />}
      <Join />
    </>
  );
}
