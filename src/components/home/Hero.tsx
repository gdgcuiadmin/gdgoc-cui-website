"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

import { GateRenderer, hexToRgb, type GateColors } from "@/components/gate/gate-renderer";
import {
  BEAM_TOP_ID,
  FOCUS,
  GOOGLE_HEX,
  SLABS,
  VIEWBOX,
  centroid,
} from "@/components/gate/gate-shape";
import GateMark from "@/components/gate/GateMark";
import { WALK } from "@/components/gate/walk-phases";
import TransitionLink from "@/components/site/TransitionLink";
import { GdgBracket } from "@/components/ui/GdgMark";
import { ArrowIcon } from "@/components/ui/Icons";
import { LINKS } from "@/lib/links";
import { canvasPixelRatio, detectMotionTier } from "@/lib/motion-tier";

gsap.registerPlugin(ScrollTrigger);

export interface HeroEvent {
  title: string;
  when: string;
}

const PAPER = "#f3efe6";
const SLAB = "#303030";
// Matches --color-blue-deep, so the walk lands seamlessly on the blue section that follows.
const SECTION_BLUE = "#1967d2";
const INTRO_MS = 1900;
const COLORS: GateColors = {
  background: hexToRgb(PAPER),
  slab: hexToRgb(SLAB),
  portal: hexToRgb(SECTION_BLUE),
};
const SVG_ZOOM = 14;
const ZOOMED_VIEWBOX = [
  FOCUS[0] - (FOCUS[0] - VIEWBOX.x) / SVG_ZOOM,
  FOCUS[1] - (FOCUS[1] - VIEWBOX.y) / SVG_ZOOM,
  VIEWBOX.width / SVG_ZOOM,
  VIEWBOX.height / SVG_ZOOM,
].join(" ");

const length = ([start, end]: readonly [number, number]) => end - start;

// Where the gate is actually drawn inside its SVG box: the default "meet" fit centres it.
function drawnGateRect(box: DOMRect) {
  const scale = Math.min(box.width / VIEWBOX.width, box.height / VIEWBOX.height);
  const width = VIEWBOX.width * scale;
  const height = VIEWBOX.height * scale;
  return {
    left: box.left + (box.width - width) / 2,
    top: box.top + (box.height - height) / 2,
    width,
  };
}

