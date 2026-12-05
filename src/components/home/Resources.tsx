import { ArrowOutIcon } from "@/components/ui/Icons";
import type { Resource } from "@/lib/content";

export default function Resources({ resources }: { resources: Resource[] }) {
  const groups = resources.reduce(
    (map, resource) =>
      map.set(resource.category, [...(map.get(resource.category) ?? []), resource]),
    new Map<string, Resource[]>(),
  );
  return (
    <section id="resources" className="resources tone-green" aria-labelledby="resources-title">
      <div className="wrap resources-layout">
        <div className="resources-intro">
          <h2 id="resources-title" className="text-h1" data-reveal="lines">
            Start here
          </h2>
          <p className="mt-5 max-w-[34ch]" data-reveal="up">
            Links the team actually uses and recommends. Free unless it says otherwise.
          </p>
        </div>
        <div className="resources-groups">
          {[...groups.entries()].map(([category, items]) => (
            <div key={category} className="resources-group">
              <h3 className="label resources-category">{category}</h3>
              <ul data-reveal="stagger">
                {items.map((resource) => (
                  <li key={resource.id}>
                    <a
                      className="resource-row"
                      href={resource.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="resource-name">{resource.name}</span>
                      <span className="resource-detail">{resource.description}</span>
                      <ArrowOutIcon className="resource-arrow" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
