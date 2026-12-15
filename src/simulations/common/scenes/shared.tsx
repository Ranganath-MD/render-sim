import { clamp, lerp, type Frame } from "../../../engine/simulationEngine";
import { C, Chip, Edge, Hot, mix, T } from "../../../components/illustrations/primitives";
import { DOM_NODES } from "../../../data/document";

/** The DOM tree fitted into a box. `count` is how many nodes exist so far. */
export function DomTree({
  x,
  y,
  w,
  h,
  count = 99,
  small = false,
  flag,
  dimHidden = false,
}: Readonly<{
  x: number;
  y: number;
  w: number;
  h: number;
  count?: number;
  small?: boolean;
  flag?: string;
  dimHidden?: boolean;
}>) {
  const at = (n: (typeof DOM_NODES)[number]): [number, number] => [x + n.x * w, y + n.y * h];
  return (
    <g>
      {DOM_NODES.map((n, i) => {
        const parent = DOM_NODES.find((p) => p.id === n.parent);
        return parent ? (
          <Edge key={n.id} a={at(parent)} b={at(n)} on={i < count} color={C.html} />
        ) : null;
      })}
      {DOM_NODES.map((n, i) => {
        const [nx, ny] = at(n);
        const color = flag === n.id ? C.error : C.html;
        return (
          <Hot key={n.id} id="dom" node={n.id} label={`DOM node ${n.tag}`}>
            <g opacity={dimHidden && (n.hidden || n.id === "promo") ? 0.25 : 1}>
              {small ? (
                <circle
                  cx={nx}
                  cy={ny}
                  r={6}
                  style={{ fill: mix(color, 45), stroke: color, opacity: i < count ? 1 : 0 }}
                />
              ) : (
                <Chip x={nx} y={ny} label={n.tag} color={color} on={i < count} />
              )}
            </g>
          </Hot>
        );
      })}
    </g>
  );
}

/** What really happens: these overlap. Spans come from the current simulated timings. */
export function Overlap({ f, y = 624 }: { f: Frame; y?: number }) {
  const m = useSim((s) => s.m);
  const lo = m.ttfb - 5,
    hi = Math.max(m.interactive, m.cssDone + 30) + 5;
  const SPANS = [
    { n: "HTML parse", a: m.ttfb, b: m.htmlDone + 8, c: C.html },
    { n: "CSS fetch + parse", a: m.ttfb + 6, b: m.cssDone, c: C.css },
    { n: "JS fetch + run", a: m.ttfb + 6, b: m.jsExec, c: C.js },
    { n: "First render", a: m.cssDone, b: m.cssDone + 28, c: C.accent },
    { n: "Hydration / start", a: Math.max(m.jsExec, m.htmlDone), b: m.interactive, c: C.net },
  ];
  const sx = (ms: number) => 190 + clamp((ms - lo) / (hi - lo)) * 850;
  const now = clamp(
    lerp(f.stage.clock[0], f.stage.clock[1], clamp(f.local / f.stage.duration)),
    lo,
    hi,
  );
  return (
    <g transform={`translate(0 ${y})`}>
      <T x={20} y={8} anchor="start" size={13} weight={600}>
        In reality, overlapping
      </T>
      <T x={20} y={28} anchor="start" size={12} color={C.muted}>
        simulated timing, ms
      </T>
      {SPANS.map((s, i) => (
        <g key={s.n}>
          <rect
            x={sx(s.a)}
            y={i * 12 - 4}
            width={Math.max(3, sx(s.b) - sx(s.a))}
            height={9}
            rx={2}
            style={{ fill: s.c }}
            opacity={0.75}
          />
          <T x={sx(s.b) + 6} y={i * 12 + 4} anchor="start" size={11} color={C.muted}>
            {s.n}
          </T>
        </g>
      ))}
      <path d={`M${sx(now)} -10V60`} style={{ stroke: C.text }} strokeWidth={1.5} />
    </g>
  );
}

import { useSim } from "../../../store/simulationStore";

/** True once an operation of another stage (or an earlier one in this stage) has finished. */
export function reached(f: Frame, stageId: string, opId?: string) {
  const st = useSim.getState().stages.find((s) => s.id === stageId);
  if (!st) return false;
  if (st.index < f.stage.index) return true;
  if (st.index > f.stage.index) return false;
  return opId ? f.done(opId) : f.on(st.ops[0].id);
}

export interface Sec {
  name: string;
  h: number;
  state: 0 | 1 | 2;
  color: string;
  hyd?: boolean;
  tag?: string;
  pulse?: boolean;
}
/** Page regions inside a browser window: absent, placeholder, or real content. */
export function PageSections({
  x,
  y,
  w,
  secs,
  showHyd = false,
}: {
  x: number;
  y: number;
  w: number;
  secs: Sec[];
  showHyd?: boolean;
}) {
  let top = 0;
  return (
    <g transform={`translate(${x} ${y})`}>
      {secs.map((s) => {
        const y0 = top;
        top += s.h + 8;
        return (
          <g
            key={s.name}
            transform={`translate(0 ${y0})`}
            className={s.pulse && s.state === 1 ? "shimmer" : undefined}
          >
            <rect
              width={w}
              height={s.h}
              rx={4}
              fill="none"
              style={{
                stroke: s.state ? s.color : C.line,
                fill: s.state === 2 ? mix(s.color, 22) : s.state === 1 ? mix(C.muted, 14) : "none",
              }}
              strokeDasharray={s.state === 2 ? undefined : "5 5"}
            />
            <T x={10} y={s.h / 2 + 4} anchor="start" size={13}>
              {s.state === 1 ? `${s.name}: loading…` : s.state === 2 ? s.name : ""}
            </T>
            {s.tag && s.state > 0 && (
              <T x={w - 8} y={16} anchor="end" size={11} mono color={s.color}>
                {s.tag}
              </T>
            )}
            {showHyd && s.state === 2 && (
              <g>
                <circle
                  cx={w - 14}
                  cy={s.h - 12}
                  r={5}
                  style={{ fill: s.hyd ? C.accent : C.muted }}
                />
                <T x={w - 24} y={s.h - 8} anchor="end" size={11} color={s.hyd ? C.accent : C.muted}>
                  {s.hyd ? "interactive" : "not interactive"}
                </T>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}
