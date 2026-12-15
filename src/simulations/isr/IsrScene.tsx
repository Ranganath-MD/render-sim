import type { Frame } from "../../engine/simulationEngine";
import type { Point } from "../../engine/packetEngine";
import { C, Chip, Fade, Hot, mix, T } from "../../components/illustrations/primitives";
import {
  BrowserWindow,
  CDN,
  Database,
  ServerRack,
} from "../../components/illustrations/infrastructure";
import { ConnectionPath, Packet } from "../../components/simulation/Packet";

const BR: Point = [262, 480],
  CD: Point = [470, 480],
  SV: Point = [800, 480],
  DB: Point = [1050, 480];
const AX = (s: number) => 90 + (s / 90) * 1020;
const REQS = [
  { s: 10, id: "fresh" },
  { s: 75, id: "trigger" },
  { s: 80, id: "updated" },
];

export default function IsrScene({ f, t }: { f: Frame; t: number }) {
  const id = f.stage.id;
  const swapped = id === "updated" || (id === "regen" && f.done("swap"));
  const version = swapped ? 2 : 1;
  const now =
    id === "fresh"
      ? 10
      : id === "expire"
        ? 10 + 55 * f.p("clock")
        : id === "trigger"
          ? 75
          : id === "regen"
            ? 75 + 5 * (f.local / f.stage.duration)
            : 80;
  const created = swapped ? 75 + 5 * 0.9 : 0;
  const stale =
    !swapped && ((id === "expire" && f.done("stale")) || id === "trigger" || id === "regen");
  const busy = id === "regen";
  const serveColor = stale ? C.error : C.accent;
  const arrived = f.done("serve");
  return (
    <g>
      <g>
        <rect
          x={AX(0)}
          y={150}
          width={AX(60) - AX(0)}
          height={14}
          style={{ fill: mix(C.accent, 24, C.canvas) }}
        />
        <rect
          x={AX(60)}
          y={150}
          width={AX(90) - AX(60)}
          height={14}
          style={{ fill: mix(C.error, 24, C.canvas) }}
        />
        <T x={AX(30)} y={142} size={12} color={C.accent}>
          fresh: revalidate = 60 s
        </T>
        <T x={AX(75)} y={142} size={12} color={C.error}>
          stale
        </T>
        {[0, 15, 30, 45, 60, 75, 90].map((s) => (
          <g key={s}>
            <path d={`M${AX(s)} 164v8`} style={{ stroke: C.muted }} />
            <T x={AX(s)} y={188} mono size={11} color={C.muted}>
              {s}s
            </T>
          </g>
        ))}
        {REQS.map((r) => (
          <g key={r.s} opacity={now >= r.s ? 1 : 0.2}>
            <path d={`M${AX(r.s) - 7} 157l7 -9 7 9-7 9z`} style={{ fill: C.html }} />
            <T x={AX(r.s)} y={118} size={11} color={C.html}>
              request
            </T>
          </g>
        ))}
        <path d={`M${AX(now)} 100V176`} style={{ stroke: C.text }} strokeWidth={2} />
        <T x={AX(now)} y={92} mono size={13} weight={600}>{`t = ${Math.round(now)} s`}</T>
      </g>

      <ConnectionPath
        path={[BR, CD, SV, DB]}
        color={C.net}
        flow={busy || f.active("serve") || f.active("get") ? t : undefined}
      />
      <Hot id="browser" label="Visitor browser">
        <BrowserWindow x={20} y={360} w={242} h={220} url="shop.example.com">
          <g transform="translate(12 74)">
            <rect
              width={218}
              height={96}
              rx={6}
              style={{
                fill: arrived ? mix(serveColor, 16) : C.canvas,
                stroke: arrived ? serveColor : C.line,
              }}
              strokeDasharray={arrived ? undefined : "5 5"}
            />
            <T x={109} y={40} size={16} weight={600}>
              {arrived ? `Page version ${id === "updated" ? 2 : 1}` : "waiting"}
            </T>
            <T x={109} y={66} size={12} color={arrived ? serveColor : C.muted}>
              {arrived ? (id === "trigger" ? "stale, but instant" : "fresh") : ""}
            </T>
          </g>
        </BrowserWindow>
      </Hot>

      <Hot id="isrcache" label="Regenerating cache">
        <g transform="translate(470 250)">
          <path
            d="M-80 0h120l40 40v110h-160z"
            style={{
              fill: mix(stale ? C.error : C.accent, 10),
              stroke: stale ? C.error : C.accent,
            }}
            strokeWidth={1.6}
          />
          <T x={-66} y={30} anchor="start" mono size={13}>
            products.html
          </T>
          <T x={-66} y={60} anchor="start" weight={600} size={20}>{`v${version}`}</T>
          <Chip
            x={0}
            y={96}
            w={120}
            label={stale ? "STALE" : "FRESH"}
            color={stale ? C.error : C.accent}
          />
          <T x={-66} y={134} anchor="start" size={11} color={C.muted}>
            {swapped ? `generated at ${Math.round(created)} s` : "generated at 0 s"}
          </T>
        </g>
        <CDN
          x={CD[0]}
          y={560}
          active={f.active("get") || f.active("check") || f.active("serve") || f.active("swap")}
        />
        <T x={CD[0]} y={618}>
          CDN cache
        </T>
      </Hot>
      <Fade show={busy || f.on("kick")} dim={0.2}>
        <Hot id="server" label="Regeneration worker">
          <ServerRack x={SV[0]} y={560} active={busy || f.active("kick")} load={busy ? 1 : 0.2} />
          <T x={SV[0]} y={618}>
            Server (background)
          </T>
        </Hot>
        <Hot id="database" label="Database">
          <Database x={DB[0]} y={540} active={f.active("fetch")} />
          <T x={DB[0]} y={578}>
            Database
          </T>
        </Hot>
      </Fade>

      <Packet path={[BR, CD]} f={f.p("get")} type="http" label="GET" />
      <Packet path={[CD, BR]} f={f.p("serve")} type="html" label={`v${id === "updated" ? 2 : 1}`} />
      <Packet path={[CD, SV]} f={f.p("kick")} type="http" label="revalidate" />
      <Packet path={[SV, DB, SV]} f={f.p("fetch")} type="sql" label="data" />
      <Packet path={[SV, CD]} f={f.p("swap")} type="html" label="v2" />
      {id === "regen" && f.on("render") && (
        <Chip x={SV[0]} y={400} w={190} label="render new HTML" color={C.js} />
      )}
      {id === "expire" && (
        <T x={600} y={300} size={15} color={C.muted}>
          {f.done("stale")
            ? "Nothing happens yet. The entry is simply allowed to refresh."
            : "Time passes. No code runs."}
        </T>
      )}
      <T x={600} y={52} size={14} color={C.muted}>
        Behaviour is framework and host dependent: revalidate seconds, on-demand tags, or
        stale-while-revalidate headers.
      </T>
    </g>
  );
}
