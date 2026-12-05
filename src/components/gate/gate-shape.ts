// Corner points traced from public/assets/Group 32.png (the campus-gate logo), in that image's pixels.
// The 3D scene places every corner on the camera ray through its 2D point, so the opening frame
// of the WebGL gate lines up exactly with this vector version.

export type Point = readonly [number, number];
export type GoogleColor = "blue" | "red" | "yellow" | "green";

export const VIEWBOX = { x: 182, y: 1, width: 2617, height: 2324 } as const;

// The point the 3D camera looks at and walks towards: the middle of the gate's opening.
export const FOCUS: Point = [1490, 1163];

// Depth of a corner as a multiple of the distance to the gate's front face.
export const FRONT = 1;
// Makes the underside of the beam come out horizontal in 3D.
export const BACK = (FOCUS[1] - 447.5) / (FOCUS[1] - 636.5);
const WING = 0.82;

export interface Slab {
  id: string;
  points: readonly Point[];
  depths: readonly number[];
  scatterColor: GoogleColor;
}

const flat = (depth: number) => [depth, depth, depth, depth] as const;

// Listed ground-up: the order the gate builds itself in.
export const SLABS: readonly Slab[] = [
  {
    id: "plinth-left-outer",
    points: [
      [563, 1786],
      [742, 1784],
      [680, 2239],
      [483, 2242],
    ],
    depths: flat(FRONT),
    scatterColor: "yellow",
  },
  {
    id: "plinth-left-inner",
    points: [
      [760, 1796],
      [907, 1818],
      [876, 2226],
      [710, 2228],
    ],
    depths: [FRONT, BACK, BACK, FRONT],
    scatterColor: "green",
  },
  {
    id: "plinth-right-inner",
    points: [
      [2098, 1804],
      [2235, 1775],
      [2293, 2207],
      [2140, 2208],
    ],
    depths: [BACK, FRONT, FRONT, BACK],
    scatterColor: "red",
  },
  {
    id: "plinth-right-outer",
    points: [
      [2250, 1768],
      [2409, 1766],
      [2486, 2224],
      [2316, 2226],
    ],
    depths: flat(FRONT),
    scatterColor: "blue",
  },
  {
    id: "wall-left",
    points: [
      [937, 462],
      [1037, 660],
      [915, 1768],
      [773, 1740],
    ],
    depths: [FRONT, BACK, BACK, FRONT],
    scatterColor: "blue",
  },
  {
    id: "wall-right",
    points: [
      [2043, 477],
      [2226, 1731],
      [2100, 1764],
      [1955, 667],
    ],
    depths: [FRONT, FRONT, BACK, BACK],
    scatterColor: "yellow",
  },
  {
    id: "pillar-left",
    points: [
      [876, 32],
      [979, 30],
      [745, 1737],
      [563, 1739],
    ],
    depths: flat(FRONT),
    scatterColor: "red",
  },
  {
    id: "pillar-right",
    points: [
      [2003, 13],
      [2081, 14],
      [2395, 1734],
      [2241, 1736],
    ],
    depths: flat(FRONT),
    scatterColor: "green",
  },
  {
    id: "wing-left",
    points: [
      [609, 373],
      [715, 372],
      [365, 2310],
      [192, 2315],
    ],
    depths: flat(WING),
    scatterColor: "green",
  },
  {
    id: "wing-right",
    points: [
      [2226, 356],
      [2332, 358],
      [2789, 2287],
      [2616, 2286],
    ],
    depths: flat(WING),
    scatterColor: "red",
  },
  {
    id: "beam-under",
    points: [
      [949, 454],
      [2042, 441],
      [1952, 639],
      [1043, 634],
    ],
    depths: [FRONT, FRONT, BACK, BACK],
    scatterColor: "yellow",
  },
  {
    id: "beam-top",
    points: [
      [1001, 22],
      [1986, 11],
      [2035, 401],
      [951, 409],
    ],
    depths: flat(FRONT),
    scatterColor: "blue",
  },
];

export const BEAM_TOP_ID = "beam-top";

// The space you walk through, at the back of the passage.
export const PORTAL: readonly Point[] = [
  [1043, 636],
  [1953, 640],
  [2100, 1764],
  [2140, 2208],
  [876, 2226],
  [915, 1768],
];

export interface Bar {
  color: GoogleColor;
  from: Point;
  to: Point;
}

export const BAR_RADIUS = 31.4;

// The GDG brackets on the beam. Drawn in this order so blue and green overlap red and yellow,
// as in the official mark.
export const BARS: readonly Bar[] = [
  { color: "red", from: [1323.5, 205.9], to: [1433.9, 142.2] },
  { color: "yellow", from: [1654.5, 205.7], to: [1544.9, 268.8] },
  { color: "blue", from: [1323.5, 205.9], to: [1433.9, 269.6] },
  { color: "green", from: [1654.5, 205.7], to: [1544.9, 142.6] },
];

export const GOOGLE_HEX: Record<GoogleColor, string> = {
  blue: "#4285f4",
  red: "#ea4335",
  yellow: "#fbbc04",
  green: "#34a853",
};

export const pointsAttr = (points: readonly Point[]) =>
  points.map(([x, y]) => `${x},${y}`).join(" ");

export const centroid = (points: readonly Point[]): Point => {
  const sum = points.reduce(([ax, ay], [x, y]) => [ax + x, ay + y], [0, 0]);
  return [sum[0] / points.length, sum[1] / points.length];
};
