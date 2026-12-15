import type { Frame } from "../../engine/simulationEngine";
import type { Point } from "../../engine/packetEngine";
import { useSim } from "../../store/simulationStore";
import { C, Chip, Edge, Hot, Plate, T } from "../../components/illustrations/primitives";
import { BrowserWindow } from "../../components/illustrations/infrastructure";
import { ConnectionPath, Packet } from "../../components/simulation/Packet";
import { PageSections, reached, type Sec } from "../common/scenes/shared";

const WIRE: Point[] = [
  [110, 310],
  [1090, 310],
];
const NODES = [
  { n: "App", x: 200, y: 80 },
  { n: "Header", x: 90, y: 150, p: 0 },
  { n: "ProductInfo", x: 230, y: 150, p: 0 },
  { n: "Suspense", x: 400, y: 150, p: 0 },
  { n: "Reviews", x: 400, y: 215, p: 3 },
];

export default function StreamScene({ f, t }: { f: Frame; t: number }) {
  const m = useSim((s) => s.m);
  const id = f.stage.id;
  const idx = f.stage.index;
  const stages = useSim((s) => s.stages);
  const at = (sid: string) => stages.find((s) => s.id === sid)?.index ?? 99;
  const shown = reached(f, "chunk1", "paint");
  const revealed = reached(f, "reveal", "swap");
  const sel = id === "selective";
  const secs: Sec[] = [
    { name: "Header", h: 44, state: shown ? 2 : 0, color: C.net, hyd: sel && f.done("header") },
    { name: "ProductInfo", h: 84, state: shown ? 2 : 0, color: C.html, hyd: sel && f.done("rest") },
    {
      name: "Reviews",
      h: 84,
      state: revealed ? 2 : shown ? 1 : 0,
      color: C.css,
      hyd: sel && f.done("jump"),
      pulse: true,
      tag: revealed ? "<Suspense>" : undefined,
    },
  ];
  const nodeOn = (i: number) =>
    idx > at("shell")
      ? true
      : i === 0
        ? f.on("call")
        : f.p("render") * 4 > i - 0.5 || (i === 4 && f.on("suspend"));
  const sending1 = id === "chunk1" && f.active("send"),
    sending2 = id === "chunk2" && f.active("send");
  return (
    <g>
      <Plate
        x={16}
        y={16}
        w={600}
        h={260}
        title="Server: React renders into a stream"
        color={C.js}
        active={id === "shell"}
      />
      <Hot id="react" label="Suspense boundary">
        {NODES.map((n, i) => {
          const parent = n.p === undefined ? null : NODES[n.p];
          const suspended =
            n.n === "Reviews" &&
            (id === "shell"
              ? f.on("suspend")
              : idx < at("chunk2") || (id === "chunk2" && !f.done("resolve")));
          return (
            <g key={n.n}>
              {parent && (
                <Edge
                  a={[parent.x, parent.y + 14]}
                  b={[n.x, n.y - 14]}
                  on={nodeOn(i)}
                  color={C.js}
                />
              )}
              <Chip
                x={n.x}
                y={n.y}
                w={n.n === "ProductInfo" ? 110 : 96}
                label={n.n}
                color={suspended ? C.error : n.n === "Suspense" ? C.css : C.js}
                on={nodeOn(i)}
              />
            </g>
          );
        })}
        {((id === "shell" && f.on("fallback")) || (idx > at("shell") && idx < at("chunk2"))) && (
          <Chip x={520} y={215} w={150} label="fallback: skeleton" color={C.muted} size={12} />
        )}
        {suspended(id, f, idx, at) && (
          <T x={400} y={262} size={12} color={C.error}>
            awaiting data
          </T>
        )}
      </Hot>
      <Plate x={632} y={16} w={552} h={260} title="Timing (simulated)" color={C.net} />
      <T
        x={650}
        y={78}
        anchor="start"
        size={14}
      >{`Chunk 1 (shell) leaves at about ${Math.round(m.ttfb - 5)} ms`}</T>
      <T
        x={650}
        y={108}
        anchor="start"
        size={14}
      >{`Chunk 2 (Reviews) follows at about ${Math.round(m.htmlDone)} ms`}</T>
      <T
        x={650}
        y={150}
        anchor="start"
        size={13}
        color={C.muted}
      >{`Without streaming, nothing would be sent until about ${Math.round(m.htmlDone)} ms.`}</T>
      <T x={650} y={178} anchor="start" size={13} color={C.muted}>
        Chunk 2 is hidden HTML plus a tiny inline script that moves it into place.
      </T>

      <ConnectionPath
        path={WIRE}
        color={C.html}
        flow={sending1 || sending2 || f.active("open") ? t : undefined}
      />
      <T x={60} y={344} size={13} weight={600}>
        server
      </T>
      <T x={1140} y={344} size={13} weight={600}>
        browser
      </T>
      <T x={600} y={344} size={12} color={C.muted}>
        {id === "wait"
          ? "response still open: no bytes now, but the page is already on screen"
          : "one HTTP response, sent in pieces"}
      </T>
      {idx >= at("chunk1") && (
        <Chip
          x={330}
          y={280}
          w={190}
          label="chunk 1 · shell HTML"
          color={C.html}
          on={id !== "chunk1" || f.on("send")}
        />
      )}
      {idx >= at("chunk2") && (
        <Chip
          x={780}
          y={280}
          w={210}
          label="chunk 2 · Reviews + script"
          color={C.css}
          on={id !== "chunk2" || f.on("send")}
        />
      )}
      <Packet
        path={WIRE}
        f={f.p("send")}
        type="html"
        label={id === "chunk2" ? "chunk 2" : "chunk 1"}
      />

      <Plate x={16} y={372} w={1168} h={300} title="Browser" color={C.net} />
      <g transform="translate(60 400)">
        <Hot id="browser" label="Browser page">
          <rect x={-10} y={-10} width={420} height={50} fill="transparent" />
        </Hot>
        <BrowserWindow x={0} y={0} w={420} h={260} url="shop.example.com/products">
          <PageSections x={14} y={66} w={392} secs={secs} showHyd={sel} />
        </BrowserWindow>
      </g>
      <g transform="translate(560 410)">
        {(
          [
            ["Shell painted", shown],
            ["Reviews placeholder shown", shown],
            ["Reviews swapped in by inline script", revealed],
            ["Header hydrated", sel && f.done("header")],
            ["Reviews hydrated first (user clicked)", sel && f.done("jump")],
            ["ProductInfo hydrated", sel && f.done("rest")],
          ] as [string, boolean][]
        ).map(([l, on], i) => (
          <g key={l} opacity={on ? 1 : 0.3}>
            <circle cx={6} cy={i * 34} r={6} style={{ fill: on ? C.accent : C.muted }} />
            <T x={22} y={i * 34 + 5} anchor="start" size={14}>
              {l}
            </T>
          </g>
        ))}
        {sel && f.on("click") && (
          <T x={0} y={226} anchor="start" size={13} color={C.js}>
            Reviews hydrate before the others because the user interacted with them.
          </T>
        )}
      </g>
    </g>
  );
}
function suspended(id: string, f: Frame, idx: number, at: (s: string) => number) {
  return (
    id === "wait" || (id === "shell" && f.on("suspend")) || (id === "chunk1" && idx < at("chunk2"))
  );
}
