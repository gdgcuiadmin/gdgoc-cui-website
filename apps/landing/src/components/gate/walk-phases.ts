// Scroll choreography for walking through the gate, shared by the WebGL and SVG versions.
// Each phase is a [start, end] slice of the hero's scroll progress (0..1).
export const WALK = {
  copyOut: [0, 0.14],
  portalTint: [0.02, 0.2],
  scatter: [0.16, 0.6],
  camera: [0.06, 0.78],
  flood: [0.76, 0.84],
  arrived: [0.74, 0.88],
} as const satisfies Record<string, readonly [number, number]>;

export const phase = (progress: number, [start, end]: readonly [number, number]) =>
  Math.min(1, Math.max(0, (progress - start) / (end - start)));

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

// Slow approach while the gate breaks apart, then a dive through the opening.
export const approachThenDive = (t: number) => 0.4 * easeInOutCubic(t) + 0.6 * t ** 4;
