import type { ReactNode, KeyboardEvent } from "react";
import { useSim } from "../../store/simulationStore";

export const C = {
  net: "var(--net)",
  html: "var(--html)",
  css: "var(--css)",
  js: "var(--js)",
  accent: "var(--accent)",
  error: "var(--error)",
  text: "var(--text)",
  muted: "var(--muted)",
  line: "var(--line)",
  surface: "var(--surface)",
  canvas: "var(--canvas)",
};
export const mix = (color: string, pct: number, base = "var(--surface)") =>
  `color-mix(in srgb, ${color} ${pct}%, ${base})`;
export const COS = 0.866,
  SIN = 0.5;

export function T({
  x,
  y,
  children,
  size = 14,
  color = C.text,
  anchor = "middle",
  mono = false,
  weight = 500,
  opacity = 1,
}: Readonly<{
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: "start" | "middle" | "end";
  mono?: boolean;
  weight?: number;
  opacity?: number;
}>) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor={anchor}
      fontWeight={weight}
      opacity={opacity}
      className={mono ? "mono" : undefined}
      style={{ fill: color, whiteSpace: "pre" }}
    >
      {children}
    </text>
  );
}

/** Anything clickable in a scene. Selecting it opens its internals in the inspector. */
export function Hot({
  id,
  label,
  node,
  children,
}: Readonly<{ id: string; label: string; node?: string; children: ReactNode }>) {
  const selected = useSim((s) => s.selected === id && (node ? s.node === node : true));
  const open = () => useSim.getState().set({ selected: id, node: node ?? null, tab: "step" });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      open();
    }
  };
  return (
    <g
      className={`hot${selected ? " hot-on" : ""}`}
      role="button"
      tabIndex={0}
      aria-label={`Inspect ${label}`}
      onClick={open}
      onKeyDown={onKey}
    >
      {children}
    </g>
  );
}

export function Fade({
  show,
  children,
  dim = 0,
}: Readonly<{ show: boolean; children: ReactNode; dim?: number }>) {
  return (
    <g
      style={{
        opacity: show ? 1 : dim,
        transition: "opacity .25s",
        pointerEvents: show || dim ? undefined : "none",
      }}
    >
      {children}
    </g>
  );
}

/** A box standing on the floor at (cx, cy): three faces in isometric view, one in flat view. */
export function IsoBox({
  cx,
  cy,
  w,
  d,
  h,
  color = C.line,
  tint = 14,
  active = false,
}: Readonly<{
  cx: number;
  cy: number;
  w: number;
  d: number;
  h: number;
  color?: string;
  tint?: number;
  active?: boolean;
}>) {
  const iso = useSim((s) => s.view === "iso");
  const stroke = active ? color : C.line;
  if (!iso) {
    const fw = (w + d) * COS * 0.9;
    return (
      <rect
        x={cx - fw / 2}
        y={cy - h}
        width={fw}
        height={h}
        rx={4}
        style={{ fill: mix(color, active ? tint + 10 : tint), stroke }}
        strokeWidth={active ? 2 : 1.2}
      />
    );
  }
  // Floor corners: left, front, right, back.
  const ox = cx - ((w - d) * COS) / 2,
    oy = cy - ((w + d) * SIN) / 2;
  const P = (i: number, j: number, k: number) => `${ox + (i - j) * COS},${oy + (i + j) * SIN - k}`;
  const face = (pts: string[], fill: number) => (
    <polygon
      points={pts.join(" ")}
      style={{ fill: mix(color, fill), stroke }}
      strokeWidth={active ? 1.8 : 1}
      strokeLinejoin="round"
    />
  );
  return (
    <g>
      {face([P(0, d, 0), P(w, d, 0), P(w, d, h), P(0, d, h)], tint)}
      {face([P(w, 0, 0), P(w, d, 0), P(w, d, h), P(w, 0, h)], Math.max(4, tint - 7))}
      {face([P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h)], tint + (active ? 20 : 9))}
    </g>
  );
}

/** A named region of a scene, drawn as a floor plate so it never reads as a dashboard card. */
export function Plate({
  x,
  y,
  w,
  h,
  title,
  color = C.line,
  active = false,
}: Readonly<{
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  color?: string;
  active?: boolean;
}>) {
  const iso = useSim((s) => s.view === "iso");
  const k = iso ? 14 : 0;
  return (
    <g>
      {iso && (
        <path
          d={`M${x} ${y + h}l${k} ${k * 0.7}h${w}v${-h}l${-k} ${-k * 0.7}v${h}z`}
          style={{ fill: mix(color, 10, C.canvas), stroke: C.line }}
        />
      )}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={3}
        style={{ fill: mix(color, active ? 7 : 2, C.canvas), stroke: active ? color : C.line }}
        strokeWidth={active ? 1.8 : 1}
      />
      <T
        x={x + 12}
        y={y + 22}
        anchor="start"
        size={13}
        color={active ? C.text : C.muted}
        weight={600}
      >
        {title}
      </T>
    </g>
  );
}

/** A small tag used for tree nodes and data items. */
export function Chip({
  x,
  y,
  label,
  color = C.line,
  w,
  on = true,
  size = 13,
}: Readonly<{
  x: number;
  y: number;
  label: string;
  color?: string;
  w?: number;
  on?: boolean;
  size?: number;
}>) {
  const iso = useSim((s) => s.view === "iso");
  const width = w ?? label.length * size * 0.62 + 18;
  return (
    <g
      style={{
        opacity: on ? 1 : 0,
        transform: on ? "none" : "translateY(-10px)",
        transition: "opacity .25s, transform .25s",
        pointerEvents: on ? undefined : "none",
      }}
    >
      {iso && (
        <rect
          x={x - width / 2 + 4}
          y={y - 9}
          width={width}
          height={24}
          rx={3}
          style={{ fill: mix(color, 22, C.canvas) }}
        />
      )}
      <rect
        x={x - width / 2}
        y={y - 13}
        width={width}
        height={24}
        rx={3}
        style={{ fill: mix(color, 18), stroke: color }}
      />
      <T x={x} y={y + 4} size={size} mono>
        {label}
      </T>
    </g>
  );
}

export const Edge = ({
  a,
  b,
  on = true,
  color = C.line,
}: {
  a: [number, number];
  b: [number, number];
  on?: boolean;
  color?: string;
}) => (
  <path
    d={`M${a[0]} ${a[1]}C${a[0]} ${(a[1] + b[1]) / 2} ${b[0]} ${(a[1] + b[1]) / 2} ${b[0]} ${b[1]}`}
    fill="none"
    style={{ stroke: color, opacity: on ? 1 : 0, transition: "opacity .2s" }}
    strokeWidth={1.4}
  />
);
