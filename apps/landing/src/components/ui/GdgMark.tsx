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
