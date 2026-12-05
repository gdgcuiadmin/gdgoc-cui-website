export type MotionTier = "static" | "lite" | "full";

interface DeviceHints {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

const LOW_MEMORY_GB = 2;
const LOW_CORE_COUNT = 2;

// "full" still depends on WebGL 2 being available; callers fall back to "lite" if it isn't.
export function detectMotionTier(): MotionTier {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "static";
  const hints = navigator as Navigator & DeviceHints;
  if (hints.connection?.saveData) return "lite";
  if ((hints.deviceMemory ?? 8) <= LOW_MEMORY_GB) return "lite";
  if ((navigator.hardwareConcurrency || 8) <= LOW_CORE_COUNT) return "lite";
  return "full";
}

export const isCoarsePointer = () => window.matchMedia("(pointer: coarse)").matches;

export const canvasPixelRatio = () =>
  Math.min(window.devicePixelRatio || 1, isCoarsePointer() ? 1.75 : 2);
