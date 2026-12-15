import type { Frame } from "../../../engine/simulationEngine";
import { CSS_RULES, DOM_NODES } from "../../../data/document";
import {
  C,
  Chip,
  Edge,
  Fade,
  Hot,
  IsoBox,
  mix,
  Plate,
  T,
} from "../../../components/illustrations/primitives";
import { ServerRack } from "../../../components/illustrations/infrastructure";
import { ConnectionPath, Packet } from "../../../components/simulation/Packet";
import { DomTree, Overlap } from "./shared";
import type { Point } from "../../../engine/packetEngine";

export default function CssomScene({ f, t }: Readonly<{ f: Frame; t: number }>) {
  const path: Point[] = [
    [150, 150],
    [150, 390],
  ];
  const rules = Math.ceil(f.p("tree") * CSS_RULES.length);
  const matched = Math.floor(f.p("match") * CSS_RULES.length);
  const domBox = { x: 800, y: 100, w: 340, h: 400 };
  const target: Record<string, string> = {
    body: "body",
    header: "header",
    h1: "h1",
    ".promo": "promo",
    button: "button",
  };
  return (
    <g>
      <Plate
        x={16}
        y={16}
        w={270}
        h={580}
        title="Fetch"
        color={C.net}
        active={f.active("request") || f.active("bytes")}
      />
      <Plate
        x={300}
        y={16}
        w={460}
        h={580}
        title="CSSOM"
        color={C.css}
        active={f.active("parse") || f.active("tree")}
      />
      <Plate x={774} y={16} w={410} h={580} title="DOM" color={C.html} active={f.active("match")} />
      <Chip
        x={150}
        y={66}
        label={'<link href="/app.css">'}
        color={C.css}
        on={f.on("discover")}
        size={12}
      />
      <ConnectionPath
        path={path}
        color={C.css}
        flow={f.on("request") && !f.done("bytes") ? t : undefined}
      />
      <ServerRack
        x={150}
        y={480}
        active={f.on("request") && !f.done("bytes")}
        load={f.p("request")}
      />
      <T x={150} y={525}>
        CDN / server
      </T>
      <Packet path={path} f={f.p("request")} type="http" label="GET app.css" />
      {[0, 0.2, 0.4].map((o) => (
        <Packet
          key={o}
          path={[...path].reverse()}
          f={f.p("bytes") * 1.4 - o}
          type="css"
          label="CSS"
        />
      ))}

      <Hot id="cssom" label="CSSOM">
        <Fade show={f.on("parse")}>
          <Chip x={352} y={70} label="StyleSheet" color={C.css} />
        </Fade>
        {CSS_RULES.map((r, i) => {
          const y = 128 + i * 90;
          return (
            <g key={r.selector}>
              <Edge a={[352, 84]} b={[400, y]} on={i < rules} color={C.css} />
              <Chip
                x={400}
                y={y}
                w={96}
                label={r.selector}
                color={C.css}
                on={i < rules || f.p("parse") * CSS_RULES.length > i}
              />
              {r.decls.map((d, j) => (
                <g key={d}>
                  <Edge a={[448, y]} b={[520, y - 16 + j * 32]} on={i < rules} color={C.line} />
                  <Chip
                    x={630}
                    y={y - 16 + j * 32}
                    w={220}
                    size={12}
                    label={d}
                    color={r.selector === ".promo" ? C.error : C.css}
                    on={i < rules}
                  />
                </g>
              ))}
            </g>
          );
        })}
      </Hot>

      <DomTree x={domBox.x + 20} y={domBox.y} w={domBox.w} h={domBox.h} small />
      {DOM_NODES.filter((n) => !n.hidden).map((n) => (
        <T
          key={n.id}
          x={domBox.x + 20 + n.x * domBox.w}
          y={domBox.y + n.y * domBox.h + (n.y === 1 ? 24 + (n.id === "promo" ? 16 : 0) : -12)}
          size={11}
          mono
        >
          {n.tag}
        </T>
      ))}
      {CSS_RULES.map((r, i) => {
        const n = DOM_NODES.find((d) => d.id === target[r.selector])!;
        const to = [domBox.x + 20 + n.x * domBox.w, domBox.y + n.y * domBox.h];
        return (
          <g key={r.selector} opacity={i < matched ? 1 : 0} style={{ pointerEvents: "none" }}>
            <path
              d={`M740 ${128 + i * 90}C790 ${128 + i * 90} ${to[0] - 40} ${to[1]} ${to[0]} ${to[1]}`}
              fill="none"
              style={{ stroke: r.selector === ".promo" ? C.error : C.css }}
              strokeDasharray="4 5"
            />
            <circle
              cx={to[0]}
              cy={to[1]}
              r={10}
              fill="none"
              style={{ stroke: r.selector === ".promo" ? C.error : C.css }}
              strokeWidth={2}
            />
          </g>
        );
      })}
      <g opacity={f.on("match") ? 1 : 0}>
        <IsoBox cx={830} cy={580} w={14} d={14} h={8} color={C.css} tint={40} />
        <T x={860} y={575} anchor="start" size={12} color={C.muted}>
          matched selectors give each node its computed style
        </T>
      </g>
      <rect x={300} y={560} width={460 * f.p("tree")} height={3} style={{ fill: mix(C.css, 70) }} />
      <Overlap f={f} />
    </g>
  );
}
