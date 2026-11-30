import type { ReactNode } from "react";

interface PageHeroProps {
  tone: "blue" | "red" | "yellow" | "green" | "ink";
  label: string;
  title: string;
  children?: ReactNode;
}

export default function PageHero({ tone, label, title, children }: PageHeroProps) {
  return (
    <section className={`page-hero tone-${tone}`}>
      <div className="wrap">
        <p className="label" data-reveal="fade">
          {label}
        </p>
        <h1 className="page-hero-title" data-reveal="lines">
          {title}
        </h1>
        {children && (
          <div className="page-hero-body" data-reveal="up" data-reveal-delay="0.2">
            {children}
          </div>
        )}
      </div>
      <span className="page-hero-slab slab" aria-hidden="true" />
    </section>
  );
}
