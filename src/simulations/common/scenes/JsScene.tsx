import { clamp, type Frame } from "../../../engine/simulationEngine";
import {
  C,
  Chip,
  Edge,
  Hot,
  IsoBox,
  mix,
  Plate,
  T,
} from "../../../components/illustrations/primitives";
import { ConnectionPath, Packet } from "../../../components/simulation/Packet";
import { Overlap } from "./shared";

type Seg = [number, number, "parse" | "load" | "run" | "block"];
const LANES: { name: string; html: Seg[]; js: Seg[]; note: string; used?: boolean }[] = [
  {
    name: "<script src>",
    note: "blocks the parser",
    html: [
      [0, 30, "parse"],
      [30, 65, "block"],
      [65, 105, "parse"],
    ],
    js: [
      [30, 55, "load"],
      [55, 65, "run"],
    ],
  },
  {
    name: "async",
    note: "runs when it arrives",
    html: [
      [0, 55, "parse"],
      [55, 65, "block"],
      [65, 80, "parse"],
    ],
    js: [
      [30, 55, "load"],
      [55, 65, "run"],
    ],
  },
  {
    name: "defer",
    note: "runs after parsing, in order",
    html: [[0, 70, "parse"]],
    js: [
      [30, 55, "load"],
      [70, 80, "run"],
    ],
  },
  {
    name: 'type="module"',
    note: "deferred, imports too · used here",
    used: true,
    html: [[0, 70, "parse"]],
    js: [
      [30, 52, "load"],
      [52, 62, "load"],
      [70, 80, "run"],
    ],
  },
];
const FILL = { parse: C.html, load: C.net, run: C.js, block: C.error };
const sx = (u: number) => 190 + (u / 110) * 700;

export default function JsScene({ f }: Readonly<{ f: Frame }>) {
  const u = f.p("modes") * 110;
  const steps = [
    { k: "download", n: "Download", x: 150 },
    { k: "parse", n: "Parse (syntax tree)", x: 400 },
    { k: "compile", n: "Compile (bytecode)", x: 650 },
    { k: "execute", n: "Execute", x: 900 },
  ];
  return (
    <g>
      <Plate
        x={16}
        y={16}
        w={1168}
        h={320}
        title="Script loading behaviour"
        color={C.js}
        active={f.active("modes")}
      />
      {(["parse", "load", "run", "block"] as const).map((k, i) => (
        <g key={k}>
          <rect x={620 + i * 140} y={30} width={14} height={10} style={{ fill: FILL[k] }} />
          <T x={640 + i * 140} y={40} anchor="start" size={12} color={C.muted}>
            {["HTML parsing", "download", "execute", "parser blocked"][i]}
          </T>
        </g>
      ))}
      {LANES.map((l, i) => {
        const y = 66 + i * 66;
        const seg = ([a, b, k]: Seg, row: number, j: number) => (
          <rect
            key={`${row}-${j}`}
            x={sx(a)}
            y={y + row * 22}
            width={Math.max(0, sx(clamp(u, a, b)) - sx(a) - 1.5)}
            height={k === "block" ? 8 : 18}
            rx={2}
            style={{ fill: FILL[k] }}
          />
        );
        return (
          <Hot key={l.name} id="jsengine" label={`${l.name} loading`}>
            {l.used && (
              <rect x={24} y={y - 8} width={1152} height={58} style={{ fill: mix(C.js, 10) }} />
            )}
            <T x={36} y={y + 14} anchor="start" mono size={14} weight={600}>
              {l.name}
            </T>
            <T x={172} y={y + 13} anchor="end" size={11} color={C.muted}>
              html
            </T>
            <T x={172} y={y + 35} anchor="end" size={11} color={C.muted}>
              js
            </T>
            <path d={`M${sx(0)} ${y + 20}H${sx(110)}`} style={{ stroke: C.line }} />
            {l.html.map((s, j) => seg(s, 0, j))}
            {l.js.map((s, j) => seg(s, 1, j))}
            <T x={916} y={y + 24} anchor="start" size={12}>
              {l.note}
            </T>
          </Hot>
        );
      })}
      {f.active("modes") && <path d={`M${sx(u)} 52V322`} style={{ stroke: C.text }} />}

      <Plate
        x={16}
        y={350}
        w={1168}
        h={246}
        title="JavaScript engine: this page’s module"
        color={C.js}
        active={f.on("download") && !f.done("execute")}
      />
      <ConnectionPath
        path={[
          [150, 470],
          [900, 470],
        ]}
        color={C.js}
      />
      {steps.map((s) => (
        <Hot key={s.k} id="jsengine" label={s.n}>
          <IsoBox cx={s.x} cy={510} w={74} d={74} h={26} color={C.js} active={f.active(s.k)} />
          <T x={s.x} y={562} weight={600}>
            {s.n}
          </T>
          <g transform={`translate(${s.x} 432)`} opacity={f.on(s.k) ? 1 : 0.25}>
            {s.k === "download" && (
              <>
                <path d="M-18 -34h26l12 12v46h-38z" style={{ fill: mix(C.js, 25), stroke: C.js }} />
                <T x={1} y={6} mono size={14}>
                  JS
                </T>
              </>
            )}
            {s.k === "parse" && (
              <>
                <Edge a={[0, -30]} b={[-26, 0]} color={C.js} />
                <Edge a={[0, -30]} b={[26, 0]} color={C.js} />
                <Edge a={[26, 0]} b={[8, 24]} color={C.js} />
                <Edge a={[26, 0]} b={[44, 24]} color={C.js} />
                {[
                  [0, -30],
                  [-26, 0],
                  [26, 0],
                  [8, 24],
                  [44, 24],
                ].map(([a, b], i) => (
                  <circle key={i} cx={a} cy={b} r={6} style={{ fill: C.js }} />
                ))}
              </>
            )}
            {s.k === "compile" &&
              ["1010 0110", "LdaNamedProp", "CallProperty1"].map((l, i) => (
                <T key={l} x={0} y={-24 + i * 20} mono size={12} color={C.js}>
                  {l}
                </T>
              ))}
            {s.k === "execute" &&
              ["render()", "hydrateRoot()", "main module"].map((l, i) => (
                <Chip
                  key={l}
                  x={0}
                  y={-30 + i * 28}
                  w={130}
                  size={11}
                  label={l}
                  color={C.js}
                  on={f.p("execute") * 3 > 2 - i}
                />
              ))}
          </g>
        </Hot>
      ))}
      {["download", "parse", "compile"].map((k, i) => (
        <Packet
          key={k}
          path={[
            [150 + i * 250, 470],
            [400 + i * 250, 470],
          ]}
          f={f.p(["parse", "compile", "execute"][i]) * 2.5}
          type="js"
        />
      ))}
      <T x={1090} y={404} size={13} weight={600}>
        Memory
      </T>
      {["React", "ReactDOM", "App code"].map((n, i) => (
        <Chip
          key={n}
          x={1090}
          y={438 + i * 36}
          w={120}
          label={n}
          color={C.js}
          on={f.p("execute") * 3 > i + 0.3}
        />
      ))}
      <Overlap f={f} />
    </g>
  );
}
