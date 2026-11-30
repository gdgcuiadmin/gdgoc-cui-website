import { BARS, BAR_RADIUS, GOOGLE_HEX } from "@/components/gate/gate-shape";

// The GDG brackets on their own, cropped from the gate mark.
export default function GdgMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="1288 106 402 200" aria-hidden="true">
      {BARS.map((bar) => (
        <line
          key={bar.color}
          x1={bar.from[0]}
          y1={bar.from[1]}
          x2={bar.to[0]}
          y2={bar.to[1]}
          stroke={GOOGLE_HEX[bar.color]}
          strokeWidth={BAR_RADIUS * 2}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

const BRACKET_BARS = { left: ["red", "blue"], right: ["yellow", "green"] } as const;

// One half of the GDG mark: "<" (red and blue) or ">" (yellow and green).
export function GdgBracket({ side, className }: { side: "left" | "right"; className?: string }) {
  const bars = BARS.filter((bar) => (BRACKET_BARS[side] as readonly string[]).includes(bar.color));
  const xs = bars.flatMap((bar) => [bar.from[0], bar.to[0]]);
  const ys = bars.flatMap((bar) => [bar.from[1], bar.to[1]]);
  const minX = Math.min(...xs) - BAR_RADIUS;
  const minY = Math.min(...ys) - BAR_RADIUS;
  const viewBox = `${minX} ${minY} ${Math.max(...xs) + BAR_RADIUS - minX} ${Math.max(...ys) + BAR_RADIUS - minY}`;
  return (
    <svg className={className} viewBox={viewBox} aria-hidden="true">
      {bars.map((bar) => (
        <line
          key={bar.color}
          x1={bar.from[0]}
          y1={bar.from[1]}
          x2={bar.to[0]}
          y2={bar.to[1]}
          stroke={GOOGLE_HEX[bar.color]}
          strokeWidth={BAR_RADIUS * 2}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
