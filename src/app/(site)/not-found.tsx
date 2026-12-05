import GateMark from "@/components/gate/GateMark";
import TransitionLink from "@/components/site/TransitionLink";
import { ArrowIcon } from "@/components/ui/Icons";

export default function NotFound() {
  return (
    <section className="not-found tone-paper">
      <div className="wrap not-found-layout">
        <div>
          <p className="label">404</p>
          <h1 className="mt-4 text-display">Wrong turn.</h1>
          <p className="mt-6 max-w-[32ch] text-lead">
            This page isn&rsquo;t on campus. It may have moved, or the link has a typo.
          </p>
          <TransitionLink href="/" className="btn mt-10">
            Back to the gate <ArrowIcon className="btn-arrow" />
          </TransitionLink>
        </div>
        <GateMark className="not-found-gate" />
      </div>
    </section>
  );
}
