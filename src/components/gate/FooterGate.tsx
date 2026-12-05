"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";

import { canvasPixelRatio, detectMotionTier } from "@/lib/motion-tier";

import { GateRenderer, hexToRgb, type GateColors } from "./gate-renderer";
import { GOOGLE_HEX } from "./gate-shape";
import GateMark from "./GateMark";

gsap.registerPlugin(ScrollTrigger);

const COLORS: GateColors = {
  background: hexToRgb("#151412"),
  slab: hexToRgb("#e9e4d9"),
  portal: hexToRgb(GOOGLE_HEX.blue),
};
const MAX_YAW = 0.22;
const MOUNT_MARGIN = "600px";

// The gate again at the bottom of every page, turning to face you.
export default function FooterGate() {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas || detectMotionTier() !== "full") return;

    let renderer: GateRenderer | null = null;
    let trigger: ScrollTrigger | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let progress = 0;
    let yaw = 0;
    let targetYaw = 0;
    let frame = 0;

    const draw = () => renderer?.renderFacing(progress, yaw, COLORS);
    const fit = () => {
      if (!renderer) return;
      renderer.resize(box.clientWidth, box.clientHeight, canvasPixelRatio());
      draw();
    };
    const easeYaw = () => {
      yaw += (targetYaw - yaw) * 0.08;
      draw();
      frame = Math.abs(targetYaw - yaw) > 0.001 ? requestAnimationFrame(easeYaw) : 0;
    };
    const onPointer = (event: PointerEvent) => {
      targetYaw = ((event.clientX / window.innerWidth) * 2 - 1) * MAX_YAW;
      if (!frame) frame = requestAnimationFrame(easeYaw);
    };

    const start = () => {
      renderer = GateRenderer.create(canvas);
      if (!renderer) return;
      box.dataset.renderer = "webgl";
      fit();
      resizeObserver = new ResizeObserver(fit);
      resizeObserver.observe(box);
      trigger = ScrollTrigger.create({
        trigger: box,
        start: "top bottom",
        end: "bottom bottom",
        onUpdate: (self) => {
          progress = self.progress;
          draw();
        },
      });
      window.addEventListener("pointermove", onPointer, { passive: true });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      },
      { rootMargin: MOUNT_MARGIN },
    );
    observer.observe(box);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      resizeObserver?.disconnect();
      trigger?.kill();
      renderer?.dispose();
      delete box.dataset.renderer;
    };
  }, []);

  return (
    <div ref={boxRef} className="footer-gate">
      <canvas ref={canvasRef} className="footer-gate-canvas" aria-hidden="true" />
      <GateMark className="footer-gate-svg" />
    </div>
  );
}
