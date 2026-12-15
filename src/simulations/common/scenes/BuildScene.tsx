import type { Frame } from "../../../engine/simulationEngine";
import type { Point } from "../../../engine/packetEngine";
import { useSim } from "../../../store/simulationStore";
import { C, Chip, Fade, Hot, mix, T } from "../../../components/illustrations/primitives";
import {
  CDN,
  Database,
  HtmlLayers,
  ServerRack,
} from "../../../components/illustrations/infrastructure";
import { ConnectionPath, Packet } from "../../../components/simulation/Packet";

const B: Point = [170, 400],
  DB: Point = [470, 250],
  FILES: Point = [760, 400],
  EDGE: Point = [1040, 400];
const FILE_NAMES = ["products.html", "products.json", "client.js", "app.css"];
const COMPS = ["App", "Header", "ProductPage", "Footer"];

export default function BuildScene({ f, t }: Readonly<{ f: Frame; t: number }>) {
  const isr = useSim((s) => s.strategy === "isr");
  const deploy = f.stage.id === "deploy";
  const exec = deploy ? 1 : f.p("exec"),
    html = deploy ? 1 : f.p("html");
  return (
    <g>
      <rect
        x={20}
        y={90}
        width={1160}
        height={430}
        rx={6}
        fill="none"
        style={{ stroke: C.js }}
        strokeDasharray="6 6"
        opacity={0.5}
      />
      <T x={36} y={114} anchor="start" size={13} weight={600} color={C.js}>
        BUILD TIME: runs once, before anyone visits
      </T>

      <ConnectionPath path={[B, DB]} color={C.accent} flow={f.active("data") ? t : undefined} />
      <ConnectionPath path={[B, FILES]} color={C.html} flow={f.active("html") ? t : undefined} />
      <ConnectionPath
        path={[FILES, EDGE]}
        color={C.net}
        flow={f.active("upload") ? t : undefined}
      />

      <Hot id="builder" label="Build machine">
        <ServerRack
          x={B[0]}
          y={B[1] + 80}
          active={!deploy ? f.stage.ops.some((o) => f.active(o.id)) : false}
          load={exec || 0.3}
          scale={1.15}
        />
        <T x={B[0]} y={B[1] + 140}>
          {isr ? "Generator" : "Build machine"}
        </T>
      </Hot>
      <Hot id="database" label="Database">
        <Database x={DB[0]} y={DB[1] + 80} active={f.active("data")} />
        <T x={DB[0]} y={DB[1] + 126}>
          Database
        </T>
      </Hot>
      <Packet path={[B, DB]} f={f.p("data")} type="sql" label="SQL" />
      <Packet path={[DB, B]} f={f.p("data") * 1.4 - 0.4} type="json" label="data" />

      <Hot id="react" label="Components at build time">
        {COMPS.map((c, i) => (
          <Chip
            key={c}
            x={350 + (i % 2) * 150}
            y={380 + Math.floor(i / 2) * 44}
            w={130}
            label={c}
            color={C.js}
            on={exec * COMPS.length > i}
          />
        ))}
        <T x={425} y={346} size={13} color={C.muted} opacity={exec > 0 ? 1 : 0}>
          React runs here, on the build machine
        </T>
      </Hot>

      <Hot id="html" label="Generated files">
        <HtmlLayers x={FILES[0] - 40} y={FILES[1] + 70} built={html} />
        {FILE_NAMES.map((n, i) => (
          <Chip
            key={n}
            x={FILES[0] + 10}
            y={228 + i * 32}
            w={150}
            size={12}
            label={n}
            color={i === 0 ? C.html : i === 2 ? C.js : i === 3 ? C.css : C.accent}
            on={deploy ? f.p("files") * 4 > i : html * 4 > i}
          />
        ))}
      </Hot>
      <Packet path={[FILES, EDGE]} f={f.p("upload")} type="html" label="upload" />

      <Hot id={isr ? "isrcache" : "cdn"} label="CDN">
        <CDN x={EDGE[0]} y={EDGE[1] + 80} active={f.active("edges") || f.active("upload")} />
        <T x={EDGE[0]} y={EDGE[1] + 138}>
          {isr ? "CDN cache (v1)" : "CDN"}
        </T>
      </Hot>
      {[
        [-110, -150],
        [100, -170],
        [130, -60],
      ].map(([dx, dy], i) => (
        <Fade key={i} show={deploy && f.p("edges") * 3 > i}>
          <circle
            cx={EDGE[0] + dx}
            cy={EDGE[1] + dy + 80}
            r={9}
            style={{ fill: mix(C.accent, 50), stroke: C.accent }}
          />
          <T x={EDGE[0] + dx} y={EDGE[1] + dy + 84} size={9} color="#0c1a15">
            ✓
          </T>
        </Fade>
      ))}

      <g opacity={0.45}>
        <path d="M20 560h1160" style={{ stroke: C.line }} strokeDasharray="3 6" />
        <T x={36} y={590} anchor="start" size={13} weight={600}>
          REQUEST TIME (later)
        </T>
        <T x={36} y={614} anchor="start" size={13} color={C.muted}>
          Visitors have not arrived. Nothing here runs yet.
        </T>
      </g>
    </g>
  );
}
