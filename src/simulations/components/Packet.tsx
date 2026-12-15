import { pointAlong, toPath, type Point } from "../../engine/packetEngine";
import type { DataType } from "../../types/simulation";
import { C, mix, T } from "../../components/illustrations/primitives";

export const DATA_COLOR: Record<DataType, string> = {
  http: C.net,
  dns: C.net,
  tcp: C.net,
  tls: C.accent,
  sql: C.accent,
  json: C.accent,
  html: C.html,
  css: C.css,
  js: C.js,
};

/** A packet at fraction f of a route. It exists only while in flight unless `hold` is set. */
export function Packet({
  path,
  f,
  type,
  label,
  hold = false,
}: {
  path: Point[];
  f: number;
  type: DataType;
  label?: string;
  hold?: boolean;
}) {
  if (f <= 0 || (f >= 1 && !hold)) return null;
  const [x, y] = pointAlong(path, f);
  const color = DATA_COLOR[type];
  return (
    <g style={{ pointerEvents: "none" }}>
      {[0.035, 0.07].map((back, i) => {
        const [tx, ty] = pointAlong(path, f - back);
        return (
          <circle
            key={i}
            cx={tx}
            cy={ty}
            r={3.5 - i}
            style={{ fill: color }}
            opacity={0.5 - i * 0.2}
          />
        );
      })}
      <g transform={`translate(${x} ${y})`}>
        <path d="M-11 0L0 -7L11 0L0 7Z" style={{ fill: color }} />
        <path d="M-11 0V5L0 12V7Z" style={{ fill: mix(color, 70) }} />
        <path d="M11 0V5L0 12V7Z" style={{ fill: mix(color, 45) }} />
        {label && (
          <>
            <rect
              x={-label.length * 4 - 7}
              y={-31}
              width={label.length * 8 + 14}
              height={19}
              rx={3}
              style={{ fill: C.canvas, stroke: color }}
            />
            <T x={0} y={-17.5} size={12} mono>
              {label}
            </T>
          </>
        )}
      </g>
    </g>
  );
}

export function ConnectionPath({
  path,
  color = C.line,
  flow,
}: {
  path: Point[];
  color?: string;
  flow?: number;
}) {
  const d = toPath(path);
  return (
    <g fill="none">
      <path
        d={d}
        style={{ stroke: C.line }}
        strokeWidth={5}
        opacity={0.45}
        strokeLinejoin="round"
      />
      <path
        d={d}
        style={{ stroke: color }}
        strokeWidth={1.5}
        strokeDasharray="5 9"
        strokeDashoffset={flow === undefined ? 0 : -flow / 30}
      />
    </g>
  );
}
