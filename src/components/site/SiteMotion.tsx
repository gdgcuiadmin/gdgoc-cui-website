"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import { GOOGLE_HEX } from "@/components/gate/gate-shape";
import { detectMotionTier } from "@/lib/motion-tier";

import { NAVIGATE_EVENT, type NavigateDetail } from "./TransitionLink";

gsap.registerPlugin(ScrollTrigger, SplitText);

const INTERACTIVE = "a[href], button:not(:disabled), summary, label[for], [data-cursor]";
const BRACKET_GAP_PX = 12;
const HEADER_OFFSET_PX = -72;
const REVEAL_START = "top 88%";
const WIPE_COLORS = [GOOGLE_HEX.blue, GOOGLE_HEX.red, GOOGLE_HEX.yellow, GOOGLE_HEX.green];

const motionOn = () => document.documentElement.classList.contains("motion");

function setUpReveals() {
  gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
    const delay = Number(el.dataset.revealDelay ?? 0);
    const scrollTrigger = { trigger: el, start: REVEAL_START, once: true };
    switch (el.dataset.reveal) {
      case "lines":
        SplitText.create(el, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit: (split) => {
            // Masks clip at the line box; tight display leading would cut off descenders without this room.
            split.masks.forEach((mask) => {
              if (mask instanceof HTMLElement)
                Object.assign(mask.style, { paddingBottom: "0.14em", marginBottom: "-0.14em" });
            });
            return gsap.from(split.lines, {
              yPercent: 115,
              duration: 1.1,
              ease: "power4.out",
              stagger: 0.08,
              delay,
              scrollTrigger,
            });
          },
        });
        break;
      case "up":
        gsap.fromTo(
          el,
          { y: 36, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", delay, scrollTrigger },
        );
        break;
      case "fade":
        gsap.fromTo(
          el,
          { opacity: 0 },
          { opacity: 1, duration: 1, ease: "power2.out", delay, scrollTrigger },
        );
        break;
      case "stagger":
        gsap.fromTo(
          el.children,
          { y: 40, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: "power3.out",
            stagger: 0.07,
            delay,
            scrollTrigger,
          },
        );
        break;
      case "slab":
        gsap.fromTo(
          el,
          { clipPath: "polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)" },
          {
            clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)",
            duration: 1.2,
            ease: "power4.inOut",
            delay,
            scrollTrigger,
          },
        );
        break;
    }
  });

  gsap.utils.toArray<HTMLElement>("[data-stretch]").forEach((el) => {
    gsap.fromTo(
      el,
      { "--wdth": 30 },
      {
        "--wdth": 100,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top 98%", end: "top 40%", scrub: true },
      },
    );
  });
}