export default function Hero({ nextEvent }: { nextEvent?: HeroEvent }) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const gateBox = gateRef.current;
    if (!section || !stage || !canvas || !gateBox) return;

    const tier = detectMotionTier();
    if (tier === "static") return;

    const svg = gateBox.querySelector("svg");
    let renderer: GateRenderer | null = tier === "full" ? GateRenderer.create(canvas) : null;
    let progress = 0;
    let swapTimer = 0;

    const fitRenderer = () => {
      if (!renderer || !svg) return;
      const stageRect = stage.getBoundingClientRect();
      const drawn = drawnGateRect(svg.getBoundingClientRect());
      renderer.resize(stageRect.width, stageRect.height, canvasPixelRatio());
      renderer.frameTo({
        left: drawn.left - stageRect.left,
        top: drawn.top - stageRect.top,
        width: drawn.width,
      });
      renderer.renderWalk(progress, COLORS);
    };

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "none" } });
      // Explicit start values: the CSS intro may still be running when these are recorded.
      tl.fromTo(
        "[data-hero-word='left']",
        { xPercent: 0, opacity: 1 },
        { xPercent: -60, opacity: 0, duration: length(WALK.copyOut) },
        WALK.copyOut[0],
      );
      tl.fromTo(
        "[data-hero-word='right']",
        { xPercent: 0, opacity: 1 },
        { xPercent: 60, opacity: 0, duration: length(WALK.copyOut) },
        WALK.copyOut[0],
      );
      tl.fromTo(
        "[data-hero-foot], .hero-hint",
        { y: 0, opacity: 1 },
        { y: 40, opacity: 0, duration: WALK.copyOut[1] * 0.7 },
        0,
      );
      tl.fromTo(
        "[data-hero-arrived]",
        { opacity: 0, scale: 0.86 },
        { opacity: 1, scale: 1, ease: "power2.out", duration: length(WALK.arrived) },
        WALK.arrived[0],
      );
      // The brackets close in around the words: you're inside the tag.
      tl.fromTo(
        "[data-arrived-bracket='left']",
        { xPercent: -140 },
        { xPercent: 0, ease: "power3.out", duration: length(WALK.arrived) },
        WALK.arrived[0],
      );
      tl.fromTo(
        "[data-arrived-bracket='right']",
        { xPercent: 140 },
        { xPercent: 0, ease: "power3.out", duration: length(WALK.arrived) },
        WALK.arrived[0],
      );
      // Pins the timeline to exactly 0..1 so tween positions read as scroll progress.
      tl.set({}, {}, 1);

      if (!renderer) {
        // Zooming the viewBox keeps the vector sharp and cheap on the low-power devices that get this path.
        if (svg)
          tl.to(
            svg,
            { attr: { viewBox: ZOOMED_VIEWBOX }, ease: "power3.in", duration: length(WALK.camera) },
            WALK.camera[0],
          );
        tl.to(
          "[data-gate-portal]",
          { fill: SECTION_BLUE, duration: length(WALK.portalTint) },
          WALK.portalTint[0],
        );
        SLABS.forEach((slab) => {
          const [x, y] = centroid(slab.points);
          const isBeam = slab.id === BEAM_TOP_ID;
          const offset = {
            x: (x - FOCUS[0]) * 1.4,
            y: (y - FOCUS[1]) * 1.4,
            ease: "power2.in",
            duration: length(WALK.scatter),
          };
          // The beam keeps its colour and carries the brackets with it, as in the 3D version.
          const targets = isBeam
            ? [`[data-gate-slab='${slab.id}']`, "[data-gate-brackets]"]
            : `[data-gate-slab='${slab.id}']`;
          tl.to(
            targets,
            isBeam ? offset : { ...offset, fill: GOOGLE_HEX[slab.scatterColor] },
            WALK.scatter[0],
          );
        });
        tl.to(
          stage,
          { backgroundColor: SECTION_BLUE, duration: length(WALK.flood) },
          WALK.flood[0],
        );
      }

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: tier === "full" ? true : 0.6,
        animation: tl,
        onUpdate: (self) => {
          progress = self.progress;
          renderer?.renderWalk(progress, COLORS);
        },
      });
    }, section);

    const onContextLost = (event: Event) => {
      event.preventDefault();
      renderer = null;
      stage.dataset.renderer = "svg";
    };

    let resizeObserver: ResizeObserver | null = null;
    if (renderer) {
      canvas.addEventListener("webglcontextlost", onContextLost);
      fitRenderer();
      resizeObserver = new ResizeObserver(fitRenderer);
      resizeObserver.observe(stage);
      const introLeft = document.documentElement.classList.contains("intro")
        ? Math.max(0, INTRO_MS - performance.now())
        : 0;
      swapTimer = window.setTimeout(() => {
        stage.dataset.renderer = "webgl";
      }, introLeft);
    }

    return () => {
      window.clearTimeout(swapTimer);
      resizeObserver?.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      ctx.revert();
      renderer?.dispose();
      renderer = null;
      delete stage.dataset.renderer;
    };
  }, []);

  return (
    <section ref={sectionRef} className="hero" aria-labelledby="hero-title">
      <div ref={stageRef} className="hero-stage tone-paper">
        <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
        <h1 id="hero-title" className="sr-only">
          Your way in: Google Developer Groups on Campus, COMSATS University Lahore
        </h1>
        <div className="hero-grid">
          <p className="hero-word hero-word-left" data-hero-word="left" aria-hidden="true">
            Your
          </p>
          <div ref={gateRef} className="hero-gate">
            <GateMark label="The COMSATS Lahore campus gate, with the GDG brackets on top" />
            <p className="hero-hint label" aria-hidden="true">
              Scroll to walk in
            </p>
          </div>
          <p className="hero-word hero-word-right" data-hero-word="right" aria-hidden="true">
            way in.
          </p>
          <div className="hero-foot" data-hero-foot>
            <div className="hero-intro">
              <p className="label">Google Developer Groups on Campus · COMSATS Lahore</p>
              <p className="mt-3 max-w-[34ch] text-lead">
                Free workshops, talks and hackathons, run by students and open to every department.
              </p>
            </div>
            <div className="hero-actions">
              <a className="btn" href={LINKS.community} target="_blank" rel="noreferrer">
                Join the community <ArrowIcon className="btn-arrow" />
              </a>
              <TransitionLink href="/#events" className="hero-next">
                <span className="label">Next event</span>
                <span className="hero-next-title">
                  {nextEvent
                    ? `${nextEvent.title}, ${nextEvent.when}`
                    : "Being planned. See past events"}
                </span>
              </TransitionLink>
            </div>
          </div>
        </div>
        <p className="hero-arrived" data-hero-arrived aria-hidden="true">
          <span className="hero-arrived-side" data-arrived-bracket="left">
            <GdgBracket side="left" className="hero-arrived-bracket" />
          </span>
          <span>You&rsquo;re in.</span>
          <span className="hero-arrived-side" data-arrived-bracket="right">
            <GdgBracket side="right" className="hero-arrived-bracket" />
          </span>
        </p>
      </div>
    </section>
  );
}
