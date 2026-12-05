import type { CSSProperties } from "react";

import { BARS, BAR_RADIUS, GOOGLE_HEX, PORTAL, SLABS, VIEWBOX, pointsAttr } from "./gate-shape";

interface GateMarkProps {
  className?: string;
  label?: string;
}

const order = (index: number) => ({ "--i": index }) as CSSProperties;

export default function GateMark({ className, label }: GateMarkProps) {
  return (
    <svg
      className={className}
      viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.width} ${VIEWBOX.height}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <polygon data-gate-portal points={pointsAttr(PORTAL)} fill="transparent" />
      {SLABS.map((slab, index) => (
        <polygon
          key={slab.id}
          data-gate-slab={slab.id}
          style={order(index)}
          points={pointsAttr(slab.points)}
          fill="currentColor"
        />
      ))}
      <g data-gate-brackets>
        {BARS.map((bar, index) => (
          <line
            key={bar.color}
            data-gate-bar
            style={order(index)}
            x1={bar.from[0]}
            y1={bar.from[1]}
            x2={bar.to[0]}
            y2={bar.to[1]}
            stroke={GOOGLE_HEX[bar.color]}
            strokeWidth={BAR_RADIUS * 2}
            strokeLinecap="round"
          />
        ))}
      </g>
    </svg>
  );
}