export default function SiteMotion() {
  const router = useRouter();
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const wipeRef = useRef<HTMLDivElement>(null);
  const bracketsRef = useRef<HTMLDivElement>(null);
  const pendingHashRef = useRef<string | null>(null);
  const coveredRef = useRef(false);

  useEffect(() => {
    if (detectMotionTier() === "static") return;
    document.documentElement.classList.add("motion-ready");
    const lenis = new Lenis({ lerp: 0.1, autoToggle: true });
    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    const hash = pendingHashRef.current ?? (window.location.hash || null);
    pendingHashRef.current = null;
    const target = hash ? document.querySelector(hash) : null;
    if (target instanceof HTMLElement) {
      if (lenis) lenis.scrollTo(target, { immediate: true, offset: HEADER_OFFSET_PX });
      else target.scrollIntoView();
    } else if (coveredRef.current) {
      lenis?.scrollTo(0, { immediate: true });
      window.scrollTo(0, 0);
    }

    const ctx = gsap.context(() => {
      if (motionOn()) setUpReveals();
    });
    const refresh = requestAnimationFrame(() => ScrollTrigger.refresh());

    if (coveredRef.current && wipeRef.current) {
      coveredRef.current = false;
      gsap.to(wipeRef.current.children, {
        yPercent: -100,
        duration: 0.6,
        ease: "power3.inOut",
        stagger: 0.05,
        delay: 0.05,
        onComplete: () => wipeRef.current?.removeAttribute("data-active"),
      });
    }

    return () => {
      cancelAnimationFrame(refresh);
      ctx.revert();
    };
  }, [pathname]);

  useEffect(() => {
    const onNavigate = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const { href } = event.detail as NavigateDetail;
      const url = new URL(href, window.location.href);
      if (url.pathname === window.location.pathname) {
        const target = url.hash ? document.querySelector(url.hash) : null;
        const lenis = lenisRef.current;
        if (target instanceof HTMLElement) {
          if (lenis) lenis.scrollTo(target, { offset: HEADER_OFFSET_PX, duration: 1.4 });
          else target.scrollIntoView({ behavior: "smooth" });
        } else if (lenis) lenis.scrollTo(0, { duration: 1.2 });
        else window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      pendingHashRef.current = url.hash || null;
      const wipe = wipeRef.current;
      if (!motionOn() || !wipe) {
        router.push(href, { scroll: !url.hash });
        return;
      }
      router.prefetch(url.pathname);
      wipe.setAttribute("data-active", "");
      gsap.fromTo(
        wipe.children,
        { yPercent: 100 },
        {
          yPercent: 0,
          duration: 0.5,
          ease: "power3.inOut",
          stagger: 0.05,
          onComplete: () => {
            coveredRef.current = true;
            router.push(href, { scroll: false });
          },
        },
      );
    };
    window.addEventListener(NAVIGATE_EVENT, onNavigate);
    return () => window.removeEventListener(NAVIGATE_EVENT, onNavigate);
  }, [router]);

  useEffect(() => {
    const brackets = bracketsRef.current;
    if (
      !brackets ||
      !motionOn() ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    )
      return;
    let current: HTMLElement | null = null;

    const wrap = (el: HTMLElement, immediate: boolean) => {
      const rect = el.getBoundingClientRect();
      const vars = {
        x: rect.left - BRACKET_GAP_PX,
        y: rect.top + rect.height / 2,
        width: rect.width + BRACKET_GAP_PX * 2,
        opacity: 1,
      };
      if (immediate) gsap.set(brackets, vars);
      else gsap.to(brackets, { ...vars, duration: 0.45, ease: "power3.out", overwrite: true });
    };

    const onOver = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return;
      const el = event.target.closest<HTMLElement>(INTERACTIVE);
      if (!el || el === current) return;
      if (!current)
        gsap.set(brackets, { x: event.clientX, y: event.clientY, width: 0, opacity: 0 });
      current = el;
      wrap(el, false);
    };
    const onOut = (event: PointerEvent) => {
      if (!current) return;
      const next = event.relatedTarget instanceof Node ? event.relatedTarget : null;
      if (next && current.contains(next)) return;
      current = null;
      gsap.to(brackets, {
        x: event.clientX,
        width: 0,
        opacity: 0,
        duration: 0.3,
        ease: "power2.in",
        overwrite: true,
      });
    };
    const onScroll = () => {
      if (current) wrap(current, true);
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <>
      <div ref={wipeRef} className="page-wipe" aria-hidden="true">
        {WIPE_COLORS.map((color) => (
          <span key={color} style={{ background: color }} />
        ))}
      </div>
      <div ref={bracketsRef} className="cursor-brackets" aria-hidden="true">
        <svg viewBox="0 0 14 22" className="cursor-bracket">
          <path d="M11 3 3 11" stroke={GOOGLE_HEX.red} />
          <path d="M3 11l8 8" stroke={GOOGLE_HEX.blue} />
        </svg>
        <svg viewBox="0 0 14 22" className="cursor-bracket">
          <path d="M3 3l8 8" stroke={GOOGLE_HEX.green} />
          <path d="M11 11 3 19" stroke={GOOGLE_HEX.yellow} />
        </svg>
      </div>
    </>
  );
}
