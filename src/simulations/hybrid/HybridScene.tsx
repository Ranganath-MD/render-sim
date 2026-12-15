import type { Frame } from "../../engine/simulationEngine";
import { useSim } from "../../store/simulationStore";
import { C, Chip, Hot, Plate, T } from "../../components/illustrations/primitives";
import { BrowserWindow } from "../../components/illustrations/infrastructure";
import { ConnectionPath, Packet } from "../../components/simulation/Packet";
import { PageSections, reached, type Sec } from "../common/scenes/shared";
import type { Point } from "../../engine/packetEngine";

const LANES = [
  { k: "build", n: "Build time", y: 90 },
  { k: "cache", n: "CDN and data cache", y: 230 },
  { k: "server", n: "Server, per request", y: 370 },
  { k: "browser", n: "Browser", y: 510 },
];

export default function HybridScene({ f, t }: { f: Frame; t: number }) {
  const planning = f.stage.id === "plan";
  const sent = reached(f, "send", "paint");
  const secs: Sec[] = [
    {
      name: "Navigation",
      h: 40,
      state: planning || reached(f, "prerender", "store") ? (planning || sent ? 2 : 1) : 0,
      color: C.net,
      tag: "static (SSG)",
    },
    { name: "Product details", h: 96, state: planning || sent ? 2 : 0, color: C.html, tag: "SSR" },
    {
      name: "Cart",
      h: 48,
      state: planning || reached(f, "cart", "cart") ? 2 : 0,
      color: C.js,
      tag: "client",
    },
    {
      name: "Recommendations",
      h: 80,
      state: planning || reached(f, "recs", "show") ? 2 : sent ? 1 : 0,
      color: C.css,
      tag: "deferred",
      pulse: true,
    },
  ];
  const hit = useSim((s) => s.m.hit);
  const tokens: [string, number, string, boolean][] = [
    [
      "Navigation HTML",
      0,
      C.net,
      reached(f, "prerender", "render") || (planning && f.on("assign")),
    ],
    ["Navigation HTML (copy)", 1, C.net, reached(f, "prerender", "store")],
    [
      `product:42 data (${hit ? "hit" : "miss then filled"})`,
      1,
      C.accent,
      reached(f, "cached", "ready"),
    ],
    ["Product HTML", 2, C.html, reached(f, "ssr", "render")],
    ["Recommendations HTML", 2, C.css, reached(f, "recs", "send")],
    ["Cart component + local data", 3, C.js, reached(f, "cart", "js")],
  ];
  const seen = [0, 0, 0, 0];
  const send: Point[] = [
    [700, 400],
    [700, 530],
  ];
  return (
    <g>
      <Plate x={16} y={50} w={380} h={600} title="One page" color={C.net} />
      <g transform="translate(36 90)">
        <Hot id="browser" label="Browser page">
          <rect x={-4} y={-4} width={344} height={50} fill="transparent" />
        </Hot>
        <BrowserWindow x={0} y={0} w={340} h={500} url="shop.example.com/products">
          <PageSections x={14} y={66} w={312} secs={secs} />
        </BrowserWindow>
      </g>
      <Plate x={410} y={50} w={774} h={600} title="Where each part is made" color={C.accent} />
      {LANES.map((l) => (
        <g key={l.k}>
          <rect
            x={424}
            y={l.y}
            width={746}
            height={110}
            rx={4}
            fill="none"
            style={{ stroke: C.line }}
            strokeDasharray={l.k === "build" ? "5 5" : undefined}
          />
          <T
            x={438}
            y={l.y + 22}
            anchor="start"
            size={13}
            weight={600}
            color={l.k === "build" ? C.js : C.muted}
          >
            {l.n}
          </T>
        </g>
      ))}
      {tokens.map(([name, lane, color, on]) => {
        const i = seen[lane]++;
        return (
          <Chip
            key={name}
            x={600 + (i % 2) * 330}
            y={LANES[lane].y + 56 + Math.floor(i / 2) * 36}
            w={290}
            size={12}
            label={name}
            color={color}
            on={on}
          />
        );
      })}
      <ConnectionPath path={send} color={C.html} flow={f.active("send") ? t : undefined} />
      <Packet path={send} f={f.p("send")} type="html" label="HTML" />
      <Packet
        path={[
          [1100, 400],
          [1100, 530],
        ]}
        f={f.stage.id === "recs" ? f.p("send") : 0}
        type="html"
        label="late chunk"
      />
      <T x={800} y={636} size={13} color={C.muted}>
        {planning
          ? "Each region uses the strategy that suits how often it changes and who sees it."
          : "Independent paths, then combined in the browser."}
      </T>
    </g>
  );
}
